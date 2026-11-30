import React from 'react';
import { CheckCircle2, Clock, Circle, MinusCircle } from 'lucide-react';
import { TimelineEvent } from '../types';

export const WorkflowTimeline: React.FC<{ events: TimelineEvent[] }> = ({ events }) => {
  return (
    <div className="space-y-4">
      {events.map((ev, index) => {
        const isLast = index === events.length - 1;
        return (
          <div key={ev.stage} className="relative flex gap-3.5">
            {!isLast && (
              <div
                className={`absolute left-[11px] top-7 bottom-[-14px] w-0.5 ${
                  ev.status === 'completed' ? 'bg-indigo-300' : 'bg-slate-200'
                }`}
              />
            )}
            <div className="relative z-10 mt-0.5 shrink-0 bg-white rounded-full">
              {ev.status === 'completed' && <CheckCircle2 className="w-6 h-6 text-indigo-700" />}
              {ev.status === 'in_progress' && <Clock className="w-6 h-6 text-amber-600" />}
              {ev.status === 'skipped' && <MinusCircle className="w-6 h-6 text-slate-400" />}
              {ev.status === 'pending' && <Circle className="w-6 h-6 text-slate-200" />}
            </div>
            <div className="flex-1 pb-2 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p
                  className={`text-sm font-semibold ${
                    ev.status === 'pending' ? 'text-slate-400' : 'text-slate-900'
                  }`}
                >
                  {ev.stage}
                </p>
                {ev.timestamp && (
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    {new Date(ev.timestamp).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                )}
              </div>
              {(ev.note || ev.actor) && (
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {ev.actor && <span className="font-semibold text-indigo-800">{ev.actor}</span>}
                  {ev.actor && ev.note && <span aria-hidden="true"> · </span>}
                  {ev.note}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
