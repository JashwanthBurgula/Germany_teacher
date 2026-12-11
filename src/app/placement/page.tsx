"use client";

import Link from "next/link";
import React, { useState } from "react";
import { AppClientShell } from "@/components/AppClientShell";
import { SanaAvatar } from "@/components/sana/SanaAvatar";
import { applyPlacementLevel } from "@/lib/storage/progressStore";
import type { CefrLevel } from "@/lib/types/curriculum";

interface PlacementQuestion {
  id: string;
  level: CefrLevel;
  prompt: string;
  options: string[];
  answer: string;
}

const PLACEMENT_BANK: Record<CefrLevel, PlacementQuestion> = {
  A1: {
    id: "PL_A1",
    level: "A1",
    prompt: "How do you reply if someone asks: 'Wie heißt du?'",
    options: ["Ich heiße Anna.", "Ich gehe Kino.", "Guten Abend bitte."],
    answer: "Ich heiße Anna.",
  },
  A2: {
    id: "PL_A2",
    level: "A2",
    prompt: "Fill the gap: 'Gestern ___ ich nach Berlin gefahren.'",
    options: ["bin", "habe", "werde"],
    answer: "bin",
  },
  B1: {
    id: "PL_B1",
    level: "B1",
    prompt: "Choose the natural connector: 'Es regnet stark. ___, gehe ich spazieren.'",
    options: ["Trotzdem", "Deshalb", "Obwohl"],
    answer: "Trotzdem",
  },
  B2: {
    id: "PL_B2",
    level: "B2",
    prompt: "Choose indirect speech (Konjunktiv I): 'Er sagte, er ___ keine Zeit.'",
    options: ["habe", "hatte gehabt", "würde haben werden"],
    answer: "habe",
  },
};

const LEVEL_EXPLANATION: Record<CefrLevel, string> = {
  A1: "Total Beginner (A1) — Perfect! We'll start right from Lesson 1 with plenty of English support.",
  A2: "Elementary (A2) — You already know the basics! Sana will mix 50% English and 50% German.",
  B1: "Intermediate (B1) — Great foundation! Sana will speak mostly German with you.",
  B2: "Upper-Intermediate (B2) — Impressive! Sana will challenge you almost entirely in German.",
};

export default function PlacementPage() {
  const [stepOrder] = useState<CefrLevel[]>(["A2", "B1", "B2"]);
  const [idx, setIdx] = useState(0);
  const [correctLevels, setCorrectLevels] = useState<CefrLevel[]>([]);
  const [assignedLevel, setAssignedLevel] = useState<CefrLevel | null>(null);

  const activeLevel =
    idx === 0
      ? "A2"
      : idx === 1
        ? correctLevels.includes("A2")
          ? "B1"
          : "A1"
        : correctLevels.includes("B1")
          ? "B2"
          : "A2";

  const question = PLACEMENT_BANK[activeLevel];

  return (
    <AppClientShell>
      {({ progress, updateProgress }) => {
        const submitChoice = (choice: string) => {
          const isRight = choice === question.answer;
          const nextCorrect = isRight
            ? [...correctLevels, question.level]
            : correctLevels;
          setCorrectLevels(nextCorrect);

          if (idx + 1 >= stepOrder.length) {
            const finalLevel: CefrLevel = nextCorrect.includes("B2")
              ? "B2"
              : nextCorrect.includes("B1")
                ? "B1"
                : nextCorrect.includes("A2")
                  ? "A2"
                  : "A1";
            setAssignedLevel(finalLevel);
            updateProgress(applyPlacementLevel(progress, finalLevel));
          } else {
            setIdx((i) => i + 1);
          }
        };

        return (
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-extrabold text-stone-900">
                  Quick Level Check
                </h1>
                <p className="text-sm text-stone-600">
                  Answer 3 quick questions so Sana starts you at the right
                  place. Guessing is totally fine!
                </p>
              </div>
              <Link
                href="/"
                className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                ← Back
              </Link>
            </div>

            <div className="grid gap-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm md:grid-cols-[200px_1fr]">
              <div className="flex flex-col items-center justify-center">
                <SanaAvatar
                  size="sm"
                  state={assignedLevel ? "celebrating" : "idle"}
                  caption={
                    assignedLevel
                      ? "All set! Let's start learning."
                      : "Don't worry if you don't know — just pick your best guess!"
                  }
                />
              </div>

              {assignedLevel ? (
                <div className="animate-fade-up space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-extrabold text-emerald-900">
                    Your Result
                  </span>
                  <h2 className="text-xl font-extrabold text-emerald-950">
                    {LEVEL_EXPLANATION[assignedLevel]}
                  </h2>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      href={assignedLevel === "A1" ? "/lesson/A1.S01.L01" : "/"}
                      className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-5 py-2.5 text-sm font-extrabold text-white"
                    >
                      {assignedLevel === "A1"
                        ? "Start Lesson 1 →"
                        : "See Your Roadmap →"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setIdx(0);
                        setCorrectLevels([]);
                        setAssignedLevel(null);
                      }}
                      className="rounded-2xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-700"
                    >
                      Retake Check
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-500">
                    <span>
                      Question {idx + 1} of {stepOrder.length}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[#0d5c63]">
                      Checking {question.level}
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-[#0d5c63] transition-all"
                      style={{
                        width: `${Math.round(((idx + 1) / stepOrder.length) * 100)}%`,
                      }}
                    />
                  </div>

                  <p className="text-lg font-extrabold text-stone-900">
                    {question.prompt}
                  </p>

                  <div className="space-y-2.5">
                    {question.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => submitChoice(opt)}
                        className="block w-full rounded-2xl border-2 border-stone-200 border-b-4 bg-stone-50/70 px-4 py-3.5 text-left text-sm font-bold text-stone-800 transition hover:border-[#0d5c63] hover:bg-teal-50/50 active:translate-y-0.5"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </AppClientShell>
  );
}
