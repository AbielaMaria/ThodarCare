import React, { useEffect, useRef, useState } from 'react';
import { Building2, CheckCircle2, ClipboardCheck, Mic, Search, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { startSpeechRecognition } from '../services/voiceService';

export const HospitalDashboard: React.FC = () => {
  const { db, saveHospitalConsultation, submitCounterReferral, notify, operatingMode } = useApp();
  const [search, setSearch] = useState('');
  const [selectedRefId, setSelectedRefId] = useState<string>(db.referrals[0]?.id || '');

  const referral = db.referrals.find((r) => r.id === selectedRefId) || db.referrals[0];
  const patient = db.patients.find((p) => p.id === referral?.patient_id);
  const existingCon = db.consultations.find((c) => c.referral_id === referral?.id);
  const existingCR = db.counterReferrals.find((cr) => cr.referral_id === referral?.id);

  const [arrivalStatus, setArrivalStatus] = useState<'Pending' | 'Arrived' | 'No Show'>('Pending');
  const [conStatus, setConStatus] = useState<'Pending' | 'In Progress' | 'Completed'>('Pending');
  const [specialistName, setSpecialistName] = useState('Dr. Arvind Natarajan');
  const [conDate, setConDate] = useState(new Date().toISOString().slice(0, 10));
  const [outcome, setOutcome] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [instructions, setInstructions] = useState('');
  const [crFeedback, setCrFeedback] = useState('');
  const [crVerified, setCrVerified] = useState(false);

  useEffect(() => {
    setArrivalStatus(existingCon?.arrival_status || 'Pending');
    setConStatus(existingCon?.consultation_status || 'Pending');
    setSpecialistName(existingCon?.specialist_name || 'Dr. Arvind Natarajan');
    setConDate(existingCon?.consultation_date || new Date().toISOString().slice(0, 10));
    setOutcome(existingCon?.consultation_outcome || '');
    setRecommendations(existingCR?.recommendations || existingCon?.recommendations || '');
    setInstructions(existingCon?.follow_up_instructions || '');
    setCrFeedback(existingCR?.feedback || existingCon?.consultation_outcome || '');
    setCrVerified(existingCR?.verification_status === 'Verified');
  }, [selectedRefId, existingCon, existingCR]);

  const filteredReferrals = db.referrals.filter((r) => {
    const p = db.patients.find((pat) => pat.id === r.patient_id);
    return (
      r.id.toLowerCase().includes(search.toLowerCase()) ||
      r.specialty.toLowerCase().includes(search.toLowerCase()) ||
      (p && p.patient_name.toLowerCase().includes(search.toLowerCase()))
    );
  });

  const handleSaveConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!referral) return;
    saveHospitalConsultation(referral.id, {
      hospital_name: referral.destination_hospital,
      specialist_name: specialistName,
      arrival_status: arrivalStatus,
      consultation_status: conStatus,
      consultation_outcome: outcome,
      recommendations,
      follow_up_instructions: instructions,
      consultation_date: conDate,
    });
    if (!crFeedback && outcome) setCrFeedback(outcome);
  };

  const handleSubmitCounterReferral = (verifyAndSend: boolean) => {
    if (!referral) return;
    if (!crFeedback.trim() || !recommendations.trim()) {
      notify('Enter counter-referral feedback and recommendations first.', 'warning');
      return;
    }
    if (verifyAndSend && !crVerified) {
      notify('Please confirm specialist verification checkbox before sending to PHC.', 'warning');
      return;
    }
    submitCounterReferral({
      referral_id: referral.id,
      specialist_name: specialistName,
      hospital_name: referral.destination_hospital,
      feedback: crFeedback.trim(),
      recommendations: recommendations.trim(),
      verifyAndSend,
    });
  };

  const [isDictating, setIsDictating] = useState(false);
  const stopDictationRef = useRef<(() => void) | null>(null);

  const dictateFeedback = () => {
    if (isDictating) {
      stopDictationRef.current?.();
      stopDictationRef.current = null;
      return;
    }
    setIsDictating(true);
    stopDictationRef.current = startSpeechRecognition(
      'English',
      {
        onResult: (t, provider) => {
          setCrFeedback((prev) => (prev ? `${prev} ${t}` : t));
          notify(
            `[${operatingMode === 'live' ? `Live · ${provider || 'AI'}` : `Demo · ${provider || 'Browser Speech'}`}] Feedback captured. Review before verification.`,
            'info'
          );
        },
        onError: (_c, m) => notify(m, 'warning'),
        onEnd: () => {
          setIsDictating(false);
          stopDictationRef.current = null;
        },
      },
      operatingMode
    );
  };

  const arrivedCount = db.consultations.filter((c) => c.arrival_status === 'Arrived').length;
  const completedConCount = db.consultations.filter((c) => c.consultation_status === 'Completed').length;
  const pendingCrCount = db.referrals.filter((r) => r.current_status === 'Awaiting Hospital Feedback').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Receiving Hospital Specialist Portal</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Record patient arrival, consultation outcomes, and verified counter-referrals.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search incoming referrals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          />
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Incoming Referrals', value: db.referrals.length },
          { label: 'Patients Arrived', value: arrivedCount },
          { label: 'Consultations Completed', value: completedConCount },
          { label: 'Pending Consultations', value: Math.max(db.referrals.length - completedConCount, 0) },
          { label: 'Counter-Referrals Pending', value: pendingCrCount },
        ].map((m) => (
          <div key={m.label} className="bg-white rounded-xl p-4 border border-slate-200">
            <p className="text-xs font-medium text-slate-500">{m.label}</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Incoming Referrals Table */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-700" />
            <span>Incoming Referrals</span>
          </div>
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-3.5 py-2.5">Referral</th>
                  <th className="px-3.5 py-2.5">Patient</th>
                  <th className="px-3.5 py-2.5">Specialty</th>
                  <th className="px-3.5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReferrals.map((r) => {
                  const pat = db.patients.find((p) => p.id === r.patient_id);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedRefId(r.id)}
                      className={`cursor-pointer transition-colors ${
                        selectedRefId === r.id ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3.5 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {r.id}
                      </td>
                      <td className="px-3.5 py-3 text-xs font-semibold text-slate-900">
                        {pat?.patient_name}
                        <br />
                        <span className="font-normal text-slate-500">{r.destination_hospital}</span>
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-700">{r.specialty}</td>
                      <td className="px-3.5 py-3">
                        <StatusBadge status={r.current_status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Consultation & Counter-Referral Panel */}
        {referral && (
          <div className="lg:col-span-6 space-y-6">
            {/* Consultation Record Form */}
            <form onSubmit={handleSaveConsultation} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-indigo-700">{referral.id}</p>
                  <h2 className="text-lg font-bold text-slate-900">
                    {patient?.patient_name} · {referral.specialty}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">{referral.referral_reason}</p>
                </div>
                <StatusBadge status={referral.current_status} />
              </div>

              {referral.clinical_notes && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong className="text-slate-900">PHC Notes: </strong>
                  {referral.clinical_notes}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Arrival Status</label>
                  <select
                    value={arrivalStatus}
                    onChange={(e) => setArrivalStatus(e.target.value as 'Pending' | 'Arrived' | 'No Show')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Arrived">Arrived</option>
                    <option value="No Show">No Show</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Status</label>
                  <select
                    value={conStatus}
                    onChange={(e) => setConStatus(e.target.value as 'Pending' | 'In Progress' | 'Completed')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Specialist Name</label>
                  <input
                    type="text"
                    value={specialistName}
                    onChange={(e) => setSpecialistName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Date</label>
                  <input
                    type="date"
                    value={conDate}
                    onChange={(e) => setConDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Outcome</label>
                <textarea
                  rows={2}
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="Diagnosis, investigations performed, medications started..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-up Instructions</label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Return to PHC in 7 days for BP & ECG review"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Save Arrival &amp; Consultation Record
              </button>
            </form>

            {/* Counter-Referral Transmission Panel */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                  <ClipboardCheck className="w-4 h-4 text-indigo-700" />
                  <span>Counter-Referral to PHC</span>
                </h3>
                {existingCR && (
                  <span className="text-xs font-semibold text-indigo-700">
                    {existingCR.verification_status}
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">Clinical Feedback Summary *</label>
                  <div className="flex items-center gap-2.5">
                    {operatingMode === 'demo' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCrFeedback('Specialist evaluation completed; ECG and echocardiogram stable; continue current antihypertensive regimen.');
                          notify('[Demo · Simulated Feedback] Sample feedback inserted.', 'info');
                        }}
                        className="text-xs font-medium text-amber-800 hover:underline"
                      >
                        Sample Feedback
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={dictateFeedback}
                      className="text-xs font-semibold text-indigo-700 inline-flex items-center gap-1 hover:underline"
                    >
                      {isDictating ? <Square className="w-3 h-3 text-rose-600" /> : <Mic className="w-3 h-3" />}
                      <span>
                        {isDictating
                          ? 'Stop & Transcribe'
                          : operatingMode === 'live'
                          ? 'Dictate Feedback (Live)'
                          : 'Dictate Feedback (Demo)'}
                      </span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={crFeedback}
                  onChange={(e) => setCrFeedback(e.target.value)}
                  placeholder="Summary of specialist evaluation sent back to referring PHC..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PHC Continuity Recommendations *
                </label>
                <textarea
                  rows={2}
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  placeholder="Ongoing monitoring, medication refills, ASHA home check schedule..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={crVerified}
                  onChange={(e) => setCrVerified(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I verify as attending specialist that the diagnosis, medications, and PHC follow-up recommendations are accurate.
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleSubmitCounterReferral(false)}
                  className="py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitCounterReferral(true)}
                  className="py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verify &amp; Send to PHC</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
