import { OperatingMode, SupportedLanguage } from '../types';

export interface VoiceProviderStatus {
  mediaRecorderSupported: boolean;
  sttSupported: boolean;
  ttsSupported: boolean;
  reliableLanguages: SupportedLanguage[];
}

export interface LiveCredentialStatus {
  geminiConfigured: boolean;
  sarvamConfigured: boolean;
  liveAvailable: boolean;
}

const LANG_BCP47: Record<SupportedLanguage, string> = {
  English: 'en-IN',
  Tamil: 'ta-IN',
  Hindi: 'hi-IN',
  Telugu: 'te-IN',
  Malayalam: 'ml-IN',
};

let activeAudioEl: HTMLAudioElement | null = null;
let activeSpeakToken = 0;

export function getVoiceCapabilities(): VoiceProviderStatus {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
  const mediaRecorderSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    'MediaRecorder' in window;
  const sttSupported = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  return {
    mediaRecorderSupported,
    sttSupported,
    ttsSupported,
    reliableLanguages: ['Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam'],
  };
}

export async function fetchLiveVoiceStatus(): Promise<LiveCredentialStatus> {
  try {
    const res = await fetch('/api/voice/status');
    if (!res.ok) {
      return { geminiConfigured: false, sarvamConfigured: false, liveAvailable: false };
    }
    const data = (await res.json()) as Partial<LiveCredentialStatus>;
    return {
      geminiConfigured: Boolean(data.geminiConfigured),
      sarvamConfigured: Boolean(data.sarvamConfigured),
      liveAvailable: Boolean(data.liveAvailable),
    };
  } catch {
    return { geminiConfigured: false, sarvamConfigured: false, liveAvailable: false };
  }
}

export function stopSpeaking(): void {
  activeSpeakToken += 1;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.src = '';
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function playDemoSampleAudio(): Promise<void> {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore Web Audio block
  }
}

export async function speakText(
  text: string,
  language: SupportedLanguage,
  enabled = true,
  mode: OperatingMode = 'live'
): Promise<{
  provider: string;
  executionMode: OperatingMode | 'none';
  error?: string;
  errorCode?: string;
}> {
  if (!enabled || !text.trim() || typeof window === 'undefined') {
    return { provider: 'none', executionMode: 'none' };
  }

  stopSpeaking();
  const token = activeSpeakToken;

  if (mode === 'demo') {
    const usedSpeech = await speakWithBrowserSynthesis(text, language);
    if (token !== activeSpeakToken) return { provider: 'none', executionMode: 'none' };
    if (usedSpeech) {
      return {
        provider: 'Browser Speech Synthesis (Demo)',
        executionMode: 'demo',
      };
    }
    await playDemoSampleAudio();
    return {
      provider: 'Sample Audio Chime (Demo)',
      executionMode: 'demo',
    };
  }

  // Live AI Mode: strictly use server-side Sarvam Bulbul or Gemini TTS
  try {
    const res = await fetch('/api/voice/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
    });

    if (res.ok) {
      const data = (await res.json()) as { audioBase64?: string; mimeType?: string; provider?: string };
      if (token !== activeSpeakToken) return { provider: 'none', executionMode: 'none' };
      if (data.audioBase64) {
        await new Promise<void>((resolve) => {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          activeAudioEl = audio;
          audio.onended = () => {
            if (activeAudioEl === audio) activeAudioEl = null;
            resolve();
          };
          audio.onerror = () => {
            if (activeAudioEl === audio) activeAudioEl = null;
            resolve();
          };
          audio.play().catch(() => resolve());
        });
        return {
          provider: data.provider || 'Gemini TTS',
          executionMode: 'live',
        };
      }
    }

    const errJson = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
    return {
      provider: 'none',
      executionMode: 'live',
      error: errJson.error || 'Live AI voice synthesis failed.',
      errorCode: errJson.code || 'UPSTREAM_ERROR',
    };
  } catch {
    return {
      provider: 'none',
      executionMode: 'live',
      error: 'Network error reaching Live AI TTS endpoint.',
      errorCode: 'NETWORK_ERROR',
    };
  }
}

function getLoadedVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([]);
      return;
    }
    const existing = window.speechSynthesis.getVoices();
    if (existing.length > 0) {
      resolve(existing);
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish);
    window.setTimeout(finish, 350);
  });
}

function pickBestVoice(voices: SpeechSynthesisVoice[], bcp47: string): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const targetLower = bcp47.toLowerCase();
  const langPrefix = targetLower.split('-')[0];
  const matching = voices.filter((v) => {
    const vl = v.lang.toLowerCase();
    return vl === targetLower || vl.startsWith(`${langPrefix}-`) || vl === langPrefix;
  });
  if (matching.length === 0) return null;

  const scored = matching.map((v) => {
    const name = v.name.toLowerCase();
    let score = v.lang.toLowerCase() === targetLower ? 10 : 5;
    if (name.includes('natural') || name.includes('online')) score += 8;
    if (name.includes('google')) score += 6;
    if (name.includes('microsoft')) score += 4;
    if (!v.localService) score += 2;
    return { v, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.v || null;
}

async function speakWithBrowserSynthesis(text: string, language: SupportedLanguage): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  const bcp47 = LANG_BCP47[language] || 'en-IN';
  const voices = await getLoadedVoices();
  const matchedVoice = pickBestVoice(voices, bcp47);

  // If browser reports loaded voices and none support this regional Indian script,
  // avoid garbled playback through an incompatible English-only OS voice.
  if (voices.length > 0 && !matchedVoice && language !== 'English') {
    return false;
  }

  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = bcp47;
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = 0.94;
      utterance.pitch = 1.0;
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      utterance.onend = () => done(true);
      utterance.onerror = () => done(false);
      window.speechSynthesis.speak(utterance);
      // Guard if headless browser stalls speechSynthesis without firing events
      window.setTimeout(() => done(true), 12000);
    } catch {
      resolve(false);
    }
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      } else {
        reject(new Error('Failed to encode audio.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export interface AudioRecordingCallbacks {
  onRecordingStarted?: () => void;
  onTranscribing?: () => void;
  onResult: (transcript: string, provider: string) => void;
  onError: (message: string, errorCode?: string) => void;
  onEnd: () => void;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function startBrowserSpeechRecognition(
  language: SupportedLanguage,
  callbacks: AudioRecordingCallbacks
): (() => void) | null {
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
  const SpeechRecCtor = (win.SpeechRecognition || win.webkitSpeechRecognition) as
    | (new () => BrowserSpeechRecognitionInstance)
    | undefined;

  if (!SpeechRecCtor) {
    callbacks.onError(
      'Browser SpeechRecognition is not supported in this browser. Use Simulated Voice Sample, Predefined Replies, or text input.',
      'BROWSER_STT_UNSUPPORTED'
    );
    callbacks.onEnd();
    return null;
  }

  let stopped = false;
  let capturedTranscript = '';
  const rec = new SpeechRecCtor();
  rec.lang = LANG_BCP47[language] || 'en-IN';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;

  rec.onresult = (event) => {
    const text = event.results?.[0]?.[0]?.transcript?.trim() || '';
    if (text) {
      capturedTranscript = text;
      callbacks.onResult(text, 'Browser SpeechRecognition (Demo)');
    }
  };

  rec.onerror = (event) => {
    const code = event.error || 'unknown';
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      callbacks.onError(
        'Microphone permission denied. Allow microphone access or use Predefined Replies / Simulated Voice Sample.',
        'PERMISSION_DENIED'
      );
    } else if (code === 'no-speech') {
      callbacks.onError('No speech detected by browser microphone. Please try again or use Demo quick replies.', 'NO_SPEECH');
    } else {
      callbacks.onError(
        `Browser speech recognition error (${code}). You can use Predefined Replies or text input in Demo Mode.`,
        'BROWSER_STT_ERROR'
      );
    }
  };

  rec.onend = () => {
    if (!stopped && !capturedTranscript) {
      // onerror already surfaced or clean end
    }
    callbacks.onEnd();
  };

  try {
    rec.start();
    callbacks.onRecordingStarted?.();
  } catch {
    callbacks.onError('Could not start browser speech recognition. Use Demo quick replies or text input.', 'BROWSER_STT_ERROR');
    callbacks.onEnd();
    return null;
  }

  return () => {
    stopped = true;
    try {
      rec.stop();
    } catch {
      // ignore
    }
  };
}

export async function startAudioRecording(
  language: SupportedLanguage,
  callbacks: AudioRecordingCallbacks,
  mode: OperatingMode = 'live'
): Promise<(() => void) | null> {
  stopSpeaking();

  if (mode === 'demo') {
    return startBrowserSpeechRecognition(language, callbacks);
  }

  if (
    typeof window === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === 'undefined'
  ) {
    callbacks.onError('Audio recording is not supported in this browser. Please use text input.', 'UNSUPPORTED');
    callbacks.onEnd();
    return null;
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
      callbacks.onError(
        'Microphone access was denied. Please allow microphone permissions in your browser or preview settings, or use text input.',
        'PERMISSION_DENIED'
      );
    } else if (errName === 'NotFoundError') {
      callbacks.onError('No microphone device found. Please connect a microphone or use text input.', 'NO_MIC');
    } else {
      callbacks.onError('Could not access microphone. Please use text input.', 'MIC_ERROR');
    }
    callbacks.onEnd();
    return null;
  }

  const mimeType = pickRecorderMimeType();
  const chunks: BlobPart[] = [];
  let recorder: MediaRecorder;

  try {
    recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    callbacks.onError('Could not initialize audio recorder. Please use text input.', 'RECORDER_ERROR');
    callbacks.onEnd();
    return null;
  }

  let stopped = false;

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop());
    if (chunks.length === 0) {
      callbacks.onError('No audio captured. Please try speaking again.', 'EMPTY_AUDIO');
      callbacks.onEnd();
      return;
    }

    const finalMime = recorder.mimeType || mimeType || 'audio/webm';
    const blob = new Blob(chunks, { type: finalMime });

    if (blob.size < 400) {
      callbacks.onError('Recording was too short. Hold or speak for at least 1 second.', 'TOO_SHORT');
      callbacks.onEnd();
      return;
    }

    try {
      callbacks.onTranscribing?.();
      const audioBase64 = await blobToBase64(blob);
      const response = await fetch('/api/voice/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: finalMime,
          language,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        transcript?: string;
        provider?: string;
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        callbacks.onError(data.error || 'Live AI voice transcription failed.', data.code || 'UPSTREAM_ERROR');
      } else if (!data.transcript || !data.transcript.trim()) {
        callbacks.onError('Could not detect speech in the recording. Please try again or type your response.', 'NO_SPEECH');
      } else {
        callbacks.onResult(data.transcript.trim(), data.provider || 'Gemini STT');
      }
    } catch {
      callbacks.onError('Network error while transcribing audio.', 'NETWORK_ERROR');
    } finally {
      callbacks.onEnd();
    }
  };

  recorder.start(250);
  callbacks.onRecordingStarted?.();

  // Safety auto-stop after 20 seconds
  const autoStopTimer = window.setTimeout(() => {
    if (!stopped && recorder.state === 'recording') {
      stopped = true;
      recorder.stop();
    }
  }, 20000);

  return () => {
    window.clearTimeout(autoStopTimer);
    if (!stopped && recorder.state === 'recording') {
      stopped = true;
      recorder.stop();
    }
  };
}

export interface SpeechListenCallbacks {
  onResult: (transcript: string, provider?: string) => void;
  onError: (errorCode: string, message: string) => void;
  onEnd: () => void;
}

export function startSpeechRecognition(
  language: SupportedLanguage,
  callbacks: SpeechListenCallbacks,
  mode: OperatingMode = 'live'
): (() => void) | null {
  let stopFn: (() => void) | null = null;
  let cancelled = false;

  startAudioRecording(
    language,
    {
      onResult: (text, provider) => callbacks.onResult(text, provider),
      onError: (msg, code) => callbacks.onError(code || 'recording-error', msg),
      onEnd: callbacks.onEnd,
    },
    mode
  ).then((fn) => {
    if (cancelled && fn) fn();
    else stopFn = fn;
  });

  return () => {
    cancelled = true;
    stopFn?.();
  };
}
