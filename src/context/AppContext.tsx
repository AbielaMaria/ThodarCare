import React, { createContext, useContext, useEffect, useState } from 'react';
import { buildInitialTimeline, INITIAL_SEED_DATA } from '../data/seedData';
import { loadDatabaseState, persistDatabaseState, resetDemoDatabase } from '../services/dataService';
import { fetchLiveVoiceStatus, LiveCredentialStatus } from '../services/voiceService';
import {
  AppDatabaseState,
  CallSession,
  CounterReferral,
  FollowUpTask,
  HospitalConsultation,
  OperatingMode,
  Patient,
  Referral,
  ReferralStatus,
  TimelineStageKey,
  UserRole,
  WorkerActionOption,
} from '../types';

export type PageRoute =
  | 'landing'
  | 'dashboard'
  | 'patients'
  | 'patient-detail'
  | 'create-referral'
  | 'referral-tracking'
  | 'voice-centre'
  | 'worker-dashboard'
  | 'hospital-dashboard'
  | 'counter-referrals'
  | 'analytics';

interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

interface AppContextType {
  db: AppDatabaseState;
  loading: boolean;
  persistenceMode: 'supabase' | 'demo';
  operatingMode: OperatingMode;
  setOperatingMode: (mode: OperatingMode) => void;
  liveCapabilities: LiveCredentialStatus;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  route: PageRoute;
  selectedPatientId: string | null;
  selectedReferralId: string | null;
  navigate: (route: PageRoute, params?: { patientId?: string; referralId?: string }) => void;
  toasts: ToastMessage[];
  notify: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;

