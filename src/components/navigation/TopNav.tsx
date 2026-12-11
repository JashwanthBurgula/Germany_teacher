"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import type { UserProgress } from "@/lib/types/curriculum";

interface TopNavProps {
  progress: UserProgress;
  onToggleQuietMode: () => void;
}

const LEVEL_NAMES: Record<string, string> = {
  A1: "Beginner",
  A2: "Elementary",
  B1: "Intermediate",
  B2: "Upper-Int.",
};

export function TopNav({ progress, onToggleQuietMode }: TopNavProps) {
  const pathname = usePathname();
  const dueCount = Object.values(progress.srsDeck).filter(
    (c) => new Date(c.dueAt).getTime() <= Date.now() || c.isWeak,
  ).length;

  const links = [
    { href: "/", label: "Learning Path", icon: "🗺️" },
    { href: "/lesson/A1.S01.L01", label: "Lesson 1", icon: "🎧" },
    {
      href: "/review",
      label: dueCount > 0 ? `Practice (${dueCount})` : "Practice",
      icon: "🔁",
    },
    { href: "/placement", label: "Level Check", icon: "🧭" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <div className="relative">
            <img
              src="/images/sana-portrait.jpg"
              alt="Sana"
              className="h-10 w-10 rounded-full border-2 border-[#0d5c63] object-cover shadow-xs transition group-hover:scale-105"
            />
            <span
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
              title="Sana is online"
            />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-stone-900">
              German with Sana
            </p>
            <p className="text-[11px] font-medium text-stone-500">
              {LEVEL_NAMES[progress.currentLevel] ?? progress.currentLevel} (
              {progress.currentLevel})
            </p>
          </div>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center gap-1 rounded-2xl bg-stone-100/90 p-1"
        >
          {links.map((l) => {
            const active =
              l.href === "/"
                ? pathname === "/"
                : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#0d5c63] text-white shadow-xs"
                    : "text-stone-600 hover:bg-white hover:text-stone-900"
                }`}
              >
                <span aria-hidden="true">{l.icon}</span>
                <span>{l.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={onToggleQuietMode}
            title="Turn this on if you are in a quiet place and can't speak out loud right now"
            className={`rounded-full border px-3 py-1.5 transition ${
              progress.quietMode
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
            }`}
          >
            {progress.quietMode ? "🤫 Quiet Mode" : "🎙️ Mic Ready"}
          </button>
          <span
            title="Experience points earned"
            className="rounded-full bg-amber-100 px-3 py-1.5 text-amber-900"
          >
            ⭐ {progress.xp}
          </span>
          <span
            title="Daily study streak"
            className="hidden rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-900 sm:inline-block"
          >
            🔥 {progress.streakDays}d
          </span>
        </div>
      </div>
    </header>
  );
}
