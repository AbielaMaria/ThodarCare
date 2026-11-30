import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  HeartPulse,
  PhoneCall,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LandingPage: React.FC = () => {
  const { navigate, setActiveRole } = useApp();
  const [imgError, setImgError] = useState(false);

  const launchWorkspace = () => {
    setActiveRole('phc_doctor');
    navigate('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <span className="w-8 h-8 rounded-lg bg-indigo-700 text-white flex items-center justify-center shrink-0">
              <HeartPulse className="w-4 h-4" />
            </span>
            <span>ThodarCare</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#workflow" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#capabilities" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#roles" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Care Roles
            </a>
            <button
              type="button"
              onClick={() => {
                setActiveRole('phc_doctor');
                navigate('voice-centre', { referralId: 'REF-2026-001' });
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Voice Demo
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={launchWorkspace}
              className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Launch Workspace
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split */}
      <section id="top" className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wide text-indigo-700 mb-3">
              Voice-First Healthcare Referral Continuity · Primary Health Centres to Specialty Care
            </p>
            <h1
              className="font-bold tracking-tight text-slate-900 leading-[1.12] text-balance"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.25rem)' }}
            >
              Closing the referral loop between PHCs and specialty hospitals
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Patients referred from Primary Health Centres often miss specialist appointments due to
              transportation barriers, financial constraints, or slot unavailability—while PHCs rarely
              receive post-consultation feedback. ThodarCare connects referral tracking, multilingual
              AI voice check-ins, ASHA/ANM outreach, and verified hospital counter-referrals.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={launchWorkspace}
                className="px-6 py-3 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Open Clinical Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveRole('phc_doctor');
                  navigate('voice-centre', { referralId: 'REF-2026-001' });
                }}
                className="px-5 py-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <PhoneCall className="w-4 h-4 text-indigo-700" />
                <span>Try Ravi Kumar Voice Call</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative">
              {!imgError ? (
                <img
                  src="/src/assets/images/thodarcare_clinic_hero_1795454027934.jpg"
                  alt="Primary Health Centre physician consulting with a patient and an ASHA community health worker reviewing a digital referral record"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[320px] bg-gradient-to-br from-indigo-50 to-slate-100 flex flex-col items-center justify-center p-8 text-center">
                  <HeartPulse className="w-12 h-12 text-indigo-700 mb-3" />
                  <p className="font-semibold text-slate-900">Primary Health Centre Continuity Care</p>
                  <p className="text-xs text-slate-600 mt-1">Coordinated doctor, patient, ASHA worker, and specialist workflow</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Closed-Loop Continuity Workflow */}
      <section id="workflow" className="border-t border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Five-stage closed-loop continuity workflow
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Every referral progresses through verified handoffs from initial PHC screening through specialist counter-referral.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                num: '01',
                title: 'PHC Referral',
                desc: 'Doctor logs specialist referral with clinical notes and verification.',
                icon: <Stethoscope className="w-5 h-5 text-indigo-700" />,
              },
              {
                num: '02',
                title: 'Voice Check-in',
                desc: 'Tamil & English voice call verifies visit status or identifies barriers.',
                icon: <PhoneCall className="w-5 h-5 text-indigo-700" />,
              },
              {
                num: '03',
                title: 'Worker Outreach',
                desc: 'ASHA/ANM receives barrier task to coordinate transport or slots.',
                icon: <UserCheck className="w-5 h-5 text-indigo-700" />,
              },
              {
                num: '04',
                title: 'Hospital Care',
                desc: 'Specialist marks arrival, consultation outcome, and recommendations.',
                icon: <Building2 className="w-5 h-5 text-indigo-700" />,
              },
              {
                num: '05',
                title: 'PHC Closure',
                desc: 'PHC doctor acknowledges counter-referral and confirms follow-up.',
                icon: <ClipboardCheck className="w-5 h-5 text-indigo-700" />,
              },
            ].map((item) => (
              <div key={item.num} className="p-5 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-semibold text-indigo-700">{item.num}</span>
                  {item.icon}
                </div>
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Core clinical and coordination capabilities
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Designed for public health clinics with clear verification gates and offline-resilient workflows.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              index: '01. Smart Referral Management',
              desc: 'Register patients, capture voice-dictated clinical notes with mandatory doctor safety review, and monitor all 9 stages of referral progress.',
            },
            {
              index: '02. Multilingual Voice Follow-up (Live AI & Demo)',
              desc: 'Supports Live AI Mode (Sarvam & Gemini APIs) and full-featured Demo Mode (browser speech, predefined replies, simulated AI) across Tamil, English, Hindi, Telugu, and Malayalam.',
            },
            {
              index: '03. ASHA & ANM Task Routing',
              desc: 'Confirmed barriers automatically generate prioritized follow-up tasks for assigned community health workers with transcript excerpts and field action logs.',
            },
            {
              index: '04. Verified Counter-Referrals',
              desc: 'Hospital specialists record arrivals, clinical outcomes, and care recommendations, returning verified counter-referrals to the originating PHC for closure.',
            },
          ].map((cap) => (
            <div key={cap.index} className="bg-white rounded-xl p-6 border border-slate-200">
              <h3 className="text-base font-bold text-slate-900">{cap.index}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{cap.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Four Care Roles */}
      <section id="roles" className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Switch between four care roles in the live demo</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                role: 'phc_doctor' as const,
                route: 'dashboard' as const,
                title: 'PHC Doctor',
                desc: 'Create referrals, review call transcripts, track outreach, and close counter-referrals.',
                icon: <Stethoscope className="w-5 h-5 text-indigo-700" />,
              },
              {
                role: 'patient' as const,
                route: 'voice-centre' as const,
                title: 'Patient (Voice Sim)',
                desc: 'Experience the Tamil/English voice follow-up call and confirm visit barriers.',
                icon: <Users className="w-5 h-5 text-indigo-700" />,
              },
              {
                role: 'asha_worker' as const,
                route: 'worker-dashboard' as const,
                title: 'ASHA / ANM Worker',
                desc: 'Receive barrier tasks, coordinate transport or scheduling, and log resolution.',
                icon: <UserCheck className="w-5 h-5 text-indigo-700" />,
              },
              {
                role: 'hospital_staff' as const,
                route: 'hospital-dashboard' as const,
                title: 'Hospital Specialist',
                desc: 'Mark arrival, record consultation outcomes, and transmit verified counter-referrals.',
                icon: <Building2 className="w-5 h-5 text-indigo-700" />,
              },
            ].map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => {
                  setActiveRole(item.role);
                  navigate(item.route, item.role === 'patient' ? { referralId: 'REF-2026-001' } : undefined);
                }}
                className="text-left bg-[#F8FAFC] hover:bg-indigo-50/50 rounded-xl p-5 border border-slate-200 hover:border-indigo-300 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  {item.icon}
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
                <h3 className="font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-medium text-slate-700">ThodarCare — Every Referral. Every Patient. Continuous Care.</p>
          <p>Synthetic Demonstration Dataset · Live AI Mode (Sarvam / Gemini) &amp; Offline Demo Mode</p>
        </div>
      </footer>
    </div>
  );
};
