import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  PhoneMissed,
  PhoneOff,
  Send,
  UserCheck,
} from 'lucide-react';
import { ReferralStatus } from '../types';

const STATUS_CONFIG: Record<ReferralStatus, { cls: string; icon: React.ReactNode }> = {
  Created: {
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: <FileCheck2 className="w-3 h-3 shrink-0" />,
  },
  'Awaiting Patient Visit': {
    cls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    icon: <Clock className="w-3 h-3 shrink-0" />,
  },
  'Follow-up Required': {
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
  },
  'Visit Completed': {
    cls: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: <UserCheck className="w-3 h-3 shrink-0" />,
  },
  'Awaiting Hospital Feedback': {
    cls: 'bg-violet-50 text-violet-800 border-violet-200',
    icon: <Send className="w-3 h-3 shrink-0" />,
  },
  'Counter-Referral Received': {
    cls: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    icon: <FileCheck2 className="w-3 h-3 shrink-0" />,
  },
  'Further Action Required': {
    cls: 'bg-amber-50 text-amber-900 border-amber-300',
    icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
  },
  Completed: {
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: <CheckCircle2 className="w-3 h-3 shrink-0" />,
  },
  'Call Unanswered': {
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
    icon: <PhoneMissed className="w-3 h-3 shrink-0" />,
  },
  'Call Interrupted': {
    cls: 'bg-amber-50 text-amber-900 border-amber-200',
    icon: <PhoneOff className="w-3 h-3 shrink-0" />,
  },
};

export const StatusBadge: React.FC<{ status: ReferralStatus }> = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.Created;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 ${cfg.cls}`}
    >
      {cfg.icon}
      <span>{status}</span>
    </span>
  );
};
