import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Mic, Square, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { startSpeechRecognition } from '../services/voiceService';
import { FollowUpTask, WorkerActionOption } from '../types';

const ACTION_OPTIONS: WorkerActionOption[] = [
  'Patient contacted',
  'Transport assistance coordinated',
  'Appointment assistance provided',
  'Patient advised to visit hospital',
  'Unable to contact patient',
  'Further assistance required',
];

export const WorkerDashboard: React.FC = () => {
  const { db, updateWorkerTask, notify, operatingMode } = useApp();
  const [selectedTaskId, setSelectedTaskId] = useState<string>(db.followUpTasks[0]?.id || '');

  const selectedTask = db.followUpTasks.find((t) => t.id === selectedTaskId) || db.followUpTasks[0];
  const [actions, setActions] = useState<WorkerActionOption[]>(selectedTask?.actions_taken || []);
  const [notes, setNotes] = useState<string>(selectedTask?.worker_notes || '');
  const [status, setStatus] = useState<FollowUpTask['task_status']>(
    selectedTask?.task_status === 'Pending' ? 'Completed' : selectedTask?.task_status || 'In Progress'
  );

  useEffect(() => {
    if (!selectedTask) return;
    setActions(selectedTask.actions_taken);
    setNotes(selectedTask.worker_notes);
    setStatus(selectedTask.task_status === 'Pending' ? 'Completed' : selectedTask.task_status);
  }, [selectedTaskId, selectedTask?.id]);

  const selectTask = (task: FollowUpTask) => {
    setSelectedTaskId(task.id);
    setActions(task.actions_taken);
    setNotes(task.worker_notes);
    setStatus(task.task_status === 'Pending' ? 'Completed' : task.task_status);
  };

  const toggleAction = (opt: WorkerActionOption) => {
    setActions((prev) => (prev.includes(opt) ? prev.filter((a) => a !== opt) : [...prev, opt]));
  };

  const [isDictating, setIsDictating] = useState(false);
  const stopDictationRef = useRef<(() => void) | null>(null);

  const handleDictateNotes = () => {
    if (isDictating) {
      stopDictationRef.current?.();
      stopDictationRef.current = null;
      return;
    }
    setIsDictating(true);
    stopDictationRef.current = startSpeechRecognition(
      'English',
      {
        onResult: (text, provider) => {
          setNotes((prev) => (prev ? `${prev} ${text}` : text));
          notify(
            `[${operatingMode === 'live' ? `Live · ${provider || 'AI'}` : `Demo · ${provider || 'Browser Speech'}`}] Worker note captured.`,
            'info'
          );
        },
        onError: (_c, msg) => notify(msg, 'warning'),
        onEnd: () => {
          setIsDictating(false);
          stopDictationRef.current = null;
        },
      },
      operatingMode
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    if (actions.length === 0 && !notes.trim()) {
      notify('Please select at least one action taken or enter notes.', 'warning');
      return;
    }
    updateWorkerTask(selectedTask.id, {
      task_status: status,
      actions_taken: actions,
      worker_notes: notes.trim(),
    });
  };

  const total = db.followUpTasks.length;
  const pending = db.followUpTasks.filter((t) => t.task_status === 'Pending' || t.task_status === 'In Progress').length;
  const completed = db.followUpTasks.filter((t) => t.task_status === 'Completed').length;
  const urgent = db.followUpTasks.filter((t) => t.priority === 'Urgent' || t.priority === 'High').length;

  const getPatient = (id: string) => db.patients.find((p) => p.id === id);
  const getReferral = (id: string) => db.referrals.find((r) => r.id === id);
  const getCallTranscript = (referralId: string) =>
    db.callSessions.find((c) => c.referral_id === referralId)?.transcript || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ASHA / ANM Healthcare Worker Dashboard</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Review AI-identified patient barriers and record field coordination updates.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Assigned Tasks', value: total, icon: <UserCheck className="w-4 h-4 text-indigo-700" /> },
          { label: 'Pending Tasks', value: pending, icon: <Clock className="w-4 h-4 text-amber-700" /> },
          { label: 'Completed Tasks', value: completed, icon: <CheckCircle2 className="w-4 h-4 text-emerald-700" /> },
          { label: 'High / Urgent Follow-ups', value: urgent, icon: <AlertCircle className="w-4 h-4 text-rose-700" /> },
        ].map((m) => (
          <div key={m.label} className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium">{m.label}</span>
              {m.icon}
            </div>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Task Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 font-bold text-slate-900">Assigned Follow-up Tasks</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Task ID</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Identified Barrier</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.followUpTasks.map((t) => {
                  const pat = getPatient(t.patient_id);
                  const active = selectedTask?.id === t.id;
                  return (
                    <tr
                      key={t.id}
                      onClick={() => selectTask(t)}
                      className={`cursor-pointer transition-colors ${active ? 'bg-indigo-50/80' : 'hover:bg-slate-50'}`}
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{t.id}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-900">{pat?.patient_name}</span>
                        <br />
                        <span className="font-mono text-xs text-slate-500">{t.referral_id}</span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-amber-800">{t.barrier_type}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-rose-700">{t.priority}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-800">{t.task_status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Task Action Panel */}
        {selectedTask && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <p className="font-mono text-xs font-semibold text-indigo-700">
                {selectedTask.id} · {selectedTask.referral_id}
              </p>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                {getPatient(selectedTask.patient_id)?.patient_name}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                <span className="font-mono">{getPatient(selectedTask.patient_id)?.phone_number}</span>
                <span aria-hidden="true"> · </span>
                <span>{getReferral(selectedTask.referral_id)?.destination_hospital}</span>
              </p>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs">
              <p className="font-bold text-amber-900">Barrier: {selectedTask.barrier_type}</p>
              <p className="text-slate-700 mt-1">{selectedTask.task_description}</p>
            </div>

            {getCallTranscript(selectedTask.referral_id).length > 0 && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 max-h-36 overflow-y-auto space-y-1.5">
                <p className="text-[11px] font-bold text-slate-800">Voice Call Transcript Excerpt</p>
                {getCallTranscript(selectedTask.referral_id).map((tr) => (
                  <p key={tr.id} className="text-xs text-slate-700">
                    <strong>{tr.speaker}:</strong> {tr.text}
                  </p>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Record Actions Taken</p>
                <div className="space-y-1.5">
                  {ACTION_OPTIONS.map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={actions.includes(opt)}
                        onChange={() => toggleAction(opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700">Worker Notes</label>
                  <div className="flex items-center gap-2.5">
                    {operatingMode === 'demo' && (
                      <button
                        type="button"
                        onClick={() => {
                          setNotes('Coordinated PHC referral van pickup at 8:00 AM for District Hospital visit.');
                          notify('[Demo · Simulated Note] Sample field note inserted.', 'info');
                        }}
                        className="text-xs font-medium text-amber-800 hover:underline"
                      >
                        Sample Note
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleDictateNotes}
                      className="text-xs font-semibold text-indigo-700 inline-flex items-center gap-1 hover:underline"
                    >
                      {isDictating ? <Square className="w-3 h-3 text-rose-600" /> : <Mic className="w-3 h-3" />}
                      <span>
                        {isDictating
                          ? 'Stop & Transcribe'
                          : operatingMode === 'live'
                          ? 'Voice Input (Live)'
                          : 'Voice Input (Demo)'}
                      </span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Coordinated free PHC referral van for tomorrow morning..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Task Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as FollowUpTask['task_status'])}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Requires Assistance">Requires Further Assistance</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold"
              >
                Update Progress
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
