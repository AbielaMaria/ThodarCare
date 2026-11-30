import React from 'react';
import { BarChart3, CheckCircle2, Download, PhoneCall, ShieldCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BarrierCategory } from '../types';

export const ReportsAnalytics: React.FC = () => {
  const { db, notify } = useApp();

  const totalReferrals = db.referrals.length;
  const completedReferrals = db.referrals.filter((r) => r.current_status === 'Completed').length;
  const completionRate = totalReferrals ? Math.round((completedReferrals / totalReferrals) * 100) : 0;

  const patientsContacted = new Set(db.callSessions.map((c) => c.patient_id)).size;
  const totalCalls = db.callSessions.length;
  const answeredCalls = db.callSessions.filter((c) => c.call_status === 'Completed').length;
  const callReachRate = totalCalls ? Math.round((answeredCalls / totalCalls) * 100) : 0;

  const totalTasks = db.followUpTasks.length;
  const pendingTasks = db.followUpTasks.filter(
    (t) => t.task_status === 'Pending' || t.task_status === 'In Progress' || t.task_status === 'Requires Assistance'
  ).length;
  const resolvedTasks = db.followUpTasks.filter((t) => t.task_status === 'Completed').length;
  const taskResolutionRate = totalTasks ? Math.round((resolvedTasks / totalTasks) * 100) : 0;

  const hospitalVisits = db.consultations.filter((c) => c.arrival_status === 'Arrived').length;
  const consultationsCompleted = db.consultations.filter((c) => c.consultation_status === 'Completed').length;
  const verifiedCRs = db.counterReferrals.filter((c) => c.verification_status === 'Verified').length;

  // Barrier Distribution
  const barrierMap = new Map<BarrierCategory, number>();
  db.followUpTasks.forEach((t) => {
    barrierMap.set(t.barrier_type, (barrierMap.get(t.barrier_type) || 0) + 1);
  });
  db.callSessions.forEach((c) => {
    if (c.identified_barrier && !db.followUpTasks.some((t) => t.referral_id === c.referral_id)) {
      barrierMap.set(c.identified_barrier, (barrierMap.get(c.identified_barrier) || 0) + 1);
    }
  });
  const barrierStats = Array.from(barrierMap.entries()).sort((a, b) => b[1] - a[1]);

  // Specialty Breakdown
  const specialtyCounts = db.referrals.reduce<Record<string, number>>((acc, r) => {
    acc[r.specialty] = (acc[r.specialty] || 0) + 1;
    return acc;
  }, {});

  // Hospital Breakdown
  const hospitalCounts = db.referrals.reduce<Record<string, number>>((acc, r) => {
    acc[r.destination_hospital] = (acc[r.destination_hospital] || 0) + 1;
    return acc;
  }, {});

  // Worker Summary
  const workers = db.users.filter((u) => u.role === 'asha_worker');

  const handleExportCsv = () => {
    const headers = [
      'Referral ID',
      'Patient ID',
      'Patient Name',
      'Language',
      'Referring PHC',
      'Destination Hospital',
      'Specialty',
      'Referral Date',
      'Current Status',
      'Identified Barrier',
      'Counter-Referral Verified',
    ];

    const rows = db.referrals.map((r) => {
      const p = db.patients.find((pat) => pat.id === r.patient_id);
      const task = db.followUpTasks.find((t) => t.referral_id === r.id);
      const call = db.callSessions.find((c) => c.referral_id === r.id);
      const cr = db.counterReferrals.find((c) => c.referral_id === r.id);

      const vals = [
        r.id,
        r.patient_id,
        p?.patient_name || '',
        p?.preferred_language || '',
        r.referring_phc,
        r.destination_hospital,
        r.specialty,
        r.referral_date,
        r.current_status,
        task?.barrier_type || call?.identified_barrier || 'None',
        cr?.phc_action_verified ? 'Yes' : cr?.verification_status === 'Verified' ? 'Pending PHC Review' : 'No',
      ];
      return vals.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `thodarcare-continuity-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('Referral continuity report exported as CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports &amp; Continuity Analytics</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Live metrics computed from active referrals, voice calls, ASHA field tasks, and hospital counter-referrals.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Download CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Referrals', value: `${totalReferrals}`, sub: 'Logged in network', icon: <BarChart3 className="w-4 h-4 text-indigo-700" /> },
          { label: 'Patients Contacted', value: `${patientsContacted}`, sub: `${callReachRate}% call completion`, icon: <PhoneCall className="w-4 h-4 text-indigo-700" /> },
          { label: 'Barriers Identified', value: `${barrierStats.reduce((s, [, c]) => s + c, 0)}`, sub: `${barrierStats.length} distinct types`, icon: <Users className="w-4 h-4 text-amber-700" /> },
          { label: 'Pending ASHA Tasks', value: `${pendingTasks}`, sub: `${taskResolutionRate}% resolved overall`, icon: <Users className="w-4 h-4 text-amber-700" /> },
          { label: 'Completed ASHA Tasks', value: `${resolvedTasks}`, sub: `of ${totalTasks} total tasks`, icon: <CheckCircle2 className="w-4 h-4 text-emerald-700" /> },
          { label: 'Hospital Visits', value: `${hospitalVisits}`, sub: 'Patient arrivals logged', icon: <CheckCircle2 className="w-4 h-4 text-sky-700" /> },
          { label: 'Consultations Completed', value: `${consultationsCompleted}`, sub: 'Specialist notes saved', icon: <CheckCircle2 className="w-4 h-4 text-indigo-700" /> },
          { label: 'Counter-Referrals Received', value: `${verifiedCRs}`, sub: 'Specialist-verified feedback', icon: <ShieldCheck className="w-4 h-4 text-indigo-700" /> },
          { label: 'Referral Closure Rate', value: `${completionRate}%`, sub: `${completedReferrals} of ${totalReferrals} closed`, icon: <CheckCircle2 className="w-4 h-4 text-emerald-700" /> },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="flex items-center justify-between text-slate-500 mb-1.5">
              <span className="text-xs font-medium">{kpi.label}</span>
              {kpi.icon}
            </div>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{kpi.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Barrier Categories */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-700" />
            <span>Identified Patient Barriers</span>
          </h2>
          {barrierStats.length === 0 ? (
            <p className="text-xs text-slate-500">No barriers recorded yet.</p>
          ) : (
            <div className="space-y-3.5">
              {barrierStats.map(([barrier, count]) => (
                <div key={barrier} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800">{barrier}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">{count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-600 rounded-full"
                      style={{ width: `${Math.round((count / Math.max(totalReferrals, 1)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Specialty & Hospital Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div>
            <h2 className="font-bold text-slate-900 mb-3">Referrals by Receiving Hospital</h2>
            <div className="space-y-2.5">
              {Object.entries(hospitalCounts).map(([hosp, count]) => (
                <div key={hosp} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-none">
                  <span className="text-slate-700 font-medium">{hosp}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-bold text-slate-900 mb-3">Top Referred Specialties</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {Object.entries(specialtyCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([spec, count]) => (
                  <div key={spec} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium truncate pr-2">{spec}</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{count}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* ASHA / ANM Worker Outreach Summary */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900">
          ASHA / ANM Worker Task Summary
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Worker Name</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3 text-right">Assigned Referrals</th>
                <th className="px-4 py-3 text-right">Follow-up Tasks</th>
                <th className="px-4 py-3 text-right">Completed Tasks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workers.map((w) => {
                const assignedRefs = db.referrals.filter((r) => r.assigned_worker_id === w.id).length;
                const workerTasks = db.followUpTasks.filter((t) => t.assigned_worker_id === w.id);
                const workerDone = workerTasks.filter((t) => t.task_status === 'Completed').length;
                return (
                  <tr key={w.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{w.name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{w.organisation}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">{assignedRefs}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">{workerTasks.length}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700">{workerDone}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
