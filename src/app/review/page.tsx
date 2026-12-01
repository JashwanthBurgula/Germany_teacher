"use client";

import React, { useState } from "react";
import { AppClientShell } from "@/components/AppClientShell";
import { SanaAvatar } from "@/components/sana/SanaAvatar";
import {
  getDueReviewQueue,
  scheduleFsrsReview,
  type FsrsRating,
} from "@/lib/srs/fsrs";
import { speakText, type VisemeShape } from "@/lib/speech/speechProvider";
import type { SanaAnimationState } from "@/lib/types/curriculum";

export default function ReviewPage() {
  const [revealed, setRevealed] = useState(false);
  const [sanaState, setSanaState] = useState<SanaAnimationState>("idle");
  const [viseme, setViseme] = useState<VisemeShape>("rest");

  return (
    <AppClientShell>
      {({ progress, updateProgress }) => {
        const queue = getDueReviewQueue(progress.srsDeck, 12);
        const current = queue[0];

        const handleRate = (rating: FsrsRating) => {
          if (!current) return;
          const updated = scheduleFsrsReview(current, rating);
          updateProgress({
            ...progress,
            xp: progress.xp + (rating === 1 ? 2 : 10),
            srsDeck: {
              ...progress.srsDeck,
              [current.itemId]: updated,
            },
          });
          setRevealed(false);
          setSanaState(rating === 1 ? "try_again" : "happy");
        };

        return (
          <div className="grid gap-6 md:grid-cols-[240px_1fr]">
            <aside className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <SanaAvatar
                state={sanaState}
                viseme={viseme}
                caption={`FSRS Daily Queue · ${queue.length} due`}
              />
            </aside>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h1 className="text-xl font-bold text-slate-900">
                Daily Spaced Repetition Review (FSRS)
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Adaptive memory stability scheduling — weak speaking items are
                prioritized first.
              </p>

              {!current ? (
                <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-semibold text-emerald-900">
                  Alles erledigt! You have completed all due reviews for today.
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
                    {current.isWeak ? (
                      <span className="mb-2 inline-block rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-800">
                        Weak item priority
                      </span>
                    ) : null}
                    <p className="text-2xl font-extrabold text-slate-900">
                      {current.german}
                    </p>
                    {current.ipa ? (
                      <p className="mt-1 font-mono text-xs text-slate-500">
                        {current.ipa}
                      </p>
                    ) : null}

                    <div className="mt-4 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          speakText(current.german, "de", progress.speechRate, {
                            onStart: () => setSanaState("talking"),
                            onViseme: (v) => setViseme(v),
                            onEnd: () => {
                              setSanaState("idle");
                              setViseme("rest");
                            },
                          })
                        }
                        className="rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-800"
                      >
                        Hear German
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevealed(true)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Show Meaning
                      </button>
                    </div>

                    {revealed ? (
                      <div className="mt-4 border-t border-slate-200 pt-3">
                        <p className="text-lg font-bold text-teal-800">
                          {current.english}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Stability: {current.stability}d · Difficulty:{" "}
                          {current.difficulty}/10 · Reps: {current.reps}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {revealed ? (
                    <div className="grid grid-cols-4 gap-2">
                      {(
                        [
                          [1, "Again (1d)", "bg-rose-600"],
                          [2, "Hard", "bg-amber-600"],
                          [3, "Good", "bg-teal-700"],
                          [4, "Easy", "bg-emerald-600"],
                        ] as const
                      ).map(([rating, label, color]) => (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => handleRate(rating)}
                          className={`rounded-xl px-3 py-2.5 text-xs font-bold text-white hover:opacity-90 ${color}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </section>
          </div>
        );
      }}
    </AppClientShell>
  );
}
