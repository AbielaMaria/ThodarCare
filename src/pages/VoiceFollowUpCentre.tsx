import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Info,
  Mic,
  PhoneCall,
  PhoneOff,
  Send,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import {
  ConversationStage,
  evaluateConversationTurnAI,
  getDemoQuickReplies,
  getDemoSimulatedAudioSamples,
  getPromptText,
  LOCALIZED_BARRIERS,
} from '../services/aiReasoningService';
import {
  getVoiceCapabilities,
  playDemoSampleAudio,
  speakText,
  startAudioRecording,
  stopSpeaking,
} from '../services/voiceService';
import {
  BarrierCategory,
  CallSessionStatus,
  OperatingMode,
  SupportedLanguage,
  TranscriptEntry,
} from '../types';

export const VoiceFollowUpCentre: React.FC = () => {
  const {
    db,
    selectedReferralId,
    navigate,
    saveCallOutcome,
    notify,
    operatingMode,
    setOperatingMode,
    liveCapabilities,
  } = useApp();

  const referral = db.referrals.find((r) => r.id === selectedReferralId) || db.referrals[0];
  const patient = db.patients.find((p) => p.id === referral?.patient_id);

  const [language, setLanguage] = useState<SupportedLanguage>(patient?.preferred_language || 'Tamil');
  const [stage, setStage] = useState<ConversationStage>('IDLE');
  const [callStatus, setCallStatus] = useState<CallSessionStatus>('Idle');
  const [durationSec, setDurationSec] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [pendingBarrier, setPendingBarrier] = useState<BarrierCategory | undefined>(undefined);
  const [patientConfirmed, setPatientConfirmed] = useState(false);
  const [patientConsent, setPatientConsent] = useState(false);
  const [consentTimestamp, setConsentTimestamp] = useState<string | null>(null);
  const [latestConfidence, setLatestConfidence] = useState<number | null>(null);
  const [latestIntent, setLatestIntent] = useState<string | null>(null);

  const [textInput, setTextInput] = useState('');
  const [micState, setMicState] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [micWarning, setMicWarning] = useState<string | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [noResponseCount, setNoResponseCount] = useState(0);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [lastTtsProvider, setLastTtsProvider] = useState<string | null>(null);

  const stopMicRef = useRef<(() => void) | null>(null);
  const transcriptRef = useRef<TranscriptEntry[]>([]);
  const capabilities = getVoiceCapabilities();

  const isCallActive =
    callStatus === 'Connected' || callStatus === 'Awaiting Response' || callStatus === 'Pending Confirmation';
  const canRespond = isCallActive || callStatus === 'Failed';

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    if (patient?.preferred_language) {
      setLanguage(patient.preferred_language);
    }
    resetCallState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referral?.id]);

  useEffect(() => {
    if (!isCallActive) return;
    const timer = setInterval(() => setDurationSec((d) => d + 1), 1000);
    return () => clearInterval(timer);
  }, [isCallActive]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopMicRef.current?.();
    };
  }, []);

  const resetCallState = () => {
    stopSpeaking();
    stopMicRef.current?.();
    stopMicRef.current = null;
    setMicState('idle');
    setIsAiThinking(false);
    setStage('IDLE');
    setCallStatus('Idle');
    setDurationSec(0);
    transcriptRef.current = [];
    setTranscript([]);
    setPendingBarrier(undefined);
    setPatientConfirmed(false);
    setLatestConfidence(null);
    setLatestIntent(null);
    setNoResponseCount(0);
    setMicWarning(null);
    setLiveError(null);
    setLastTtsProvider(null);
  };

  const makeEntry = (
    speaker: TranscriptEntry['speaker'],
    text: string,
    lang: SupportedLanguage,
    executionMode?: OperatingMode,
    providerLabel?: string
  ): TranscriptEntry => ({
    id: `TR-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    speaker,
    text,
    language: lang,
    timestamp: new Date().toISOString(),
    executionMode,
    providerLabel,
  });

  const appendEntry = (
    speaker: TranscriptEntry['speaker'],
    text: string,
    lang: SupportedLanguage,
    executionMode?: OperatingMode,
    providerLabel?: string
  ) => {
    const entry = makeEntry(speaker, text, lang, executionMode, providerLabel);
    const next = [...transcriptRef.current, entry];
    transcriptRef.current = next;
    setTranscript(next);
    return entry;
  };

  const initiateCall = () => {
    if (!referral || !patient) return;
    resetCallState();
    setCallStatus('Connecting');
    setStage('CONNECTING');

    const activeMode = operatingMode;

    setTimeout(() => {
      setCallStatus('Connected');
      setStage('GREETING_VISIT_CHECK');
      if (patientConsent) {
        const verifiedAt = consentTimestamp || new Date().toISOString();
        if (!consentTimestamp) setConsentTimestamp(verifiedAt);
        const formattedTime = new Date(verifiedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        appendEntry(
          'System',
          `Patient voice recording & follow-up consent verified (${formattedTime}).`,
          language,
          activeMode
        );
      }
      const greeting = getPromptText(language, 'greeting', {
        patientName: patient.patient_name,
        phc: referral.referring_phc,
        hospital: referral.destination_hospital,
        specialty: referral.specialty,
      });
      appendEntry(
        'AI',
        greeting,
        language,
        activeMode,
        activeMode === 'live' ? 'Live · Opening Prompt' : 'Demo · Simulated Prompt'
      );
      setCallStatus('Awaiting Response');
      speakText(greeting, language, ttsEnabled, activeMode).then((res) => {
        if (res.provider !== 'none') setLastTtsProvider(res.provider);
        if (res.error) setLiveError(res.error);
      });
    }, 500);
  };

  const handleLanguageChange = (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    if (isCallActive) {
      appendEntry('System', `Language switched mid-call to ${newLang}.`, newLang, operatingMode);
    }
  };

  const processPatientUtterance = async (rawText: string, inputSourceLabel: string) => {
    if (!referral || !patient || !canRespond || !rawText.trim() || isAiThinking) return;
    const activeMode = operatingMode;

    appendEntry('Patient', rawText.trim(), language, activeMode, inputSourceLabel);
    setTextInput('');
    setNoResponseCount(0);
    setLiveError(null);
    setIsAiThinking(true);

    const res = await evaluateConversationTurnAI({
      stage,
      patientInput: rawText,
      language,
      patientName: patient.patient_name,
      phc: referral.referring_phc,
      hospital: referral.destination_hospital,
      specialty: referral.specialty,
      pendingBarrier,
      mode: activeMode,
    });

    setIsAiThinking(false);

    if (res.error || !res.aiPrompt) {
      const msg = res.error || 'Live AI failed to generate a response.';
      setLiveError(msg);
      setCallStatus('Failed');
      appendEntry(
        'System',
        `Call Failed — Live AI unavailable: ${msg}`,
        language,
        'live',
        'Live · Failed'
      );
      saveCallOutcome({
        id: `CALL-${Date.now().toString().slice(-4)}`,
        referral_id: referral.id,
        patient_id: patient.id,
        call_status: 'Failed',
        preferred_language: language,
        execution_mode: 'live',
        patient_consent: patientConsent,
        patient_consent_timestamp: consentTimestamp || undefined,
        confidence: 0,
        transcript: transcriptRef.current,
        identified_barrier: pendingBarrier,
        patient_confirmation: false,
        call_outcome: `Call Failed: ${msg}`,
        started_at: new Date(Date.now() - durationSec * 1000).toISOString(),
        completed_at: new Date().toISOString(),
      });
      return;
    }

    setLatestConfidence(res.confidence);
    if (res.intent) setLatestIntent(res.intent);
    if (res.detectedBarrier) setPendingBarrier(res.detectedBarrier);
    if (res.confirmed) setPatientConfirmed(true);
    setStage(res.nextStage);

    const aiProviderTag =
      res.executionMode === 'live' ? `Live · ${res.provider}` : `Demo · ${res.provider}`;
    appendEntry('AI', res.aiPrompt, language, res.executionMode, aiProviderTag);

    speakText(res.aiPrompt, language, ttsEnabled, activeMode).then((ttsRes) => {
      if (ttsRes.provider !== 'none') setLastTtsProvider(ttsRes.provider);
      if (ttsRes.error) setLiveError(ttsRes.error);
    });

    if (res.nextStage === 'CLOSING_COMPLETE' || res.nextStage === 'CLOSING_VISITED') {
      setCallStatus('Completed');
      const finalBarrier =
        res.nextStage === 'CLOSING_COMPLETE' ? res.detectedBarrier || pendingBarrier : undefined;
      const confirmedFlag = res.nextStage === 'CLOSING_COMPLETE';
      const outcomeMsg =
        res.nextStage === 'CLOSING_COMPLETE'
          ? `[${activeMode === 'live' ? 'Live AI' : 'Demo Simulated'}] Barrier confirmed: ${finalBarrier}. Follow-up task created for ASHA/ANM worker.`
          : `[${activeMode === 'live' ? 'Live AI' : 'Demo Simulated'}] Patient reported hospital visit completed.`;

      saveCallOutcome({
        id: `CALL-${Date.now().toString().slice(-4)}`,
        referral_id: referral.id,
        patient_id: patient.id,
        call_status: 'Completed',
        preferred_language: language,
        execution_mode: activeMode,
        patient_consent: patientConsent,
        patient_consent_timestamp: consentTimestamp || undefined,
        confidence: res.confidence,
        transcript: transcriptRef.current,
        identified_barrier: finalBarrier,
        patient_confirmation: confirmedFlag,
        call_outcome: outcomeMsg,
        started_at: new Date(Date.now() - durationSec * 1000).toISOString(),
        completed_at: new Date().toISOString(),
      });
    } else if (res.nextStage === 'CONFIRMING_BARRIER') {
      setCallStatus('Pending Confirmation');
    } else {
      setCallStatus('Awaiting Response');
    }
  };

  const handleMicListen = async () => {
    if (!patientConsent) {
      setMicWarning('Patient voice consent must be confirmed before recording audio.');
      notify('Please confirm patient voice consent before starting audio recording.', 'warning');
      return;
    }
    if (micState === 'recording') {
      stopMicRef.current?.();
      stopMicRef.current = null;
      return;
    }
    if (micState === 'transcribing' || isAiThinking) return;

    setMicWarning(null);
    setLiveError(null);
    const activeMode = operatingMode;

    const stopFn = await startAudioRecording(
      language,
      {
        onRecordingStarted: () => setMicState('recording'),
        onTranscribing: () => setMicState('transcribing'),
        onResult: (text, provider) => {
          const tag = activeMode === 'live' ? `Live · ${provider}` : `Demo · ${provider}`;
          void processPatientUtterance(text, tag);
        },
        onError: (msg, code) => {
          if (activeMode === 'live' && (code === 'NO_CREDENTIALS' || code === 'QUOTA_EXCEEDED')) {
            setLiveError(msg);
          } else {
            setMicWarning(msg);
          }
        },
        onEnd: () => {
          setMicState('idle');
          stopMicRef.current = null;
        },
      },
      activeMode
    );

    if (stopFn) {
      stopMicRef.current = stopFn;
    }
  };

  const handleSimulatedAudioSample = async (sample: { label: string; transcript: string }) => {
    if (!canRespond || isAiThinking) return;
    if (!patientConsent) {
      setMicWarning('Please confirm patient voice consent checkbox before simulated voice capture.');
      return;
    }
    setMicState('transcribing');
    if (ttsEnabled) {
      await playDemoSampleAudio();
    }
    window.setTimeout(() => {
      setMicState('idle');
      void processPatientUtterance(sample.transcript, 'Demo · Simulated Transcription');
    }, 450);
  };

  const handleNoResponse = () => {
    if (!isCallActive || !referral || !patient) return;
    const activeMode = operatingMode;
    if (noResponseCount === 0) {
      setNoResponseCount(1);
      setCallStatus('Awaiting Response');
      const repeatPrompt = getPromptText(language, 'noResponseRepeat');
      appendEntry(
        'AI',
        repeatPrompt,
        language,
        activeMode,
        activeMode === 'live' ? 'Live · Prompt' : 'Demo · Simulated Prompt'
      );
      void speakText(repeatPrompt, language, ttsEnabled, activeMode);
    } else {
      setCallStatus('Unanswered');
      setStage('UNANSWERED');
      appendEntry(
        'System',
        'No response after repeat. Call marked Unanswered (referral stays open).',
        language,
        activeMode
      );
      saveCallOutcome({
        id: `CALL-${Date.now().toString().slice(-4)}`,
        referral_id: referral.id,
        patient_id: patient.id,
        call_status: 'Unanswered',
        preferred_language: language,
        execution_mode: activeMode,
        patient_consent: patientConsent,
        patient_consent_timestamp: consentTimestamp || undefined,
        transcript: transcriptRef.current,
        patient_confirmation: false,
        call_outcome: 'Call Unanswered after repeat attempt.',
        started_at: new Date(Date.now() - durationSec * 1000).toISOString(),
        completed_at: new Date().toISOString(),
      });
    }
  };

  const handleInterruptCall = () => {
    if (!isCallActive || !referral || !patient) return;
    const activeMode = operatingMode;
    stopSpeaking();
    stopMicRef.current?.();
    stopMicRef.current = null;
    setMicState('idle');
    setCallStatus('Interrupted');
    setStage('INTERRUPTED');
    const note = pendingBarrier
      ? `Call Interrupted after partial capture (${pendingBarrier}). Unconfirmed barrier preserved without creating task.`
      : 'Call Interrupted before completion. Partial transcript preserved.';
    appendEntry('System', note, language, activeMode);
    saveCallOutcome({
      id: `CALL-${Date.now().toString().slice(-4)}`,
      referral_id: referral.id,
      patient_id: patient.id,
      call_status: 'Interrupted',
      preferred_language: language,
      execution_mode: activeMode,
      patient_consent: patientConsent,
      patient_consent_timestamp: consentTimestamp || undefined,
      transcript: transcriptRef.current,
      identified_barrier: pendingBarrier,
      patient_confirmation: false,
      call_outcome: note,
      started_at: new Date(Date.now() - durationSec * 1000).toISOString(),
      completed_at: new Date().toISOString(),
    });
  };

  const handleSaveManualCorrection = (id: string) => {
    const next = transcriptRef.current.map((t) =>
      t.id === id ? { ...t, text: editingText, manuallyCorrected: true } : t
    );
    transcriptRef.current = next;
    setTranscript(next);
    setEditingEntryId(null);
    notify('Transcript entry corrected manually.', 'info');
  };

  const formatDuration = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if (!referral || !patient) {
    return (
      <div className="p-6 bg-white rounded-xl border border-slate-200">
        Select a referral to initiate a voice call.
      </div>
    );
  }

  const quickReplies = getDemoQuickReplies(language);
  const simulatedSamples = getDemoSimulatedAudioSamples(language, stage);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Voice Follow-up Centre</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {operatingMode === 'live'
              ? 'Live AI Mode: Uses server-side Sarvam and Gemini APIs for speech transcription, voice synthesis, and reasoning.'
              : 'Demo Mode: Works without paid API credentials using browser speech capabilities, sample audio, predefined replies, and simulated AI.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setOperatingMode('live')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                operatingMode === 'live' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live AI Mode
            </button>
            <button
              type="button"
              onClick={() => setOperatingMode('demo')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                operatingMode === 'demo' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Demo Mode
            </button>
          </div>

          <select
            value={referral.id}
            onChange={(e) => navigate('voice-centre', { referralId: e.target.value })}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
          >
            {db.referrals.map((r) => {
              const pat = db.patients.find((p) => p.id === r.patient_id);
              return (
                <option key={r.id} value={r.id}>
                  {r.id} — {pat?.patient_name} ({r.specialty})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {typeof window !== 'undefined' && window.location.hostname === '0.0.0.0' && (
        <div className="p-3.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Browser Origin Notice:</strong> You opened <code>0.0.0.0</code>, where browsers block
              microphone recording and speech recognition. Open{' '}
              <code>http://localhost:{window.location.port || '3000'}</code> instead for full audio and mic support.
            </span>
          </div>
          <a
            href={`http://localhost:${window.location.port || '3000'}`}
            className="px-3 py-1.5 rounded-md bg-amber-800 hover:bg-amber-900 text-white font-semibold whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Open localhost:{window.location.port || '3000'}
          </a>
        </div>
      )}

      {/* Mode Transparency Notice */}
      <div
        className={`p-3.5 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          operatingMode === 'live'
            ? liveCapabilities.liveAvailable
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : 'bg-amber-50/90 border-amber-300 text-amber-950'
            : 'bg-amber-50/80 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            {operatingMode === 'live' ? (
              <span>
                <strong>
                  {liveCapabilities.liveAvailable ? 'Live AI Mode Active' : 'Live AI Keys Not Configured'}
                </strong>{' '}
                · Configured server providers:{' '}
                {liveCapabilities.liveAvailable
                  ? [
                      liveCapabilities.sarvamConfigured ? 'Sarvam (Saaras / Bulbul)' : null,
                      liveCapabilities.geminiConfigured ? 'Gemini (STT / TTS / Reasoning)' : null,
                    ]
                      .filter(Boolean)
                      .join(', ')
                  : 'None detected (add GEMINI_API_KEY or SARVAM_API_KEY to local .env or use Demo Mode)'}
                . All responses are generated live and never faked on error.
              </span>
            ) : (
              <span>
                <strong>Demo Mode (Simulated AI &amp; Browser Speech)</strong> · Paid AI APIs are disabled.
                Uses{' '}
                {capabilities.sttSupported
                  ? 'Browser SpeechRecognition'
                  : 'Simulated Audio Samples & Predefined Replies'}{' '}
                plus {capabilities.ttsSupported ? 'Browser speechSynthesis' : 'Sample Audio Chimes'} and local
                simulated rules. All entries are clearly marked as simulated.
              </span>
            )}
          </div>
        </div>
        {operatingMode === 'live' && !liveCapabilities.liveAvailable && (
          <button
            type="button"
            onClick={() => {
              setLiveError(null);
              setOperatingMode('demo');
            }}
            className="px-3 py-1.5 rounded-md bg-amber-800 hover:bg-amber-900 text-white font-semibold whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Switch to Demo Mode
          </button>
        )}
        {operatingMode === 'demo' && (
          <button
            type="button"
            onClick={() => void playDemoSampleAudio()}
            className="px-3 py-1.5 rounded-md bg-white border border-amber-300 text-amber-950 font-semibold hover:bg-amber-100 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Play Sample Audio
          </button>
        )}
      </div>

      {liveError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Live AI Provider Error ({callStatus})</p>
              <p className="mt-0.5">{liveError}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {callStatus !== 'Failed' && ttsEnabled && (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setTtsEnabled(false);
                  setLiveError(null);
                  notify('Live TTS muted. Live STT and AI reasoning remain active.', 'info');
                }}
                className="px-3 py-2 rounded-lg bg-white border border-rose-300 hover:bg-rose-100 text-rose-900 font-semibold whitespace-nowrap"
              >
                Mute Voice (Keep Live AI)
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLiveError(null);
                setOperatingMode('demo');
                if (callStatus === 'Failed') {
                  setCallStatus('Awaiting Response');
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold whitespace-nowrap"
            >
              Switch to Demo Mode
            </button>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Call Controls */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-semibold text-indigo-700">{referral.id}</p>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">{patient.patient_name}</h2>
              <p className="text-sm font-mono text-slate-600">{patient.phone_number}</p>
            </div>
            <StatusBadge status={referral.current_status} />
          </div>

          <div className="text-xs space-y-2 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-500">Destination Hospital</span>
              <span className="font-semibold text-slate-900">{referral.destination_hospital}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Specialty</span>
              <span className="font-semibold text-slate-900">{referral.specialty}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Operating Mode</span>
              <span className={`font-semibold ${operatingMode === 'live' ? 'text-emerald-700' : 'text-amber-800'}`}>
                {operatingMode === 'live' ? 'Live AI APIs' : 'Demo (Simulated)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Call Status</span>
              <span className="font-semibold text-indigo-700">{callStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Call Duration</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatDuration(durationSec)}
              </span>
            </div>
            {latestConfidence !== null && (
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span className="text-slate-500">Intent &amp; Confidence</span>
                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  {latestIntent || 'evaluated'} · {Math.round(latestConfidence * 100)}%
                </span>
              </div>
            )}
            {lastTtsProvider && (
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span className="text-slate-500">Voice Output</span>
                <span className="font-medium text-slate-800">{lastTtsProvider}</span>
              </div>
            )}
          </div>

          {/* Mandatory Patient Consent Gate */}
          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={patientConsent}
              onChange={(e) => {
                const checked = e.target.checked;
                setPatientConsent(checked);
                if (checked) {
                  setConsentTimestamp(new Date().toISOString());
                  setMicWarning(null);
                } else {
                  setConsentTimestamp(null);
                }
              }}
              className="mt-0.5"
            />
            <span className="space-y-1">
              <span className="block">
                <strong className="inline-flex items-center gap-1 text-slate-900">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-700" /> Patient Voice Consent:
                </strong>{' '}
                Patient has consented to voice recording and referral follow-up transcription.
              </span>
              {patientConsent && consentTimestamp && (
                <span className="block text-[11px] font-mono text-emerald-800 tabular-nums">
                  Recorded: {new Date(consentTimestamp).toLocaleString()}
                </span>
              )}
            </span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Language (Switchable Mid-Call)
            </label>
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="Tamil">Tamil (தமிழ்)</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
              <option value="Telugu">Telugu (తెలుగు)</option>
              <option value="Malayalam">Malayalam (മലയാളം)</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">
              {operatingMode === 'live' ? 'Live Voice Audio (TTS)' : 'Browser / Sample Audio'}
            </span>
            <button
              type="button"
              onClick={() => {
                if (ttsEnabled) stopSpeaking();
                setTtsEnabled(!ttsEnabled);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-semibold hover:bg-slate-100"
            >
              {ttsEnabled ? <Volume2 className="w-3.5 h-3.5 text-indigo-700" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{ttsEnabled ? 'Audio On' : 'Muted'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={initiateCall}
            disabled={callStatus === 'Connecting' || isCallActive}
            className="w-full py-3 rounded-lg bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <PhoneCall className="w-4 h-4" />
            <span>
              {callStatus === 'Connecting'
                ? 'Connecting to Patient...'
                : isCallActive
                ? `Call Active (${callStatus})`
                : operatingMode === 'live'
                ? 'Start Live AI Call'
                : 'Start Simulated Demo Call'}
            </span>
          </button>

          {isCallActive && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleNoResponse}
                className="py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold"
              >
                Simulate No Response
              </button>
              <button
                type="button"
                onClick={handleInterruptCall}
                className="py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900 text-xs font-semibold flex items-center justify-center gap-1"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>Interrupt Call</span>
              </button>
            </div>
          )}

          {pendingBarrier && (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-1">
              <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  {operatingMode === 'live' ? 'Live AI-Identified Barrier' : 'Simulated Barrier Classification'}
                </span>
              </p>
              <p className="text-sm font-bold text-slate-900">
                {language !== 'English'
                  ? `${LOCALIZED_BARRIERS[language][pendingBarrier]} (${pendingBarrier})`
                  : pendingBarrier}
              </p>
              <p className="text-xs text-slate-700">
                Patient Confirmation:{' '}
                <strong className={patientConfirmed ? 'text-emerald-800' : 'text-amber-800'}>
                  {patientConfirmed ? 'Confirmed by Patient' : 'Pending Confirmation'}
                </strong>
              </p>
            </div>
          )}

          {callStatus === 'Completed' && patientConfirmed && (
            <button
              type="button"
              onClick={() => navigate('worker-dashboard')}
              className="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>View Auto-Created Worker Task</span>
            </button>
          )}
        </div>

        {/* Right: Call Transcript */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 flex flex-col min-h-[560px]">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900">
                {operatingMode === 'live' ? 'Live Call Transcript' : 'Simulated Demo Call Transcript'}
              </h2>
              <p className="text-xs text-slate-500">
                {operatingMode === 'live'
                  ? capabilities.mediaRecorderSupported
                    ? 'MediaRecorder ready · Audio sent to Sarvam / Gemini APIs after consent'
                    : 'Microphone unsupported · Use manual text input below'
                  : capabilities.sttSupported
                  ? 'Browser SpeechRecognition supported · Simulated voice samples & predefined replies ready'
                  : 'Browser SpeechRecognition unavailable · Use Simulated Audio Samples, Predefined Replies, or text input'}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap ${
                isCallActive
                  ? callStatus === 'Pending Confirmation'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : callStatus === 'Completed'
                  ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  : callStatus === 'Failed'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {isAiThinking ? 'Processing Reply...' : callStatus}
            </span>
          </div>

          <div className="flex-1 p-6 space-y-3 overflow-y-auto max-h-[380px] bg-slate-50/70">
            {transcript.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
                <PhoneCall className="w-9 h-9 mb-2 text-slate-300" />
                <p className="text-sm font-medium text-slate-600">
                  Click &ldquo;{operatingMode === 'live' ? 'Start Live AI Call' : 'Start Simulated Demo Call'}&rdquo; to begin the session.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Default patient: {patient.patient_name} ({patient.preferred_language} · {referral.specialty} ·{' '}
                  {referral.destination_hospital})
                </p>
              </div>
            ) : (
              transcript.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex flex-col ${
                    entry.speaker === 'Patient'
                      ? 'items-end'
                      : entry.speaker === 'System'
                      ? 'items-center'
                      : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm ${
                      entry.speaker === 'Patient'
                        ? 'bg-indigo-700 text-white'
                        : entry.speaker === 'System'
                        ? 'bg-amber-50 text-amber-900 border border-amber-200 text-xs'
                        : 'bg-white text-slate-900 border border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-0.5">
                      <span className="text-[11px] font-semibold opacity-80">
                        {entry.speaker}
                        <span aria-hidden="true"> · </span>
                        {entry.language}
                        {entry.providerLabel && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{entry.providerLabel}</span>
                          </>
                        )}
                      </span>
                      {entry.speaker === 'Patient' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEntryId(entry.id);
                            setEditingText(entry.text);
                          }}
                          className="text-[11px] underline opacity-85 hover:opacity-100 inline-flex items-center gap-0.5"
                        >
                          <Edit3 className="w-2.5 h-2.5" />
                          <span>Fix</span>
                        </button>
                      )}
                    </div>

                    {editingEntryId === entry.id ? (
                      <div className="flex gap-2 mt-1">
                        <input
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="px-2 py-1 rounded text-slate-900 bg-white text-xs w-full"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveManualCorrection(entry.id)}
                          className="px-2 py-1 bg-white text-indigo-900 rounded text-xs font-bold"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <p>{entry.text}</p>
                    )}
                    {entry.manuallyCorrected && (
                      <p className="text-[10px] opacity-75 mt-1 italic">Manually corrected</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-slate-200 bg-white space-y-3 rounded-b-xl">
            {micWarning && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
                {micWarning}
              </p>
            )}

            {canRespond && (
              <>
                {callStatus === 'Failed' && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Voice/AI API failed. Use localized quick replies or text input below to retry, or continue in Demo Mode.
                    </span>
                    {operatingMode === 'live' && (
                      <button
                        type="button"
                        onClick={() => {
                          setLiveError(null);
                          setOperatingMode('demo');
                          setCallStatus(stage === 'CONFIRMING_BARRIER' ? 'Pending Confirmation' : 'Awaiting Response');
                        }}
                        className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-800 text-white font-semibold whitespace-nowrap shrink-0"
                      >
                        Continue in Demo Mode
                      </button>
                    )}
                  </div>
                )}
                {operatingMode === 'demo' && (
                  <div className="space-y-2 pb-2 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-amber-900 mr-1">
                        Simulated Voice Samples ({language}):
                      </span>
                      {simulatedSamples.map((sample) => (
                        <button
                          key={sample.label}
                          type="button"
                          disabled={isAiThinking || micState !== 'idle'}
                          onClick={() => void handleSimulatedAudioSample(sample)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-950 text-xs font-medium border border-amber-200 transition-colors"
                        >
                          {sample.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs font-medium text-slate-500 self-center mr-1">
                        Predefined Patient Replies ({language}):
                      </span>
                      {quickReplies.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={isAiThinking}
                          onClick={() => void processPatientUtterance(chip, 'Demo · Predefined Reply')}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 disabled:opacity-50 text-slate-800 hover:text-indigo-800 text-xs font-medium border border-slate-200 transition-colors"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {operatingMode === 'live' && (
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs font-medium text-slate-500 self-center mr-1">
                      Test Text Utterance (Sent to Live AI):
                    </span>
                    {quickReplies.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={isAiThinking}
                        onClick={() => void processPatientUtterance(chip, 'Live · Typed Test Input')}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 disabled:opacity-50 text-slate-800 hover:text-indigo-800 text-xs font-medium border border-slate-200 transition-colors"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void processPatientUtterance(
                      textInput,
                      operatingMode === 'live' ? 'Live · Manual Text' : 'Demo · Manual Text'
                    );
                  }}
                  className="flex gap-2"
                >
                  <button
                    type="button"
                    onClick={() => void handleMicListen()}
                    disabled={micState === 'transcribing' || isAiThinking}
                    title={patientConsent ? 'Record voice response' : 'Confirm patient voice consent first'}
                    className={`px-3.5 py-2.5 rounded-lg border text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-50 ${
                      !patientConsent
                        ? 'bg-slate-100 text-slate-400 border-slate-200'
                        : micState === 'recording'
                        ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
                        : micState === 'transcribing'
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {micState === 'recording' ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>
                      {micState === 'recording'
                        ? operatingMode === 'live'
                          ? 'Stop & Send'
                          : 'Listening...'
                        : micState === 'transcribing'
                        ? operatingMode === 'live'
                          ? 'Transcribing...'
                          : 'Simulating...'
                        : operatingMode === 'live'
                        ? 'Speak (Live AI)'
                        : 'Browser Mic (Demo)'}
                    </span>
                  </button>

                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder={`Type patient response in ${language}...`}
                    className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                  <button
                    type="submit"
                    disabled={isAiThinking || !textInput.trim()}
                    className="px-4 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
