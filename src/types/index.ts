export type UserRole = 'phc_doctor' | 'patient' | 'asha_worker' | 'hospital_staff';

export type SupportedLanguage = 'Tamil' | 'English' | 'Hindi' | 'Telugu' | 'Malayalam';

export type ReferralStatus =
  | 'Created'
  | 'Awaiting Patient Visit'
  | 'Follow-up Required'
  | 'Visit Completed'
  | 'Awaiting Hospital Feedback'
  | 'Counter-Referral Received'
  | 'Further Action Required'
  | 'Completed'
  | 'Call Unanswered'
  | 'Call Interrupted';

export type BarrierCategory =
  | 'Transportation Difficulty'
  | 'Financial Constraints'
  | 'Appointment Unavailability'
  | 'Lack of Awareness'
  | 'Health-related Difficulty'
  | 'Other';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  organisation: string;
  preferred_language: SupportedLanguage;
}

export interface Patient {
  id: string;
  patient_name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone_number: string;
  preferred_language: SupportedLanguage;
  phc_id: string;
  created_at: string;
}

export type TimelineStageKey =
  | 'Referral Created'
  | 'Safety Verified'
  | 'Patient Contacted'
  | 'Barrier Identified / Visit Confirmed'
  | 'Healthcare Worker Follow-up'
  | 'Hospital Visit'
  | 'Consultation Completed'
  | 'Counter-Referral Received'
  | 'PHC Review and Closure';

export interface TimelineEvent {
  stage: TimelineStageKey;
  status: 'completed' | 'in_progress' | 'pending' | 'skipped';
  timestamp?: string;
  actor?: string;
  note?: string;
}

export interface Referral {
  id: string;
  patient_id: string;
  referring_phc: string;
  destination_hospital: string;
  specialty: string;
  referral_reason: string;
  clinical_notes: string;
  referral_date: string;
  current_status: ReferralStatus;
  assigned_worker_id?: string;
  created_by: string;
  timeline: TimelineEvent[];
  created_at: string;
  updated_at: string;
}

export type OperatingMode = 'live' | 'demo';

export interface TranscriptEntry {
  id: string;
  speaker: 'AI' | 'Patient' | 'System';
  text: string;
  language: SupportedLanguage;
  timestamp: string;
  manuallyCorrected?: boolean;
  executionMode?: OperatingMode;
  providerLabel?: string;
}

export type CallSessionStatus =
  | 'Idle'
  | 'Connecting'
  | 'Connected'
  | 'Awaiting Response'
  | 'Pending Confirmation'
  | 'Completed'
  | 'Unanswered'
  | 'Interrupted'
  | 'Failed';

export interface CallSession {
  id: string;
  referral_id: string;
  patient_id: string;
  call_status: CallSessionStatus;
  preferred_language: SupportedLanguage;
  execution_mode?: OperatingMode;
  patient_consent?: boolean;
  patient_consent_timestamp?: string;
  confidence?: number;
  transcript: TranscriptEntry[];
  identified_barrier?: BarrierCategory;
  patient_confirmation: boolean;
  call_outcome: string;
  started_at: string;
  completed_at?: string;
}

export type WorkerActionOption =
  | 'Patient contacted'
  | 'Transport assistance coordinated'
  | 'Appointment assistance provided'
  | 'Patient advised to visit hospital'
  | 'Unable to contact patient'
  | 'Further assistance required';

export interface FollowUpTask {
  id: string;
  referral_id: string;
  patient_id: string;
  assigned_worker_id: string;
  barrier_type: BarrierCategory;
  task_description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  task_status: 'Pending' | 'In Progress' | 'Completed' | 'Requires Assistance';
  actions_taken: WorkerActionOption[];
  worker_notes: string;
  assigned_date: string;
  completed_at?: string;
}

export interface HospitalConsultation {
  id: string;
  referral_id: string;
  hospital_name: string;
  specialist_name: string;
  arrival_status: 'Pending' | 'Arrived' | 'No Show';
  consultation_status: 'Pending' | 'In Progress' | 'Completed';
  consultation_outcome: string;
  recommendations: string;
  follow_up_instructions: string;
  consultation_date?: string;
}

export interface CounterReferral {
  id: string;
  referral_id: string;
  specialist_id: string;
  specialist_name: string;
  hospital_name: string;
  feedback: string;
  recommendations: string;
  verification_status: 'Draft' | 'Verified';
  verified_at?: string;
  sent_to_phc_at?: string;
  phc_acknowledgement: boolean;
  phc_next_action: string;
  phc_action_verified: boolean;
  phc_acknowledged_at?: string;
}

export interface AppDatabaseState {
  users: User[];
  patients: Patient[];
  referrals: Referral[];
  callSessions: CallSession[];
  followUpTasks: FollowUpTask[];
  consultations: HospitalConsultation[];
  counterReferrals: CounterReferral[];
}
