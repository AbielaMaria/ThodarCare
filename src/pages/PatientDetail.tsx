import React from 'react';
import { ArrowLeft, Building2, ClipboardCheck, FilePlus2, PhoneCall, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { WorkflowTimeline } from '../components/WorkflowTimeline';

export const PatientDetail: React.FC = () => {
  const { db, selectedPatientId, navigate } = useApp();
  const patient = db.patients.find((p) => p.id === selectedPatientId) || db.patients[0];

  if (!patient) {
    return <div className="p-6 bg-white rounded-xl border border-slate-200">No patient selected.</div>;
  }

  const referrals = db.referrals.filter((r) => r.patient_id === patient.id);
  const latestReferral = referrals[0];
  const calls = db.callSessions.filter((c) => c.patient_id === patient.id);
  const tasks = db.followUpTasks.filter((t) => t.patient_id === patient.id);
  const consultations = db.consultations.filter((c) => referrals.some((r) => r.id === c.referral_id));
  const counterReferrals = db.counterReferrals.filter((cr) => referrals.some((r) => r.id === cr.referral_id));
  const assignedWorker = db.users.find((u) => u.id === latestReferral?.assigned_worker_id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('patients')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Patient Directory</span>
        </button>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => navigate('create-referral', { patientId: patient.id })}
            className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>New Referral</span>
          </button>
          {latestReferral && (
            <button
              type="button"
              onClick={() => navigate('voice-centre', { referralId: latestReferral.id })}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4 text-indigo-700" />
              <span>Initiate Call</span>
            </button>
          )}
        </div>
      </div>

      {/* Personal Details */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold text-indigo-700">{patient.id}</p>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">{patient.patient_name}</h1>
            <p className="text-sm text-slate-600 mt-1.5 tabular-nums">
              <span>{patient.age} yrs</span>
              <span aria-hidden="true"> · </span>
              <span>{patient.gender}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono">{patient.phone_number}</span>
              <span aria-hidden="true"> · </span>
              <span>Preferred Language: <strong className="text-slate-900">{patient.preferred_language}</strong></span>
            </p>
            <p className="text-xs text-slate-500 mt-1">Registered Facility: {patient.phc_id}</p>
          </div>
          {latestReferral && <StatusBadge status={latestReferral.current_status} />}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Referral History */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-3 tabular-nums">Referral History ({referrals.length})</h2>
            {referrals.length === 0 ? (
              <p className="text-xs text-slate-500">No referrals recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {referrals.map((r) => (
                  <div key={r.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        <span className="font-mono text-xs text-indigo-700">{r.id}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{r.specialty}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{r.destination_hospital}</span>
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{r.referral_reason}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={r.current_status} />
                      <button
                        type="button"
                        onClick={() => navigate('referral-tracking', { referralId: r.id })}
                        className="text-xs font-semibold text-indigo-700 hover:underline whitespace-nowrap"
                      >
                        Track
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Call History */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-900 mb-3">Call History &amp; Identified Barriers</h2>
            {calls.length === 0 ? (
              <p className="text-xs text-slate-500">No voice follow-up calls recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {calls.map((c) => (
                  <div key={c.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="text-slate-900">
                        <span className="font-mono">{c.id}</span> · {c.preferred_language} · {c.call_status}
                      </span>
                      {c.identified_barrier && (
                        <span className="text-amber-800 font-semibold">Barrier: {c.identified_barrier}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{c.call_outcome}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Worker, Hospital & Counter-Referral Updates */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2 mb-2">
                <UserCheck className="w-4 h-4 text-indigo-700" />
                <span>Assigned Healthcare Worker</span>
              </h3>
              <p className="text-sm font-semibold text-slate-900">{assignedWorker?.name || 'Unassigned'}</p>
              <div className="mt-3 divide-y divide-slate-100">
                {tasks.map((t) => (
                  <div key={t.id} className="py-2 first:pt-0 last:pb-0 text-xs">
                    <p className="font-semibold text-slate-800">
                      {t.barrier_type} · {t.task_status}
                    </p>
                    <p className="text-slate-600 mt-0.5">{t.worker_notes || t.task_description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2 mb-2">
                <Building2 className="w-4 h-4 text-indigo-700" />
                <span>Hospital &amp; Counter-Referral</span>
              </h3>
              <div className="space-y-3">
                {consultations.map((con) => (
                  <div key={con.id} className="text-xs pb-2 border-b border-slate-100 last:border-none">
                    <p className="font-semibold text-slate-900">
                      {con.hospital_name} · {con.consultation_status}
                    </p>
                    <p className="text-slate-600 mt-0.5">{con.consultation_outcome || 'Consultation pending'}</p>
                  </div>
                ))}
                {counterReferrals.map((cr) => (
                  <div key={cr.id} className="text-xs">
                    <p className="font-semibold text-emerald-800 flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>{cr.verification_status} Counter-Referral</span>
                    </p>
                    <p className="text-slate-700 mt-0.5">{cr.recommendations}</p>
                  </div>
                ))}
                {consultations.length === 0 && counterReferrals.length === 0 && (
                  <p className="text-xs text-slate-500">No hospital consultation recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900 mb-4">Complete Status Timeline</h2>
          {latestReferral ? (
            <WorkflowTimeline events={latestReferral.timeline} />
          ) : (
            <p className="text-xs text-slate-500">Create a referral to view continuity timeline.</p>
          )}
        </div>
      </div>
    </div>
  );
};
