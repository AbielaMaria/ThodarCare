import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { MainDashboard } from './pages/MainDashboard';
import { PatientManagement } from './pages/PatientManagement';
import { PatientDetail } from './pages/PatientDetail';
import { CreateReferral } from './pages/CreateReferral';
import { ReferralTracking } from './pages/ReferralTracking';
import { VoiceFollowUpCentre } from './pages/VoiceFollowUpCentre';
import { WorkerDashboard } from './pages/WorkerDashboard';
import { HospitalDashboard } from './pages/HospitalDashboard';
import { CounterReferralManagement } from './pages/CounterReferralManagement';
import { ReportsAnalytics } from './pages/ReportsAnalytics';

const RouterView: React.FC = () => {
  const { route, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <div className="h-6 bg-slate-200 rounded w-1/2 mx-auto" />
          <div className="h-4 bg-slate-200 rounded w-3/4 mx-auto" />
        </div>
      </div>
    );
  }

  switch (route) {
    case 'landing':
      return <LandingPage />;
    case 'dashboard':
      return <MainDashboard />;
    case 'patients':
      return <PatientManagement />;
    case 'patient-detail':
      return <PatientDetail />;
    case 'create-referral':
      return <CreateReferral />;
    case 'referral-tracking':
      return <ReferralTracking />;
    case 'voice-centre':
      return <VoiceFollowUpCentre />;
    case 'worker-dashboard':
      return <WorkerDashboard />;
    case 'hospital-dashboard':
      return <HospitalDashboard />;
    case 'counter-referrals':
      return <CounterReferralManagement />;
    case 'analytics':
      return <ReportsAnalytics />;
    default:
      return <LandingPage />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <RouterView />
      </Layout>
    </AppProvider>
  );
}
