"use client";

import React, { useEffect, useState } from "react";
import { TopNav } from "@/components/navigation/TopNav";
import {
  createDefaultProgress,
  loadProgress,
  saveProgress,
} from "@/lib/storage/progressStore";
import type { UserProgress } from "@/lib/types/curriculum";

interface AppClientShellProps {
  children: (ctx: {
    progress: UserProgress;
    updateProgress: (next: UserProgress) => void;
  }) => React.ReactNode;
}

export function AppClientShell({ children }: AppClientShellProps) {
  const [progress, setProgress] = useState<UserProgress>(() =>
    createDefaultProgress(),
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProgress(loadProgress());
    setHydrated(true);
  }, []);

  const updateProgress = (next: UserProgress) => {
    setProgress(next);
    saveProgress(next);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav
        progress={progress}
        onToggleQuietMode={() =>
          updateProgress({ ...progress, quietMode: !progress.quietMode })
        }
      />
      <main className="mx-auto max-w-5xl px-4 py-6">
        {hydrated ? (
          children({ progress, updateProgress })
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Loading your German workspace…
          </div>
        )}
      </main>
    </div>
  );
}
