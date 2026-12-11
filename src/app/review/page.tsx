"use client";

import Link from "next/link";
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
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-stone-900">
                  Daily Word Practice
                </h1>
                <p className="text-sm text-stone-600">
                  Sana brings back words right before you forget them.
                </p>
              </div>
              <Link
                href="/"
                className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
              >
                ← Back to Path
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-[260px_1fr]">
              <aside className="flex flex-col items-center rounded-3xl border border-stone-200 bg-white p-5 shadow-xs">
                <SanaAvatar
                  state={sanaState}
                  viseme={viseme}
                  caption={
                    queue.length > 0
                      ? `${queue.length} word${queue.length === 1 ? "" : "s"} left to review today!`
                      : "All caught up for today!"
                  }
                />
              </aside>

              <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                {!current ? (
                  <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <p className="text-2xl">🎉</p>
                    <h2 className="text-xl font-extrabold text-emerald-950">
                      Alles erledigt! You&apos;re all done for today!
                    </h2>
                    <p className="text-sm text-emerald-800">
                      Every word in your deck is scheduled for the best time to
                      review next.
                    </p>
                    <Link
                      href="/lesson/A1.S01.L01"
                      className="inline-block rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-5 py-2.5 text-sm font-extrabold text-white"
                    >
                      Continue Learning →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-500">
                      <span>Flashcard</span>
                      <span>{queue.length} remaining</span>
                    </div>

                    <div className="rounded-3xl border border-stone-200 bg-stone-50/70 p-8 text-center">
                      {current.isWeak ? (
                        <span className="mb-3 inline-block rounded-full bg-orange-100 px-3 py-1 text-[11px] font-extrabold text-orange-800">
                          Needs extra practice
                        </span>
                      ) : null}

                      <p className="text-3xl font-extrabold text-stone-900">
                        {current.german}
                      </p>
                      {current.ipa ? (
                        <p className="mt-1 font-mono text-xs text-stone-500">
                          {current.ipa}
                        </p>
                      ) : null}

                      <div className="mt-5 flex flex-wrap justify-center gap-3">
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
                          className="rounded-xl border border-teal-300 bg-white px-4 py-2.5 text-xs font-extrabold text-teal-900 hover:bg-teal-50"
                        >
                          🔊 Hear German
                        </button>
                        {!revealed ? (
                          <button
                            type="button"
                            onClick={() => setRevealed(true)}
                            className="rounded-xl border-b-4 border-[#083c41] bg-[#0d5c63] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#09454a]"
                          >
                            Show Meaning
                          </button>
                        ) : null}
                      </div>

                      {revealed ? (
                        <div className="animate-fade-up mt-6 border-t border-stone-200 pt-5">
                          <p className="text-xs font-bold uppercase tracking-wide text-stone-400">
                            English Meaning
                          </p>
                          <p className="mt-1 text-xl font-extrabold text-[#0d5c63]">
                            {current.english}
                          </p>
                          <p className="mt-2 text-xs text-stone-500">
                            Memory strength:{" "}
                            <strong>
                              {current.stability >= 5
                                ? "Strong"
                                : current.reps > 0
                                  ? "Growing"
                                  : "Brand new"}
                            </strong>
                          </p>
                        </div>
                      ) : null}
                    </div>

                    {revealed ? (
                      <div className="space-y-2">
                        <p className="text-center text-xs font-bold text-stone-500">
                          How well did you remember this?
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {(
                            [
                              [1, "Forgot", "bg-rose-600 border-rose-800"],
                              [2, "Hard", "bg-amber-600 border-amber-800"],
                              [3, "Good", "bg-[#0d5c63] border-[#083c41]"],
                              [4, "Easy!", "bg-emerald-600 border-emerald-800"],
                            ] as const
                          ).map(([rating, label, color]) => (
                            <button
                              key={rating}
                              type="button"
                              onClick={() => handleRate(rating)}
                              className={`rounded-2xl border-b-4 px-3 py-3 text-xs font-extrabold text-white transition hover:opacity-95 active:translate-y-0.5 ${color}`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </section>
            </div>
          </div>
        );
      }}
    </AppClientShell>
  );
}
