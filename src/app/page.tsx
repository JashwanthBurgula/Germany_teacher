"use client";

import Link from "next/link";
import React, { useState } from "react";
import { AppClientShell } from "@/components/AppClientShell";
import { CURRICULUM_ROADMAP } from "@/data/curriculum/roadmap";
import type { CefrLevel } from "@/lib/types/curriculum";

const LEVEL_SHORT_LABEL: Record<CefrLevel, string> = {
  A1: "1. Total Beginner (A1)",
  A2: "2. Everyday Basics (A2)",
  B1: "3. Independent (B1)",
  B2: "4. Confident & Fluent (B2)",
};

export default function HomePage() {
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>("A1");

  return (
    <AppClientShell>
      {({ progress }) => {
        const levelData =
          CURRICULUM_ROADMAP.find((l) => l.level === selectedLevel) ??
          CURRICULUM_ROADMAP[0];
        const a1L1Done = progress.completedLessons["A1.S01.L01"];
        const dueCount = Object.values(progress.srsDeck).filter(
          (c) => new Date(c.dueAt).getTime() <= Date.now() || c.isWeak,
        ).length;

        return (
          <div className="space-y-8">
            {/* Hero: Unmistakable First Step */}
            <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
              <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_240px]">
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-bold text-[#0d5c63]">
                    <span>👋</span>
                    <span>Welcome, {progress.learnerName}! Start from zero</span>
                  </div>

                  <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
                    Learn to speak German — one tiny step at a time.
                  </h1>

                  <div className="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 text-sm leading-relaxed text-stone-700">
                    <span className="font-extrabold text-[#0d5c63]">
                      Sana says:
                    </span>{" "}
                    &ldquo;Hallo! Don&apos;t worry if you don&apos;t know a
                    single German word yet. In Lesson 1, I&apos;ll teach you
                    how to say hello and introduce yourself in just a few
                    minutes.&rdquo;
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/lesson/A1.S01.L01"
                      className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-6 py-3.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#09454a] active:translate-y-0.5"
                    >
                      {a1L1Done
                        ? "Replay Lesson 1: Hallo! Ich bin Sana →"
                        : "Start Here: Lesson 1 (Say Hello) →"}
                    </Link>

                    <Link
                      href="/placement"
                      className="rounded-2xl border border-stone-300 bg-white px-4 py-3.5 text-sm font-bold text-stone-700 hover:bg-stone-50"
                    >
                      Already know some German? Check level
                    </Link>
                  </div>
                </div>

                <div className="mx-auto flex flex-col items-center gap-2">
                  <div className="overflow-hidden rounded-3xl border-4 border-teal-50 bg-stone-100 shadow-sm">
                    <img
                      src="/images/sana-portrait.jpg"
                      alt="Sana, your German teacher"
                      className="h-52 w-52 object-cover"
                    />
                  </div>
                  <span className="text-xs font-bold text-stone-500">
                    Sana · Your German Teacher
                  </span>
                </div>
              </div>

              {/* 3-Step Visual Guide */}
              <div className="grid divide-y divide-stone-200 border-t border-stone-200 bg-stone-50/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="flex items-start gap-3 p-4 sm:p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-lg">
                    👂
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-stone-900">
                      1. Listen &amp; Tap Words
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Hear slow and normal audio. Tap any German word to see its
                      meaning.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 sm:p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-lg">
                    🎙️
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-stone-900">
                      2. Speak with Sana
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Practice out loud (or use Quiet Mode to type on the bus or
                      train).
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-4 sm:p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-lg">
                    🔁
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-stone-900">
                      3. Remember Forever
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Pass a 10-question check, and{" "}
                      <Link
                        href="/review"
                        className="font-bold text-[#0d5c63] underline"
                      >
                        Daily Practice ({dueCount} ready)
                      </Link>{" "}
                      keeps words fresh.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Course Path Map */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-stone-900">
                    Your Step-by-Step German Roadmap
                  </h2>
                  <p className="text-sm text-stone-600">
                    Follow the path from total beginner (A1) to confident
                    speaker (B2).
                  </p>
                </div>
              </div>

              {/* Friendly Level Switcher */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CURRICULUM_ROADMAP.map((lvl) => {
                  const active = selectedLevel === lvl.level;
                  return (
                    <button
                      key={lvl.level}
                      type="button"
                      onClick={() => setSelectedLevel(lvl.level)}
                      className={`rounded-2xl border-2 px-3.5 py-3 text-left transition ${
                        active
                          ? "border-[#0d5c63] bg-[#0d5c63] text-white shadow-xs"
                          : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                      }`}
                    >
                      <div className="text-xs font-extrabold">
                        {LEVEL_SHORT_LABEL[lvl.level]}
                      </div>
                      <div
                        className={`mt-0.5 text-[11px] ${
                          active ? "text-teal-100" : "text-stone-500"
                        }`}
                      >
                        {lvl.stagesCount} units · {lvl.lessonsCount} lessons
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Plain-English Level Summary */}
              <div className="grid gap-4 rounded-3xl border border-teal-200 bg-teal-50/70 p-5 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-teal-800">
                    By the end of {levelData.level}, you can…
                  </p>
                  <p className="mt-1 text-sm font-bold text-stone-900">
                    {levelData.canDoSummary}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-teal-800">
                    How Sana talks
                  </p>
                  <p className="mt-1 text-sm font-bold text-stone-900">
                    {levelData.sanaLanguageMix}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-teal-800">
                    Words &amp; Time
                  </p>
                  <p className="mt-1 text-sm font-bold text-stone-900">
                    {levelData.vocabTarget} · ~{levelData.estimatedHours} hrs
                  </p>
                </div>
              </div>

              {/* Visual Stepped Vertical Path */}
              <div className="relative space-y-4 pl-4 sm:pl-6">
                <div
                  aria-hidden="true"
                  className="absolute bottom-8 left-7 top-6 w-1 rounded-full bg-stone-200 sm:left-9"
                />

                {levelData.stages.map((stage) => {
                  const isFirstUnit = stage.id === "A1.S01";
                  const completed = isFirstUnit && Boolean(a1L1Done);

                  return (
                    <div
                      key={stage.id}
                      className="relative flex items-start gap-4 sm:gap-5"
                    >
                      {/* Numbered Circle Node */}
                      <div
                        className={`relative z-10 mt-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-4 border-[#faf9f5] text-xs font-extrabold shadow-xs ${
                          completed
                            ? "bg-emerald-500 text-white"
                            : isFirstUnit
                              ? "bg-[#0d5c63] text-white ring-4 ring-teal-200"
                              : "bg-stone-300 text-stone-700"
                        }`}
                      >
                        {completed ? "✓" : stage.stageNumber}
                      </div>

                      {/* Unit Card */}
                      <div
                        className={`flex-1 rounded-3xl border p-5 transition ${
                          isFirstUnit
                            ? "border-[#0d5c63]/40 bg-white shadow-sm"
                            : "border-stone-200 bg-white/80"
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-extrabold uppercase tracking-wide text-[#0d5c63]">
                                Unit {stage.stageNumber} · {stage.lessonCount}{" "}
                                lessons
                              </span>
                              {isFirstUnit && !completed ? (
                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
                                  ✨ START HERE
                                </span>
                              ) : null}
                              {completed ? (
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-900">
                                  Lesson 1 Passed ({a1L1Done.scorePct}% ·{" "}
                                  {"★".repeat(a1L1Done.stars)})
                                </span>
                              ) : null}
                            </div>

                            <h3 className="text-lg font-extrabold text-stone-900">
                              {stage.title}
                            </h3>
                            <p className="text-xs leading-relaxed text-stone-600">
                              <strong className="text-stone-700">
                                What you&apos;ll learn:
                              </strong>{" "}
                              {stage.keyLanguage}
                            </p>
                            <p className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-1 text-xs font-bold text-[#0d5c63]">
                              <span>🎯</span>
                              <span>Goal: {stage.speakingMission}</span>
                            </p>
                          </div>

                          <div className="shrink-0 self-center">
                            {isFirstUnit ? (
                              <Link
                                href="/lesson/A1.S01.L01"
                                className="inline-block rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#09454a]"
                              >
                                {completed
                                  ? "Open Lesson 1 →"
                                  : "Start Lesson 1 →"}
                              </Link>
                            ) : (
                              <Link
                                href={`/lesson/${stage.id}.L01`}
                                className="inline-block rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-bold text-stone-600 hover:bg-stone-100"
                              >
                                Preview Unit →
                              </Link>
                            )}
                          </div>
                        </div>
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
