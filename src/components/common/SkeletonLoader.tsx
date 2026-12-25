import React from 'react';

export const SkeletonCards: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-2.5 flex-1">
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-7 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="mt-4 h-3 w-32 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      ))}
    </div>
  );
};

export const SkeletonTable: React.FC<{ rows?: number }> = ({ rows = 6 }) => {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 animate-pulse">
      <div className="h-9 w-full rounded-xl bg-slate-100 dark:bg-slate-800" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-12 w-full rounded-xl bg-slate-100/70 dark:bg-slate-800/50" />
      ))}
    </div>
  );
};