  addPatient: (patient: Omit<Patient, 'id' | 'created_at'>) => Patient;
  createReferral: (input: Omit<Referral, 'id' | 'created_at' | 'updated_at' | 'timeline' | 'current_status'>) => Referral;
  updateReferralStatus: (
    referralId: string,
    status: ReferralStatus,
    stageNote?: { stage: TimelineStageKey; actor: string; note: string }
  ) => void;
  saveCallOutcome: (session: CallSession) => void;
  updateWorkerTask: (
    taskId: string,
    updates: {
      task_status: FollowUpTask['task_status'];
      actions_taken: WorkerActionOption[];
      worker_notes: string;
    }
  ) => void;
  saveHospitalConsultation: (
    referralId: string,
    updates: Omit<HospitalConsultation, 'id' | 'referral_id'>
  ) => void;
  submitCounterReferral: (input: {
    referral_id: string;
    specialist_name: string;
    hospital_name: string;
    feedback: string;
    recommendations: string;
    verifyAndSend: boolean;
  }) => void;
  acknowledgeCounterReferral: (counterReferralId: string, nextAction: string, verifyComplete: boolean) => void;
  resetDemo: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabaseState>(INITIAL_SEED_DATA);
  const [loading, setLoading] = useState(true);
  const [persistenceMode, setPersistenceMode] = useState<'supabase' | 'demo'>('demo');
  const [operatingMode, setOperatingModeState] = useState<OperatingMode>('demo');
  const [liveCapabilities, setLiveCapabilities] = useState<LiveCredentialStatus>({
    geminiConfigured: false,
    sarvamConfigured: false,
    liveAvailable: false,
  });
  const [activeRole, setActiveRoleState] = useState<UserRole>('phc_doctor');
  const [route, setRoute] = useState<PageRoute>('landing');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>('PAT-1001');
  const [selectedReferralId, setSelectedReferralId] = useState<string | null>('REF-2026-001');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    loadDatabaseState().then(({ data, mode }) => {
      setDb(data);
      setPersistenceMode(mode);
      setLoading(false);
    });
    fetchLiveVoiceStatus().then((caps) => {
      setLiveCapabilities(caps);
      const saved =
        typeof window !== 'undefined' ? window.localStorage.getItem('thodarcare_operating_mode') : null;
      if (saved === 'demo') {
        setOperatingModeState('demo');
      } else if (saved === 'live') {
        setOperatingModeState(caps.liveAvailable ? 'live' : 'demo');
      } else {
        setOperatingModeState(caps.liveAvailable ? 'live' : 'demo');
      }
    });
  }, []);

  const setOperatingMode = (mode: OperatingMode) => {
    setOperatingModeState(mode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('thodarcare_operating_mode', mode);
    }
    if (mode === 'live') {
      if (liveCapabilities.liveAvailable) {
        notify('Switched to Live AI Mode (Sarvam / Gemini APIs).', 'info');
      } else {
        notify(
          'Live AI Mode selected, but server API credentials are not configured. Calls will report credential errors until configured or switched to Demo Mode.',
          'warning'
        );
      }
    } else {
      notify('Switched to Demo Mode (Browser speech, predefined replies, and simulated AI).', 'info');
    }
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const notify = (message: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const commitDb = (updater: (prev: AppDatabaseState) => AppDatabaseState) => {
    setDb((prev) => {
      const next = updater(prev);
      persistDatabaseState(next).catch((err) => console.error('Persist error:', err));
      return next;
    });
  };

  const navigate = (nextRoute: PageRoute, params?: { patientId?: string; referralId?: string }) => {
    if (params?.patientId) setSelectedPatientId(params.patientId);
    if (params?.referralId) setSelectedReferralId(params.referralId);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setActiveRole = (role: UserRole) => {
    setActiveRoleState(role);
    if (route === 'landing') return;
    if (role === 'patient') navigate('voice-centre', { referralId: selectedReferralId || 'REF-2026-001' });
    else if (role === 'asha_worker') navigate('worker-dashboard');
    else if (role === 'hospital_staff') navigate('hospital-dashboard');
    else navigate('dashboard');
  };

  const advanceTimeline = (
    timeline: Referral['timeline'],
    stage: TimelineStageKey,
    status: 'completed' | 'in_progress' | 'skipped',
    actor?: string,
    note?: string
  ) => {
    const now = new Date().toISOString();
    return timeline.map((ev) =>
      ev.stage === stage
        ? { ...ev, status, timestamp: status === 'completed' ? now : ev.timestamp, actor, note }
        : ev
    );
  };

  const addPatient = (input: Omit<Patient, 'id' | 'created_at'>): Patient => {
    const num = 1001 + db.patients.length + Math.floor(Math.random() * 50);
    const created: Patient = {
      ...input,
      id: `PAT-${num}`,
      created_at: new Date().toISOString(),
    };
    commitDb((prev) => ({ ...prev, patients: [created, ...prev.patients] }));
    notify(`Registered patient ${created.patient_name} (${created.id})`);
    return created;
  };

  const createReferral = (
    input: Omit<Referral, 'id' | 'created_at' | 'updated_at' | 'timeline' | 'current_status'>
  ): Referral => {
    const now = new Date().toISOString();
    const seq = String(db.referrals.length + 1).padStart(3, '0');
    const created: Referral = {
      ...input,
      id: `REF-2026-${seq}`,
      current_status: 'Awaiting Patient Visit',
      assigned_worker_id: input.assigned_worker_id || 'USR-WRK-01',
      timeline: buildInitialTimeline(1, now),
      created_at: now,
      updated_at: now,
    };
    commitDb((prev) => ({ ...prev, referrals: [created, ...prev.referrals] }));
    notify(`Referral ${created.id} created and verified.`);
    return created;
  };

  const updateReferralStatus = (
    referralId: string,
    status: ReferralStatus,
    stageNote?: { stage: TimelineStageKey; actor: string; note: string }
  ) => {
    const now = new Date().toISOString();
    commitDb((prev) => ({
      ...prev,
      referrals: prev.referrals.map((r) => {
        if (r.id !== referralId) return r;
        const timeline = stageNote
          ? advanceTimeline(r.timeline, stageNote.stage, 'completed', stageNote.actor, stageNote.note)
          : r.timeline;
        return { ...r, current_status: status, timeline, updated_at: now };
      }),
    }));
    notify(`Referral ${referralId} updated to "${status}".`, 'info');
  };

  const saveCallOutcome = (session: CallSession) => {
    const now = new Date().toISOString();
    commitDb((prev) => {
      const referral = prev.referrals.find((r) => r.id === session.referral_id);
      let nextStatus: ReferralStatus = referral?.current_status || 'Awaiting Patient Visit';

      if (session.call_status === 'Unanswered') nextStatus = 'Call Unanswered';
      else if (session.call_status === 'Interrupted') nextStatus = 'Call Interrupted';
      else if (session.call_status === 'Completed' && session.identified_barrier && session.patient_confirmation) {
        nextStatus = 'Follow-up Required';
      } else if (session.call_status === 'Completed' && !session.identified_barrier) {
        nextStatus = 'Visit Completed';
      }

      const updatedReferrals = prev.referrals.map((r) => {
        if (r.id !== session.referral_id) return r;
        let timeline = advanceTimeline(
          r.timeline,
          'Patient Contacted',
          session.call_status === 'Completed' ? 'completed' : 'in_progress',
          'ThodarCare AI Voice',
          session.call_outcome
        );
        if (session.identified_barrier && session.patient_confirmation) {
          timeline = advanceTimeline(
            timeline,
            'Barrier Identified / Visit Confirmed',
            'completed',
            'Patient Confirmed',
            session.identified_barrier
          );
        } else if (session.call_status === 'Completed' && !session.identified_barrier) {
          timeline = advanceTimeline(
            timeline,
            'Barrier Identified / Visit Confirmed',
            'completed',
            'Patient Reported',
            'Hospital visit confirmed (no barrier)'
          );
          timeline = advanceTimeline(
            timeline,
            'Healthcare Worker Follow-up',
            'skipped',
            'System',
            'Skipped — patient already visited'
          );
          timeline = advanceTimeline(timeline, 'Hospital Visit', 'completed', 'Patient Reported', 'Confirmed visit completed');
        }
        return { ...r, current_status: nextStatus, timeline, updated_at: now };
      });

      let updatedTasks = prev.followUpTasks;
      if (session.call_status === 'Completed' && session.identified_barrier && session.patient_confirmation && referral) {
        const patient = prev.patients.find((p) => p.id === referral.patient_id);
        const existingOpen = prev.followUpTasks.find(
          (t) => t.referral_id === referral.id && t.task_status !== 'Completed'
        );
        if (!existingOpen) {
          const newTask: FollowUpTask = {
            id: `TSK-${3001 + prev.followUpTasks.length}`,
            referral_id: referral.id,
            patient_id: referral.patient_id,
            assigned_worker_id: referral.assigned_worker_id || 'USR-WRK-01',
            barrier_type: session.identified_barrier,
            task_description: `Assist ${patient?.patient_name || 'patient'} with ${session.identified_barrier} for ${referral.specialty} visit at ${referral.destination_hospital}.`,
            priority: session.identified_barrier === 'Health-related Difficulty' ? 'Urgent' : 'High',
            task_status: 'Pending',
            actions_taken: [],
            worker_notes: '',
            assigned_date: now,
          };
          updatedTasks = [newTask, ...prev.followUpTasks];
        }
      }

      return {
        ...prev,
        callSessions: [session, ...prev.callSessions],
        referrals: updatedReferrals,
        followUpTasks: updatedTasks,
      };
    });

    if (session.identified_barrier && session.patient_confirmation) {
      notify(`Call saved. Barrier "${session.identified_barrier}" confirmed & ASHA follow-up task created.`);
    } else {
      notify(`Call session saved (${session.call_status}).`, 'info');
    }
  };

  const updateWorkerTask = (
    taskId: string,
    updates: {
      task_status: FollowUpTask['task_status'];
      actions_taken: WorkerActionOption[];
      worker_notes: string;
    }
  ) => {
    const now = new Date().toISOString();
    commitDb((prev) => {
      const targetTask = prev.followUpTasks.find((t) => t.id === taskId);
      const updatedTasks = prev.followUpTasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              ...updates,
              completed_at: updates.task_status === 'Completed' ? now : t.completed_at,
            }
          : t
      );

      const updatedReferrals = prev.referrals.map((r) => {
        if (!targetTask || r.id !== targetTask.referral_id) return r;
        let nextStatus: ReferralStatus = r.current_status;
        if (updates.task_status === 'Completed') {
          nextStatus = 'Awaiting Patient Visit';
        } else if (updates.task_status === 'Requires Assistance') {
          nextStatus = 'Further Action Required';
        }
        const timeline = advanceTimeline(
          r.timeline,
          'Healthcare Worker Follow-up',
          updates.task_status === 'Completed' ? 'completed' : 'in_progress',
          'ASHA/ANM Worker',
          updates.actions_taken.join(', ') || updates.worker_notes
        );
        return { ...r, current_status: nextStatus, timeline, updated_at: now };
      });

      return { ...prev, followUpTasks: updatedTasks, referrals: updatedReferrals };
    });
    notify(`Follow-up task ${taskId} updated.`);
  };

  const saveHospitalConsultation = (
    referralId: string,
    updates: Omit<HospitalConsultation, 'id' | 'referral_id'>
  ) => {
    const now = new Date().toISOString();
    commitDb((prev) => {
      const existing = prev.consultations.find((c) => c.referral_id === referralId);
      const updatedConsultations = existing
        ? prev.consultations.map((c) => (c.referral_id === referralId ? { ...c, ...updates } : c))
        : [{ id: `CON-${7001 + prev.consultations.length}`, referral_id: referralId, ...updates }, ...prev.consultations];

      const updatedReferrals = prev.referrals.map((r) => {
        if (r.id !== referralId) return r;
        let timeline = r.timeline;
        let nextStatus: ReferralStatus = r.current_status;
        if (updates.arrival_status === 'Arrived') {
          timeline = advanceTimeline(timeline, 'Hospital Visit', 'completed', updates.hospital_name, 'Patient arrived at hospital');
          nextStatus = 'Visit Completed';
        }
        if (updates.consultation_status === 'Completed') {
          timeline = advanceTimeline(
            timeline,
            'Consultation Completed',
            'completed',
            updates.specialist_name,
            updates.consultation_outcome
          );
          nextStatus = 'Awaiting Hospital Feedback';
        }
        return { ...r, current_status: nextStatus, timeline, updated_at: now };
      });

      return { ...prev, consultations: updatedConsultations, referrals: updatedReferrals };
    });
    notify(`Hospital consultation saved for ${referralId}.`);
  };

  const submitCounterReferral = (input: {
    referral_id: string;
    specialist_name: string;
    hospital_name: string;
    feedback: string;
    recommendations: string;
    verifyAndSend: boolean;
  }) => {
    const now = new Date().toISOString();
    commitDb((prev) => {
      const existing = prev.counterReferrals.find((cr) => cr.referral_id === input.referral_id);
      const record: CounterReferral = existing
        ? {
            ...existing,
            specialist_name: input.specialist_name,
            hospital_name: input.hospital_name,
            feedback: input.feedback,
            recommendations: input.recommendations,
            verification_status: input.verifyAndSend ? 'Verified' : 'Draft',
            verified_at: input.verifyAndSend ? now : existing.verified_at,
            sent_to_phc_at: input.verifyAndSend ? now : existing.sent_to_phc_at,
          }
        : {
            id: `CR-${8001 + prev.counterReferrals.length}`,
            referral_id: input.referral_id,
            specialist_id: 'USR-HSP-01',
            specialist_name: input.specialist_name,
            hospital_name: input.hospital_name,
            feedback: input.feedback,
            recommendations: input.recommendations,
            verification_status: input.verifyAndSend ? 'Verified' : 'Draft',
            verified_at: input.verifyAndSend ? now : undefined,
            sent_to_phc_at: input.verifyAndSend ? now : undefined,
            phc_acknowledgement: false,
            phc_next_action: '',
            phc_action_verified: false,
          };

      const updatedCRs = existing
        ? prev.counterReferrals.map((cr) => (cr.referral_id === input.referral_id ? record : cr))
        : [record, ...prev.counterReferrals];

      const updatedReferrals = prev.referrals.map((r): Referral => {
        if (r.id !== input.referral_id || !input.verifyAndSend) return r;
        const timeline = advanceTimeline(
          r.timeline,
          'Counter-Referral Received',
          'completed',
          input.specialist_name,
          'Verified counter-referral sent to PHC'
        );
        return { ...r, current_status: 'Counter-Referral Received', timeline, updated_at: now };
      });

      return { ...prev, counterReferrals: updatedCRs, referrals: updatedReferrals };
    });

    notify(
      input.verifyAndSend
        ? `Verified counter-referral sent to PHC for ${input.referral_id}.`
        : `Draft counter-referral saved (not yet sent to PHC).`,
      input.verifyAndSend ? 'success' : 'info'
    );
  };

  const acknowledgeCounterReferral = (
    counterReferralId: string,
    nextAction: string,
    verifyComplete: boolean
  ) => {
    const now = new Date().toISOString();
    commitDb((prev) => {
      const target = prev.counterReferrals.find((c) => c.id === counterReferralId);
      const updatedCRs = prev.counterReferrals.map((c) =>
        c.id === counterReferralId
          ? {
              ...c,
              phc_acknowledgement: true,
              phc_next_action: nextAction,
              phc_action_verified: verifyComplete,
              phc_acknowledged_at: now,
            }
          : c
      );

      const updatedReferrals = prev.referrals.map((r): Referral => {
        if (!target || r.id !== target.referral_id) return r;
        const timeline = advanceTimeline(
          r.timeline,
          'PHC Review and Closure',
          verifyComplete ? 'completed' : 'in_progress',
          'PHC Doctor',
          verifyComplete ? `${nextAction} — Continuity loop closed` : nextAction
        );
        return {
          ...r,
          current_status: verifyComplete ? 'Completed' : 'Further Action Required',
          timeline,
          updated_at: now,
        };
      });

      return { ...prev, counterReferrals: updatedCRs, referrals: updatedReferrals };
    });
    notify(
      verifyComplete
        ? 'Counter-referral verified & referral marked Completed!'
        : 'Counter-referral acknowledged; referral marked Further Action Required.'
    );
  };

  const resetDemo = async () => {
    const fresh = await resetDemoDatabase();
    setDb(fresh);
    setSelectedPatientId('PAT-1001');
    setSelectedReferralId('REF-2026-001');
    notify('Demo data reset to initial synthetic scenario (Ravi Kumar ready).', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        db,
        loading,
        persistenceMode,
        operatingMode,
        setOperatingMode,
        liveCapabilities,
        activeRole,
        setActiveRole,
        route,
        selectedPatientId,
        selectedReferralId,
        navigate,
        toasts,
        notify,
        dismissToast,
        addPatient,
        createReferral,
        updateReferralStatus,
        saveCallOutcome,
        updateWorkerTask,
        saveHospitalConsultation,
        submitCounterReferral,
        acknowledgeCounterReferral,
        resetDemo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
