"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import React from "react";
import { AppClientShell } from "@/components/AppClientShell";
import { SanaAvatar } from "@/components/sana/SanaAvatar";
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
          <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                🔒 Unit Preview
              </span>
              <Link
                href="/"
                className="rounded-xl border border-stone-200 px-3.5 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                ← Back to Path
              </Link>
            </div>

            <div className="grid items-center gap-6 md:grid-cols-[180px_1fr]">
              <SanaAvatar
                size="sm"
                state="pointing"
                caption="Complete earlier units first so you build on a strong foundation!"
              />

              <div className="space-y-3">
                <h1 className="text-2xl font-extrabold text-stone-900">
                  {matchingStage
                    ? `${matchingStage.level} Unit ${matchingStage.stageNumber}: ${matchingStage.title}`
                    : "Upcoming Unit"}
                </h1>
                {matchingStage ? (
                  <>
                    <p className="text-sm text-stone-600">
                      <strong className="text-stone-900">
                        Topics covered ({matchingStage.lessonCount} lessons):
                      </strong>{" "}
                      {matchingStage.keyLanguage}
                    </p>
                    <p className="inline-flex items-center gap-2 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-bold text-[#0d5c63]">
                      <span>🎯</span>
                      <span>
                        Final Speaking Mission: {matchingStage.speakingMission}
                      </span>
                    </p>
                  </>
                ) : null}

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/lesson/A1.S01.L01"
                    className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#09454a]"
                  >
                    Start Interactive Lesson 1 →
                  </Link>
                  <Link
                    href="/"
                    className="rounded-2xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50"
                  >
                    View Full Path
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </AppClientShell>
  );
}
