-- ThodarCare PostgreSQL Schema & Role-Based RLS Policies for Supabase

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('phc_doctor', 'patient', 'asha_worker', 'hospital_staff')),
  email TEXT UNIQUE NOT NULL,
  organisation TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'English',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE patients (
  id TEXT PRIMARY KEY,
  patient_name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0 AND age <= 120),
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  phone_number TEXT NOT NULL,
  preferred_language TEXT NOT NULL CHECK (preferred_language IN ('Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam')),
  phc_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE referrals (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  referring_phc TEXT NOT NULL,
  destination_hospital TEXT NOT NULL,
  specialty TEXT NOT NULL,
  referral_reason TEXT NOT NULL,
  clinical_notes TEXT DEFAULT '',
  referral_date DATE NOT NULL,
  current_status TEXT NOT NULL CHECK (current_status IN (
    'Created',
    'Awaiting Patient Visit',
    'Follow-up Required',
    'Visit Completed',
    'Awaiting Hospital Feedback',
    'Counter-Referral Received',
    'Further Action Required',
    'Completed',
    'Call Unanswered',
    'Call Interrupted'
  )),
  assigned_worker_id TEXT REFERENCES users(id),
  created_by TEXT REFERENCES users(id),
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE call_sessions (
  id TEXT PRIMARY KEY,
  referral_id TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  call_status TEXT NOT NULL CHECK (call_status IN (
    'Idle',
    'Connecting',
    'Connected',
    'Awaiting Response',
    'Pending Confirmation',
    'Completed',
    'Unanswered',
    'Interrupted',
    'Failed'
  )),
  preferred_language TEXT NOT NULL,
  execution_mode TEXT NOT NULL DEFAULT 'demo' CHECK (execution_mode IN ('live', 'demo')),
  patient_consent BOOLEAN NOT NULL DEFAULT FALSE,
  patient_consent_timestamp TIMESTAMPTZ,
  confidence NUMERIC(4, 3),
  transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
  identified_barrier TEXT,
  patient_confirmation BOOLEAN NOT NULL DEFAULT FALSE,
  call_outcome TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE follow_up_tasks (
  id TEXT PRIMARY KEY,
  referral_id TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  assigned_worker_id TEXT NOT NULL REFERENCES users(id),
  barrier_type TEXT NOT NULL,
  task_description TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  task_status TEXT NOT NULL CHECK (task_status IN ('Pending', 'In Progress', 'Completed', 'Requires Assistance')),
  actions_taken JSONB NOT NULL DEFAULT '[]'::jsonb,
  worker_notes TEXT DEFAULT '',
  assigned_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE hospital_consultations (
  id TEXT PRIMARY KEY,
  referral_id TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  hospital_name TEXT NOT NULL,
  specialist_name TEXT NOT NULL,
  arrival_status TEXT NOT NULL CHECK (arrival_status IN ('Pending', 'Arrived', 'No Show')),
  consultation_status TEXT NOT NULL CHECK (consultation_status IN ('Pending', 'In Progress', 'Completed')),
  consultation_outcome TEXT DEFAULT '',
  recommendations TEXT DEFAULT '',
  follow_up_instructions TEXT DEFAULT '',
  consultation_date DATE
);

CREATE TABLE counter_referrals (
  id TEXT PRIMARY KEY,
  referral_id TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  specialist_id TEXT NOT NULL,
  specialist_name TEXT NOT NULL,
  hospital_name TEXT NOT NULL,
  feedback TEXT NOT NULL,
  recommendations TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('Draft', 'Verified')),
  verified_at TIMESTAMPTZ,
  sent_to_phc_at TIMESTAMPTZ,
  phc_acknowledgement BOOLEAN NOT NULL DEFAULT FALSE,
  phc_next_action TEXT DEFAULT '',
  phc_action_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phc_acknowledged_at TIMESTAMPTZ
);

-- Helper function to read authenticated user's clinical role
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.users WHERE id = auth.uid()::text LIMIT 1;
$$;

-- Enable Row Level Security (RLS) on all 7 tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_up_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospital_consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE counter_referrals ENABLE ROW LEVEL SECURITY;

-- Users: self-read + clinicians/workers directory access
CREATE POLICY "users_read_authenticated" ON users
  FOR SELECT TO authenticated USING (true);

-- Patients: care team read/create/update
CREATE POLICY "patients_care_team_select" ON patients
  FOR SELECT TO authenticated
  USING (public.current_user_role() IN ('phc_doctor', 'asha_worker', 'hospital_staff') OR id = auth.uid()::text);

CREATE POLICY "patients_phc_insert" ON patients
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'phc_doctor');

-- Referrals: PHC doctors manage; workers see assigned; hospital staff see incoming
CREATE POLICY "referrals_role_select" ON referrals
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('phc_doctor', 'hospital_staff')
    OR assigned_worker_id = auth.uid()::text
    OR patient_id = auth.uid()::text
  );

CREATE POLICY "referrals_phc_insert" ON referrals
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'phc_doctor');

CREATE POLICY "referrals_care_team_update" ON referrals
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('phc_doctor', 'asha_worker', 'hospital_staff'));

-- Call sessions: PHC doctors, workers, and participating patients
CREATE POLICY "call_sessions_role_select" ON call_sessions
  FOR SELECT TO authenticated
  USING (public.current_user_role() IN ('phc_doctor', 'asha_worker', 'hospital_staff') OR patient_id = auth.uid()::text);

CREATE POLICY "call_sessions_consent_insert" ON call_sessions
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('phc_doctor', 'patient', 'asha_worker'));

-- Follow-up tasks: PHC doctors & assigned ASHA/ANM workers
CREATE POLICY "follow_up_tasks_role_select" ON follow_up_tasks
  FOR SELECT TO authenticated
  USING (public.current_user_role() = 'phc_doctor' OR assigned_worker_id = auth.uid()::text);

CREATE POLICY "follow_up_tasks_worker_update" ON follow_up_tasks
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('phc_doctor', 'asha_worker'));

-- Hospital consultations: hospital specialists manage; PHC doctors view
CREATE POLICY "consultations_role_select" ON hospital_consultations
  FOR SELECT TO authenticated
  USING (public.current_user_role() IN ('phc_doctor', 'hospital_staff'));

CREATE POLICY "consultations_hospital_write" ON hospital_consultations
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'hospital_staff')
  WITH CHECK (public.current_user_role() = 'hospital_staff');

-- Counter-referrals: hospital staff author/verify; PHC doctors review & close
CREATE POLICY "counter_referrals_role_select" ON counter_referrals
  FOR SELECT TO authenticated
  USING (public.current_user_role() IN ('phc_doctor', 'hospital_staff'));

CREATE POLICY "counter_referrals_role_write" ON counter_referrals
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('phc_doctor', 'hospital_staff'));
