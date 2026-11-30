import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  AppDatabaseState,
  CallSession,
  CounterReferral,
  FollowUpTask,
  HospitalConsultation,
  Patient,
  Referral,
} from '../types';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const STORAGE_KEY = 'thodarcare_demo_db_v1';

export async function loadDatabaseState(): Promise<{ data: AppDatabaseState; mode: 'supabase' | 'demo' }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const [usersRes, patRes, refRes, callRes, taskRes, conRes, crRes] = await Promise.all([
        supabase.from('users').select('*'),
        supabase.from('patients').select('*').order('created_at', { ascending: false }),
        supabase.from('referrals').select('*').order('created_at', { ascending: false }),
        supabase.from('call_sessions').select('*').order('started_at', { ascending: false }),
        supabase.from('follow_up_tasks').select('*').order('assigned_date', { ascending: false }),
        supabase.from('hospital_consultations').select('*'),
        supabase.from('counter_referrals').select('*'),
      ]);

      if (!patRes.error && patRes.data && patRes.data.length > 0) {
        return {
          mode: 'supabase',
          data: {
            users: (usersRes.data as AppDatabaseState['users']) || INITIAL_SEED_DATA.users,
            patients: patRes.data as Patient[],
            referrals: (refRes.data as Referral[]) || [],
            callSessions: (callRes.data as CallSession[]) || [],
            followUpTasks: (taskRes.data as FollowUpTask[]) || [],
            consultations: (conRes.data as HospitalConsultation[]) || [],
            counterReferrals: (crRes.data as CounterReferral[]) || [],
          },
        };
      }
    } catch (err) {
      console.warn('Supabase load fell back to Demo Mode:', err);
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { mode: 'demo', data: JSON.parse(raw) as AppDatabaseState };
    }
  } catch {
    // ignore corrupted local storage
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SEED_DATA));
  return { mode: 'demo', data: structuredClone(INITIAL_SEED_DATA) };
}

export async function persistDatabaseState(state: AppDatabaseState): Promise<void> {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  if (isSupabaseConfigured && supabase) {
    await Promise.all([
      supabase.from('patients').upsert(state.patients),
      supabase.from('referrals').upsert(state.referrals),
      supabase.from('call_sessions').upsert(state.callSessions),
      supabase.from('follow_up_tasks').upsert(state.followUpTasks),
      supabase.from('hospital_consultations').upsert(state.consultations),
      supabase.from('counter_referrals').upsert(state.counterReferrals),
    ]);
  }
}

export async function resetDemoDatabase(): Promise<AppDatabaseState> {
  const fresh = structuredClone(INITIAL_SEED_DATA);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  if (isSupabaseConfigured && supabase) {
    await persistDatabaseState(fresh);
  }
  return fresh;
}
