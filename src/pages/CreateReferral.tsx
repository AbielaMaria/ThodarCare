import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Mic, Square, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { startSpeechRecognition } from '../services/voiceService';
import { SupportedLanguage } from '../types';

export const CreateReferral: React.FC = () => {
  const { db, selectedPatientId, addPatient, createReferral, navigate, notify, operatingMode } = useApp();

  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [patientId, setPatientId] = useState(selectedPatientId || db.patients[0]?.id || '');

  const [newPatient, setNewPatient] = useState({
    patient_name: '',
    age: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    phone_number: '',
    preferred_language: 'Tamil' as SupportedLanguage,
  });

  const [referringPhc, setReferringPhc] = useState('Primary Health Centre');
  const [destinationHospital, setDestinationHospital] = useState('District Hospital');
  const [specialty, setSpecialty] = useState('Cardiology');
  const [referralReason, setReferralReason] = useState('');
  const [referralDate, setReferralDate] = useState(new Date().toISOString().slice(0, 10));
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [assignedWorkerId, setAssignedWorkerId] = useState('USR-WRK-01');

  const [isDictating, setIsDictating] = useState<'reason' | 'notes' | null>(null);
  const stopDictationRef = useRef<(() => void) | null>(null);
  const [dictationUsed, setDictationUsed] = useState(false);
  const [doctorReviewed, setDoctorReviewed] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState('');

  const workers = db.users.filter((u) => u.role === 'asha_worker');
  const selectedPatient = db.patients.find((p) => p.id === patientId);

  const handleDictate = (field: 'reason' | 'notes') => {
    if (isDictating) {
      stopDictationRef.current?.();
      stopDictationRef.current = null;
      return;
    }
    setIsDictating(field);
    stopDictationRef.current = startSpeechRecognition(
      'English',
      {
        onResult: (text, provider) => {
          if (field === 'reason') setReferralReason((prev) => (prev ? `${prev} ${text}` : text));
          else setClinicalNotes((prev) => (prev ? `${prev} ${text}` : text));
          setDictationUsed(true);
          setDoctorReviewed(false);
          const label = operatingMode === 'live' ? `Live (${provider || 'AI'})` : `Demo (${provider || 'Browser Speech'})`;
          notify(`[${label}] Voice dictation captured. Please review and verify clinical details before saving.`, 'info');
        },
        onError: (_code, msg) => notify(msg, 'warning'),
        onEnd: () => {
          setIsDictating(null);
          stopDictationRef.current = null;
        },
      },
      operatingMode
    );
  };

  const insertDemoDictationSample = (field: 'reason' | 'notes') => {
    const sampleText =
      field === 'reason'
        ? 'Persistent exertional chest discomfort and elevated BP requiring specialist cardiology evaluation'
        : 'BP 154/94 mmHg, resting ECG borderline ST depression, advised specialist review within 5 days.';
    if (field === 'reason') setReferralReason(sampleText);
    else setClinicalNotes(sampleText);
    setDictationUsed(true);
    setDoctorReviewed(false);
    notify('[Demo · Simulated Dictation] Sample clinical text inserted. Review and confirm before saving.', 'info');
  };

  const validateAndPreview = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'new') {
      if (!newPatient.patient_name.trim() || !newPatient.age || !newPatient.phone_number.trim()) {
        setError('Please enter patient name, age, and phone number.');
        return;
      }
    } else if (!patientId) {
      setError('Please select a patient.');
      return;
    }

    if (!referralReason.trim() || !destinationHospital.trim() || !specialty.trim()) {
      setError('Destination hospital, specialty, and referral reason are required.');
      return;
    }

    setShowPreview(true);
  };

  const handleConfirmReferral = () => {
    if (dictationUsed && !doctorReviewed) {
      setError('Safety check: Doctor review & confirmation checkbox is required for voice-dictated clinical details.');
      return;
    }

    let finalPatientId = patientId;
    if (mode === 'new') {
      const createdPat = addPatient({
        patient_name: newPatient.patient_name.trim(),
        age: Number(newPatient.age),
        gender: newPatient.gender,
        phone_number: newPatient.phone_number.trim(),
        preferred_language: newPatient.preferred_language,
        phc_id: referringPhc,
      });
      finalPatientId = createdPat.id;
    }

    const createdRef = createReferral({
      patient_id: finalPatientId,
      referring_phc: referringPhc,
      destination_hospital: destinationHospital,
      specialty,
      referral_reason: referralReason.trim(),
      clinical_notes: clinicalNotes.trim(),
      referral_date: referralDate,
      assigned_worker_id: assignedWorkerId,
      created_by: 'USR-DOC-01',
    });

    navigate('referral-tracking', { referralId: createdRef.id, patientId: finalPatientId });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create Specialist Referral</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Select an existing patient or register a new synthetic patient, then preview and verify clinical details.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!showPreview ? (
        <form onSubmit={validateAndPreview} className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg mb-4">
              <button
                type="button"
                onClick={() => setMode('existing')}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  mode === 'existing' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Existing Patient
              </button>
              <button
                type="button"
                onClick={() => setMode('new')}
                className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  mode === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register New Patient
              </button>
            </div>

            {mode === 'existing' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Patient *</label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {db.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.patient_name} ({p.age}y, {p.preferred_language})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name *</label>
                  <input
                    type="text"
                    value={newPatient.patient_name}
                    onChange={(e) => setNewPatient({ ...newPatient, patient_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Age *</label>
                    <input
                      type="number"
                      value={newPatient.age}
                      onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                    <select
                      value={newPatient.gender}
                      onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value as 'Male' | 'Female' | 'Other' })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    value={newPatient.phone_number}
                    onChange={(e) => setNewPatient({ ...newPatient, phone_number: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    placeholder="+91 98400 12345"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Language</label>
                  <select
                    value={newPatient.preferred_language}
                    onChange={(e) => setNewPatient({ ...newPatient, preferred_language: e.target.value as SupportedLanguage })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="Tamil">Tamil</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Telugu">Telugu</option>
                    <option value="Malayalam">Malayalam</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Referring PHC *</label>
              <input
                type="text"
                value={referringPhc}
                onChange={(e) => setReferringPhc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Hospital *</label>
              <select
                value={destinationHospital}
                onChange={(e) => setDestinationHospital(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="District Hospital">District Hospital</option>
                <option value="Regional Medical College Hospital">Regional Medical College Hospital</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Specialty / Department *</label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="Cardiology">Cardiology</option>
                <option value="Ophthalmology">Ophthalmology</option>
                <option value="Orthopaedics">Orthopaedics</option>
                <option value="Obstetrics & Gynaecology">Obstetrics &amp; Gynaecology</option>
                <option value="Pulmonology">Pulmonology</option>
                <option value="Endocrinology">Endocrinology</option>
                <option value="Nephrology">Nephrology</option>
                <option value="ENT">ENT</option>
                <option value="General Medicine">General Medicine</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Referral Date *</label>
              <input
                type="date"
                value={referralDate}
                onChange={(e) => setReferralDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Referral Reason *</label>
              <div className="flex items-center gap-3">
                {operatingMode === 'demo' && (
                  <button
                    type="button"
                    onClick={() => insertDemoDictationSample('reason')}
                    className="text-xs font-medium text-amber-800 hover:underline"
                  >
                    Insert Simulated Sample
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDictate('reason')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                >
                  {isDictating === 'reason' ? <Square className="w-3.5 h-3.5 text-rose-600" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>
                    {isDictating === 'reason'
                      ? 'Stop & Transcribe'
                      : operatingMode === 'live'
                      ? 'Voice Dictate (Live AI)'
                      : 'Voice Dictate (Demo)'}
                  </span>
                </button>
              </div>
            </div>
            <input
              type="text"
              value={referralReason}
              onChange={(e) => setReferralReason(e.target.value)}
              placeholder="e.g. Cardiology consultation for persistent exertional chest discomfort"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Additional Clinical Notes</label>
              <div className="flex items-center gap-3">
                {operatingMode === 'demo' && (
                  <button
                    type="button"
                    onClick={() => insertDemoDictationSample('notes')}
                    className="text-xs font-medium text-amber-800 hover:underline"
                  >
                    Insert Simulated Sample
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDictate('notes')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                >
                  {isDictating === 'notes' ? <Square className="w-3.5 h-3.5 text-rose-600" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>
                    {isDictating === 'notes'
                      ? 'Stop & Transcribe'
                      : operatingMode === 'live'
                      ? 'Voice Dictate Notes (Live AI)'
                      : 'Voice Dictate Notes (Demo)'}
                  </span>
                </button>
              </div>
            </div>
            <textarea
              rows={3}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Vitals, preliminary screening findings, medications..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assign ASHA / ANM Worker for Continuity</label>
            <select
              value={assignedWorkerId}
              onChange={(e) => setAssignedWorkerId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.organisation})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold"
            >
              Preview Referral Summary
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-lg font-bold text-slate-900">Referral Summary Preview</h2>
            <span className="text-xs font-semibold text-indigo-700">Doctor Verification Required</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Patient</p>
              <p className="font-semibold text-slate-900">
                {mode === 'new'
                  ? `${newPatient.patient_name} (${newPatient.age}y, ${newPatient.preferred_language})`
                  : `${selectedPatient?.patient_name} (${selectedPatient?.id})`}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Route</p>
              <p className="font-semibold text-slate-900">{referringPhc} → {destinationHospital}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Specialty · Date</p>
              <p className="font-semibold text-slate-900">{specialty} · <span className="font-mono">{referralDate}</span></p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Referral Reason</p>
              <p className="font-semibold text-slate-900">{referralReason}</p>
            </div>
          </div>

          {clinicalNotes && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm">
              <p className="text-xs font-semibold text-slate-900 mb-1">Clinical Notes</p>
              <p className="text-slate-700">{clinicalNotes}</p>
            </div>
          )}

          {dictationUsed && (
            <label className="flex items-start gap-2.5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={doctorReviewed}
                onChange={(e) => setDoctorReviewed(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong className="inline-flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> Clinical Safety Confirmation:
                </strong>{' '}
                I have reviewed all voice-dictated text and confirm these clinical details are accurate prior to saving.
              </span>
            </label>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Edit Referral
            </button>
            <button
              type="button"
              onClick={handleConfirmReferral}
              className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm &amp; Save Referral</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
