"use client";

import Link from "next/link";
import React, { useState } from "react";
import { AppClientShell } from "@/components/AppClientShell";
import { CURRICULUM_ROADMAP } from "@/data/curriculum/roadmap";
import type { CefrLevel } from "@/lib/types/curriculum";

export default function HomePage() {
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>("A1");

  return (
    <AppClientShell>
      {({ progress }) => {
        const levelData =
          CURRICULUM_ROADMAP.find((l) => l.level === selectedLevel) ??
          CURRICULUM_ROADMAP[0];
        const completedCount = Object.keys(progress.completedLessons).length;
        const dueCount = Object.values(progress.srsDeck).filter(
          (c) => new Date(c.dueAt).getTime() <= Date.now() || c.isWeak,
        ).length;

        return (
          <div className="space-y-6">
            {/* Hero */}
            <section className="grid items-center gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-[1fr_220px]">
              <div className="space-y-3">
                <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                  CEFR A1 → A2 → B1 → B2 · 32 Stages · 176 Lessons
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Hallo, {progress.learnerName}! Ready to speak German from
                  Lesson 1?
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-slate-600">
                  Sana teaches, listens, separates meaning from sound, and
                  guides you through mastery gates with FSRS spaced repetition.
                  Runs 100% first-party on Vercel with zero external API keys.
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    href="/lesson/A1.S01.L01"
                    className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-teal-800"
                  >
                    {completedCount > 0
                      ? "Replay Lesson A1.1.1"
                      : "Start Lesson 1: Hallo! Ich bin Sana"}
                  </Link>
                  <Link
                    href="/review"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                  >
                    Daily Review ({dueCount} due)
                  </Link>
                  <Link
                    href="/placement"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
                  >
                    Placement Test
                  </Link>
                </div>
              </div>

              <div className="mx-auto overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs">
                <img
                  src="/images/sana-portrait.jpg"
                  alt="Sana, your German teacher"
                  className="h-48 w-52 object-cover"
                />
              </div>
            </section>

            {/* Level tabs */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  Course Path Map
                </h2>
                <div className="flex gap-1.5">
                  {CURRICULUM_ROADMAP.map((lvl) => (
                    <button
                      key={lvl.level}
                      type="button"
                      onClick={() => setSelectedLevel(lvl.level)}
                      className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                        selectedLevel === lvl.level
                          ? "bg-slate-900 text-white"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {lvl.level} · {lvl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Level overview card */}
              <div className="grid gap-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 text-xs sm:grid-cols-4">
                <div>
                  <span className="font-semibold text-teal-800">Can-do:</span>
                  <p className="mt-0.5 font-medium text-slate-800">
                    {levelData.canDoSummary}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-teal-800">
                    Guided Hours:
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {levelData.estimatedHours} hrs ({levelData.lessonsCount}{" "}
                    lessons)
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-teal-800">
                    Sana&apos;s Mix:
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {levelData.sanaLanguageMix}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-teal-800">
                    Speaking Gate:
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900">
                    Pronunciation ≥ {levelData.pronunciationThreshold} ·{" "}
                    {levelData.vocabTarget}
                  </p>
                </div>
              </div>

              {/* Stage cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                {levelData.stages.map((stage) => {
                  const isFirstStage = stage.id === "A1.S01";
                  const a1L1Done = progress.completedLessons["A1.S01.L01"];

                  return (
                    <div
                      key={stage.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                            {stage.level} Stage {stage.stageNumber}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {stage.lessonCount} lessons
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">
                          {stage.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-slate-600">
                          {stage.keyLanguage}
                        </p>
                        <p className="text-xs font-semibold text-teal-800">
                          Speaking mission: {stage.speakingMission}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        {isFirstStage ? (
                          <>
                            <span className="text-xs font-semibold text-emerald-700">
                              {a1L1Done
                                ? `L1 Passed (${a1L1Done.scorePct}% · ${"★".repeat(a1L1Done.stars)})`
                                : "Lesson 1 ready"}
                            </span>
                            <Link
                              href="/lesson/A1.S01.L01"
                              className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                            >
                              Open Lesson 1 →
                            </Link>
                          </>
                        ) : (
                          <>
                            <span className="text-xs text-slate-400">
                              Locked until prior stage exam passed
                            </span>
                            <Link
                              href={`/lesson/${stage.id}.L01`}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Preview Syllabus
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        );
      }}
    </AppClientShell>
  );
}
