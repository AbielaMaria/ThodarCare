import React, { useState } from 'react';
import { Eye, Plus, Search, UserPlus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { SupportedLanguage } from '../types';

export const PatientManagement: React.FC = () => {
  const { db, addPatient, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  const [form, setForm] = useState({
    patient_name: '',
    age: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    phone_number: '',
    preferred_language: 'Tamil' as SupportedLanguage,
    phc_id: 'Primary Health Centre',
  });
  const [error, setError] = useState('');

  const getLatestReferral = (patientId: string) => db.referrals.find((r) => r.patient_id === patientId);

  const filtered = db.patients.filter((p) => {
    const latestRef = getLatestReferral(p.id);
    const matchesSearch =
      p.patient_name.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || (latestRef && latestRef.current_status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const handleCreatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patient_name.trim() || !form.age || !form.phone_number.trim()) {
      setError('Please complete all required patient fields.');
      return;
    }
    const created = addPatient({
      patient_name: form.patient_name.trim(),
      age: Number(form.age),
      gender: form.gender,
      phone_number: form.phone_number.trim(),
      preferred_language: form.preferred_language,
      phc_id: form.phc_id,
    });
    setShowAddModal(false);
    setForm({
      patient_name: '',
      age: '',
      gender: 'Male',
      phone_number: '',
      preferred_language: 'Tamil',
      phc_id: 'Primary Health Centre',
    });
    setError('');
    navigate('patient-detail', { patientId: created.id });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patient Directory</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Registered PHC patients, preferred voice languages, and active referral statuses.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Patient</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by patient name or ID (e.g., Ravi Kumar or PAT-1001)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
        >
          <option value="ALL">All Referral Statuses</option>
          <option value="Created">Created</option>
          <option value="Awaiting Patient Visit">Awaiting Patient Visit</option>
          <option value="Follow-up Required">Follow-up Required</option>
          <option value="Visit Completed">Visit Completed</option>
          <option value="Awaiting Hospital Feedback">Awaiting Hospital Feedback</option>
          <option value="Counter-Referral Received">Counter-Referral Received</option>
          <option value="Further Action Required">Further Action Required</option>
          <option value="Completed">Completed</option>
          <option value="Call Unanswered">Call Unanswered</option>
          <option value="Call Interrupted">Call Interrupted</option>
        </select>
      </div>

      {/* Directory Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Patient ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Age / Gender</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Language</th>
                <th className="px-4 py-3">Registered PHC</th>
                <th className="px-4 py-3">Current Referral Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No matching synthetic patients found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const latestRef = getLatestReferral(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {p.id}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{p.patient_name}</td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {p.age} · {p.gender}
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-mono text-xs whitespace-nowrap">{p.phone_number}</td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">{p.preferred_language}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{p.phc_id}</td>
                      <td className="px-4 py-3">
                        {latestRef ? (
                          <StatusBadge status={latestRef.current_status} />
                        ) : (
                          <span className="text-xs text-slate-400">No active referral</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate('patient-detail', { patientId: p.id })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5 text-indigo-700" />
                          <span>View Patient</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Patient Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Register Synthetic Patient</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && <p className="mb-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">{error}</p>}
            <form onSubmit={handleCreatePatient} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name *</label>
                <input
                  type="text"
                  value={form.patient_name}
                  onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  placeholder="e.g. Aravindhan S"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Age *</label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' | 'Other' })}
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
                  value={form.phone_number}
                  onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  placeholder="+91 98400 00000"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Language</label>
                  <select
                    value={form.preferred_language}
                    onChange={(e) => setForm({ ...form, preferred_language: e.target.value as SupportedLanguage })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="Tamil">Tamil</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Telugu">Telugu</option>
                    <option value="Malayalam">Malayalam</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Registered PHC</label>
                  <input
                    type="text"
                    value={form.phc_id}
                    onChange={(e) => setForm({ ...form, phc_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full mt-2 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Register Patient
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
