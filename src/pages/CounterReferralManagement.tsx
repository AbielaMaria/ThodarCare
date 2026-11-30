import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, FileCheck2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';

export const CounterReferralManagement: React.FC = () => {
  const { db, acknowledgeCounterReferral, navigate, notify } = useApp();
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'ACTION_REQUIRED' | 'VERIFIED'>('ALL');
  const [selectedCrId, setSelectedCrId] = useState<string>(db.counterReferrals[0]?.id || '');
  const [nextActionText, setNextActionText] = useState('');

  const filtered = db.counterReferrals.filter((cr) => {
    if (filter === 'PENDING') return cr.verification_status === 'Verified' && !cr.phc_acknowledgement;
    if (filter === 'ACTION_REQUIRED') return cr.phc_acknowledgement && !cr.phc_action_verified;
    if (filter === 'VERIFIED') return cr.phc_action_verified;
    return true;
  });

  const selectedCr =
    db.counterReferrals.find((c) => c.id === selectedCrId) || filtered[0] || db.counterReferrals[0];
  const referral = db.referrals.find((r) => r.id === selectedCr?.referral_id);
  const patient = db.patients.find((p) => p.id === referral?.patient_id);

  const handleAcknowledge = (verifyComplete: boolean) => {
    if (!selectedCr) return;
    const actionText = nextActionText.trim() || selectedCr.phc_next_action;
    if (!actionText) {
      notify('Please document the PHC next action or follow-up plan before acknowledging.', 'warning');
      return;
    }
    acknowledgeCounterReferral(selectedCr.id, actionText, verifyComplete);
    setNextActionText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Counter-Referral Management</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Review specialist feedback from receiving hospitals, log PHC follow-up actions, and close the continuity loop.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'PENDING', label: 'Pending PHC Review' },
            { id: 'ACTION_REQUIRED', label: 'Further Action' },
            { id: 'VERIFIED', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Counter-Referrals List */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900 flex items-center justify-between">
            <span>Hospital Counter-Referrals</span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">{filtered.length}</span>
          </div>
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No counter-referrals match this filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((cr) => {
                const ref = db.referrals.find((r) => r.id === cr.referral_id);
                const pat = db.patients.find((p) => p.id === ref?.patient_id);
                const isSelected = selectedCr?.id === cr.id;
                return (
                  <button
                    key={cr.id}
                    type="button"
                    onClick={() => {
                      setSelectedCrId(cr.id);
                      setNextActionText(cr.phc_next_action || '');
                    }}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-700">{cr.id}</span>
                      <span className="text-xs font-semibold text-slate-600">
                        {cr.phc_action_verified
                          ? 'Loop Closed'
                          : cr.phc_acknowledgement
                          ? 'Action Required'
                          : cr.verification_status === 'Verified'
                          ? 'Awaiting PHC Review'
                          : 'Draft'}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-slate-900 mt-1">
                      {pat?.patient_name || cr.referral_id}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {cr.hospital_name} · {cr.specialist_name}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail & PHC Verification Panel */}
        <div className="lg:col-span-7">
          {!selectedCr ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Select a counter-referral to inspect specialist feedback and verify PHC continuity actions.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-indigo-700">
                    {selectedCr.id} · {selectedCr.referral_id}
                  </p>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                    {patient?.patient_name}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selectedCr.hospital_name} · {selectedCr.specialist_name}
                  </p>
                </div>
                {referral && <StatusBadge status={referral.current_status} />}
              </div>

              {referral && (
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Original Referral: </span>
                  {referral.specialty} — {referral.referral_reason}
                </div>
              )}

              <div className="space-y-3">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-xs font-semibold text-slate-700 mb-1">Hospital Specialist Feedback</p>
                  <p className="text-sm text-slate-900 leading-relaxed">{selectedCr.feedback}</p>
                </div>

                <div className="p-4 rounded-lg bg-indigo-50/60 border border-indigo-200">
                  <p className="text-xs font-semibold text-indigo-900 mb-1">Continuity Recommendations for PHC</p>
                  <p className="text-sm text-slate-900 leading-relaxed">{selectedCr.recommendations}</p>
                </div>
              </div>

              {selectedCr.verification_status === 'Draft' ? (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>This counter-referral is still a Draft at the receiving hospital and must be verified by the specialist before PHC closure.</span>
                </div>
              ) : selectedCr.phc_action_verified ? (
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
                  <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4" />
                    <span>PHC Review &amp; Continuity Loop Verified</span>
                  </p>
                  <p className="text-sm text-slate-800">{selectedCr.phc_next_action}</p>
                  {selectedCr.phc_acknowledged_at && (
                    <p className="text-xs font-mono text-slate-500">
                      Verified on {new Date(selectedCr.phc_acknowledged_at).toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      PHC Follow-up Action Plan *
                    </label>
                    <textarea
                      rows={3}
                      value={nextActionText || selectedCr.phc_next_action}
                      onChange={(e) => setNextActionText(e.target.value)}
                      placeholder="e.g. Scheduled weekly PHC nurse BP & urine dipstick monitoring and confirmed Labetalol stock..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleAcknowledge(false)}
                      className="px-4 py-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      <span>Acknowledge &amp; Flag Further Action</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAcknowledge(true)}
                      className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Acknowledge &amp; Mark Referral Completed</span>
                    </button>
                  </div>
                </div>
              )}

              {referral && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('referral-tracking', { referralId: referral.id })}
                    className="text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    View Full 9-Stage Continuity Timeline →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
