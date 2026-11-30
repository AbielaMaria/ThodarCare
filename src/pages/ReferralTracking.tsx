import React from 'react';
import { Building2, PhoneCall, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { WorkflowTimeline } from '../components/WorkflowTimeline';
import { ReferralStatus } from '../types';

export const ReferralTracking: React.FC = () => {
  const { db, selectedReferralId, navigate, activeRole, updateReferralStatus } = useApp();

  const referral = db.referrals.find((r) => r.id === selectedReferralId) || db.referrals[0];
  if (!referral) return <div className="p-6 bg-white rounded-xl border border-slate-200">No referrals available.</div>;

  const patient = db.patients.find((p) => p.id === referral.patient_id);
  const worker = db.users.find((u) => u.id === referral.assigned_worker_id);
  const lastCall = db.callSessions.find((c) => c.referral_id === referral.id);
  const openTask = db.followUpTasks.find((t) => t.referral_id === referral.id);

  const getNextAction = (status: ReferralStatus) => {
    switch (status) {
      case 'Created':
      case 'Awaiting Patient Visit':
        return 'Initiate AI voice follow-up call to verify hospital visit or detect barriers.';
      case 'Follow-up Required':
        return 'ASHA/ANM worker to resolve identified patient barrier and log outreach.';
      case 'Call Unanswered':
      case 'Call Interrupted':
        return 'Re-attempt voice call or assign ASHA worker for direct home/phone contact.';
      case 'Visit Completed':
        return 'Hospital specialist to complete consultation summary.';
      case 'Awaiting Hospital Feedback':
        return 'Hospital specialist to verify and submit counter-referral to PHC.';
      case 'Counter-Referral Received':
        return 'PHC doctor to acknowledge counter-referral and verify follow-up action.';
      case 'Further Action Required':
        return 'Complete required PHC action before marking referral Completed.';
      case 'Completed':
        return 'Continuity loop verified and closed.';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Referral Tracking</h1>
          <p className="text-sm text-slate-600 mt-0.5">End-to-end status, assigned worker, and stage-by-stage timeline.</p>
        </div>
        <select
          value={referral.id}
          onChange={(e) => navigate('referral-tracking', { referralId: e.target.value })}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900"
        >
          {db.referrals.map((r) => {
            const pat = db.patients.find((p) => p.id === r.patient_id);
            return (
              <option key={r.id} value={r.id}>
                {r.id} — {pat?.patient_name} ({r.current_status})
              </option>
            );
          })}
        </select>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-indigo-700">{referral.id}</p>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                  {patient?.patient_name}
                  <span className="text-sm font-normal text-slate-500 ml-2">
                    {patient?.age}y · {patient?.preferred_language}
                  </span>
                </h2>
                <p className="text-xs font-mono text-slate-500 mt-0.5">{patient?.phone_number}</p>
              </div>
              <StatusBadge status={referral.current_status} />
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Referring PHC</p>
                <p className="font-semibold text-slate-900">{referral.referring_phc}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Destination Hospital · Specialty</p>
                <p className="font-semibold text-slate-900">
                  {referral.destination_hospital} · {referral.specialty}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Referral Reason</p>
                <p className="font-semibold text-slate-900">{referral.referral_reason}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Assigned Healthcare Worker</p>
                <p className="font-semibold text-slate-900">{worker?.name || 'Unassigned'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Last Follow-up Date</p>
                <p className="font-semibold text-slate-900 font-mono tabular-nums">
                  {lastCall?.started_at
                    ? `${new Date(lastCall.started_at).toLocaleDateString('en-IN')} (${
                        lastCall.execution_mode === 'live' ? 'Live AI' : 'Demo Simulated'
                      })`
                    : 'Not yet contacted'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Identified Barrier</p>
                <p className="font-semibold text-amber-800">
                  {openTask?.barrier_type || lastCall?.identified_barrier || 'None recorded'}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs font-semibold text-slate-700">Next Required Action</p>
              <p className="text-sm text-slate-900 mt-0.5">{getNextAction(referral.current_status)}</p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigate('voice-centre', { referralId: referral.id })}
                className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Open Voice Follow-up</span>
              </button>
              {openTask && (
                <button
                  type="button"
                  onClick={() => navigate('worker-dashboard')}
                  className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5 text-indigo-700" />
                  <span>Open Worker Task</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('hospital-dashboard')}
                className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Building2 className="w-3.5 h-3.5 text-slate-600" />
                <span>Hospital Portal</span>
              </button>
              {activeRole === 'phc_doctor' && referral.current_status !== 'Completed' && (
                <button
                  type="button"
                  onClick={() =>
                    updateReferralStatus(referral.id, 'Further Action Required', {
                      stage: 'PHC Review and Closure',
                      actor: 'PHC Doctor',
                      note: 'Flagged for additional PHC follow-up',
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-900 text-xs font-semibold whitespace-nowrap"
                >
                  Flag Further Action Required
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-bold text-slate-900 mb-4">Continuity Timeline</h2>
          <WorkflowTimeline events={referral.timeline} />
        </div>
      </div>
    </div>
  );
};
