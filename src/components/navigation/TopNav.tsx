"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import type { UserProgress } from "@/lib/types/curriculum";

interface TopNavProps {
  progress: UserProgress;
  onToggleQuietMode: () => void;
}

export function TopNav({ progress, onToggleQuietMode }: TopNavProps) {
  const pathname = usePathname();
  const dueCount = Object.values(progress.srsDeck).filter(
    (c) => new Date(c.dueAt).getTime() <= Date.now() || c.isWeak,
  ).length;

  const links = [
    { href: "/", label: "Path Map" },
    { href: "/lesson/A1.S01.L01", label: "Lesson A1.1.1" },
    { href: "/review", label: `Daily Review (${dueCount})` },
    { href: "/placement", label: "Placement Test" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/images/sana-portrait.jpg"
            alt="Sana"
            className="h-9 w-9 rounded-full border border-teal-700 object-cover"
          />
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900">
              German with Sana
            </p>
            <p className="text-[11px] text-slate-500">
              Zero to B2 · {progress.currentLevel}
            </p>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5">
          {links.map((l) => {
            const active =
              l.href === "/"
                ? pathname === "/"
                : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-teal-700 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={onToggleQuietMode}
            title="Defer mic speaking when commuting or in a quiet room"
            className={`rounded-full border px-2.5 py-1 transition ${
              progress.quietMode
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            {progress.quietMode ? "Quiet Mode: ON" : "Mic Ready"}
          </button>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-900">
            {progress.xp} XP
          </span>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-900">
            {progress.streakDays}d streak
          </span>
        </div>
      </div>
    </header>
  );
}
