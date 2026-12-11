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
    <div className="min-h-screen bg-[#faf9f5] text-stone-900">
      <TopNav
        progress={progress}
        onToggleQuietMode={() =>
          updateProgress({ ...progress, quietMode: !progress.quietMode })
        }
      />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {hydrated ? (
          children({ progress, updateProgress })
        ) : (
          <div className="space-y-4">
            <div className="h-44 animate-pulse rounded-3xl bg-stone-200/70" />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="h-36 animate-pulse rounded-3xl bg-stone-200/60" />
              <div className="h-36 animate-pulse rounded-3xl bg-stone-200/60" />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
