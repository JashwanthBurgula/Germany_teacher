"use client";

import Link from "next/link";
import React, { useState } from "react";
import { AppClientShell } from "@/components/AppClientShell";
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
    prompt: "Choose the correct answer: 'Wie heißt du?'",
    options: ["Ich heiße Anna.", "Ich gehe Kino.", "Guten Abend bitte."],
    answer: "Ich heiße Anna.",
  },
  A2: {
    id: "PL_A2",
    level: "A2",
    prompt: "Complete the sentence: 'Gestern ___ ich nach Berlin gefahren.'",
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
    prompt: "Identify correct Konjunktiv I (indirect speech): 'Er sagte, er ___ keine Zeit.'",
    options: ["habe", "hatte gehabt", "würde haben werden"],
    answer: "habe",
  },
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
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wide text-teal-700">
              Adaptive Placement Test
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Find Your Starting CEFR Level
            </h1>

            {assignedLevel ? (
              <div className="mt-5 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                <p className="text-lg font-bold text-emerald-950">
                  Your recommended start level: {assignedLevel}
                </p>
                <p className="text-sm text-emerald-800">
                  Sana has adjusted her English/German mix and unlocked your
                  path accordingly.
                </p>
                <div className="flex gap-3">
                  <Link
                    href="/"
                    className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white"
                  >
                    Go to Path Map
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIdx(0);
                      setCorrectLevels([]);
                      setAssignedLevel(null);
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    Retake
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <p className="text-xs font-semibold text-slate-500">
                  Adaptive Step {idx + 1} of {stepOrder.length} (Testing{" "}
                  {question.level})
                </p>
                <p className="text-base font-bold text-slate-900">
                  {question.prompt}
                </p>
                <div className="space-y-2">
                  {question.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => submitChoice(opt)}
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:border-teal-600 hover:bg-teal-50"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }}
    </AppClientShell>
  );
}
