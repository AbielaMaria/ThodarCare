import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  PhoneCall,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { ReferralStatus } from '../types';

export const MainDashboard: React.FC = () => {
  const { db, activeRole, navigate } = useApp();

  const total = db.referrals.length;
  const completed = db.referrals.filter((r) => r.current_status === 'Completed').length;
  const pending = db.referrals.filter((r) => r.current_status !== 'Completed').length;
  const followUpsReq = db.referrals.filter((r) =>
    ['Follow-up Required', 'Call Unanswered', 'Call Interrupted', 'Further Action Required'].includes(r.current_status)
  ).length;
  const unresolvedBarriers = db.followUpTasks.filter((t) => t.task_status !== 'Completed').length;
  const pendingCounterReferrals = db.counterReferrals.filter(
    (c) => c.verification_status === 'Verified' && !c.phc_acknowledgement
  );

  const statusCounts = db.referrals.reduce<Record<string, number>>((acc, r) => {
    acc[r.current_status] = (acc[r.current_status] || 0) + 1;
    return acc;
  }, {});

  const getPatientName = (id: string) => db.patients.find((p) => p.id === id)?.patient_name || id;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {activeRole === 'asha_worker'
              ? 'ASHA / ANM Care Overview'
              : activeRole === 'hospital_staff'
              ? 'Hospital Referral Overview'
              : 'PHC Referral Continuity Dashboard'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Active referrals, voice follow-ups, field barriers, and verified hospital counter-referrals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {activeRole === 'phc_doctor' && (
            <button
              type="button"
              onClick={() => navigate('create-referral')}
              className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Create Referral</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('voice-centre', { referralId: 'REF-2026-001' })}
            className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <PhoneCall className="w-4 h-4 text-indigo-700" />
            <span>Initiate Follow-up</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('patients')}
            className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Users className="w-4 h-4 text-slate-600" />
            <span>View Patients</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Referrals', value: total, icon: <Users className="w-4 h-4 text-indigo-700" /> },
          { label: 'Completed Referrals', value: completed, icon: <CheckCircle2 className="w-4 h-4 text-emerald-700" /> },
          { label: 'Pending Referrals', value: pending, icon: <Clock className="w-4 h-4 text-sky-700" /> },
          { label: 'Follow-ups Required', value: followUpsReq, icon: <PhoneCall className="w-4 h-4 text-amber-700" /> },
          { label: 'Unresolved Barriers', value: unresolvedBarriers, icon: <AlertTriangle className="w-4 h-4 text-rose-700" /> },
        ].map((card) => (
          <div key={card.label} className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium">{card.label}</span>
              {card.icon}
            </div>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Referrals Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Recent Referrals</h2>
            <button
              type="button"
              onClick={() => navigate('patients')}
              className="text-xs font-semibold text-indigo-700 hover:underline"
            >
              View Directory
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Referral ID</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Specialty · Hospital</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.referrals.slice(0, 7).map((ref) => (
                  <tr key={ref.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {ref.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{getPatientName(ref.patient_id)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{ref.specialty}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{ref.destination_hospital}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ref.current_status} />
                    </td>
                    <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate('voice-centre', { referralId: ref.id })}
                        className="text-xs font-semibold text-indigo-700 hover:underline"
                      >
                        Call
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('referral-tracking', { referralId: ref.id })}
                        className="text-xs font-semibold text-slate-700 hover:underline"
                      >
                        Track
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-4">Referral Status Distribution</h2>
            <div className="space-y-3">
              {Object.entries(statusCounts).map(([st, count]) => (
                <div key={st} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <StatusBadge status={st as ReferralStatus} />
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">{count}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-700 rounded-full"
                      style={{ width: `${Math.round((count / Math.max(total, 1)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-indigo-700" />
                <span>Pending Counter-Referrals</span>
              </h2>
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {pendingCounterReferrals.length}
              </span>
            </div>
            {pendingCounterReferrals.length === 0 ? (
              <p className="text-xs text-slate-500">All verified hospital counter-referrals acknowledged.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingCounterReferrals.map((cr) => (
                  <div key={cr.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold text-slate-900">
                      <span className="font-mono">{cr.referral_id}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{cr.hospital_name}</span>
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-1">{cr.feedback}</p>
                    <button
                      type="button"
                      onClick={() => navigate('counter-referrals')}
                      className="mt-2 text-xs font-semibold text-indigo-700 inline-flex items-center gap-1 hover:underline"
                    >
                      <span>Review &amp; Acknowledge</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-3">Recent Follow-up Activity</h2>
            <div className="divide-y divide-slate-100">
              {db.callSessions.slice(0, 3).map((cs) => (
                <div key={cs.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                  <div className="flex justify-between font-semibold text-slate-900">
                    <span>{getPatientName(cs.patient_id)}</span>
                    <span className="text-indigo-700">{cs.call_status}</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{cs.call_outcome}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
