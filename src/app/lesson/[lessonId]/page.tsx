"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import React from "react";
import { AppClientShell } from "@/components/AppClientShell";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { LESSON_A1_S01_L01 } from "@/data/curriculum/a1-s01-l01";
import { CURRICULUM_ROADMAP } from "@/data/curriculum/roadmap";

export default function LessonPage() {
  const params = useParams<{ lessonId: string }>();
  const lessonId = decodeURIComponent(params?.lessonId ?? "A1.S01.L01");

  return (
    <AppClientShell>
      {({ progress, updateProgress }) => {
        if (lessonId === LESSON_A1_S01_L01.id) {
          return (
            <LessonPlayer
              lesson={LESSON_A1_S01_L01}
              progress={progress}
              onUpdateProgress={updateProgress}
            />
          );
        }

        const stagePrefix = lessonId.split(".").slice(0, 2).join(".");
        const matchingStage = CURRICULUM_ROADMAP.flatMap(
          (l) => l.stages,
        ).find((s) => s.id === stagePrefix);

        return (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wide text-teal-700">
              Curriculum Blueprint · {lessonId}
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              {matchingStage
                ? `${matchingStage.level} Stage ${matchingStage.stageNumber}: ${matchingStage.title}`
                : "Upcoming Lesson Module"}
            </h1>
            {matchingStage ? (
              <div className="space-y-2 text-sm text-slate-700">
                <p>
                  <span className="font-semibold">Key language:</span>{" "}
                  {matchingStage.keyLanguage}
                </p>
                <p>
                  <span className="font-semibold">Speaking mission:</span>{" "}
                  {matchingStage.speakingMission}
                </p>
              </div>
            ) : null}
            <p className="text-xs text-slate-500">
              Lesson A1.S01.L01 (&quot;Hallo! Ich bin Sana&quot;) is fully built
              and interactive as the reference vertical slice. Add new lessons
              in <code>src/data/curriculum/</code> using the exact same{" "}
              <code>LessonData</code> contract.
            </p>
            <div className="flex gap-3 pt-2">
              <Link
                href="/lesson/A1.S01.L01"
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white"
              >
                Open Interactive Lesson A1.1.1
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Back to Path Map
              </Link>
            </div>
          </div>
        );
      }}
    </AppClientShell>
  );
}
