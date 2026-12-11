"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import { SpeakingTurnPanel } from "@/components/lesson/SpeakingTurnPanel";
import { UmlautKeyboard } from "@/components/lesson/UmlautKeyboard";
import {
  expandPattern,
  normalizeGermanText,
} from "@/lib/speech/germanEvaluator";
import { speakText, type VisemeShape } from "@/lib/speech/speechProvider";
import type {
  CefrLevel,
  ExamQuestion,
  SanaAnimationState,
} from "@/lib/types/curriculum";

interface ExamRunnerProps {
  pool: ExamQuestion[];
  learnerName: string;
  level: CefrLevel;
  speechRate: number;
  quietMode: boolean;
  onSanaStateChange: (state: SanaAnimationState, viseme?: VisemeShape) => void;
  onPassExam: (summary: {
    scorePct: number;
    speakingPct: number;
    stars: number;
  }) => void;
}

const SKILL_BADGE: Record<ExamQuestion["skill"], { label: string; icon: string }> = {
  listening: { label: "Listening", icon: "👂" },
  reading: { label: "Reading", icon: "📖" },
  typing: { label: "Writing", icon: "⌨️" },
  speaking: { label: "Speaking", icon: "🎙️" },
};

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawTenQuestions(
  pool: ExamQuestion[],
  previousIds: Set<string>,
): ExamQuestion[] {
  const pickBySkill = (
    skill: ExamQuestion["skill"],
    count: number,
  ): ExamQuestion[] => {
    const matching = pool.filter((q) => q.skill === skill);
    const fresh = shuffle(matching.filter((q) => !previousIds.has(q.id)));
    const fallback = shuffle(matching.filter((q) => previousIds.has(q.id)));
    return [...fresh, ...fallback].slice(0, count);
  };

  return [
    ...pickBySkill("listening", 3),
    ...pickBySkill("reading", 2),
    ...pickBySkill("typing", 2),
    ...pickBySkill("speaking", 3),
  ];
}

export function ExamRunner({
  pool,
  learnerName,
  level,
  speechRate,
  quietMode,
  onSanaStateChange,
  onPassExam,
}: ExamRunnerProps) {
  const [previousIds, setPreviousIds] = useState<Set<string>>(new Set());
  const [questions, setQuestions] = useState<ExamQuestion[]>(() =>
    drawTenQuestions(pool, new Set()),
  );
  const [index, setIndex] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [results, setResults] = useState<
    Array<{ question: ExamQuestion; correct: boolean }>
  >([]);
  const [finished, setFinished] = useState(false);

  const current = questions[index];

  const summary = useMemo(() => {
    if (!finished) return null;
    const total = results.length || 1;
    const correctCount = results.filter((r) => r.correct).length;
    const speakingItems = results.filter((r) => r.question.skill === "speaking");
    const speakingCorrect = speakingItems.filter((r) => r.correct).length;
    const scorePct = Math.round((correctCount / total) * 100);
    const speakingPct = speakingItems.length
      ? Math.round((speakingCorrect / speakingItems.length) * 100)
      : 100;
    const passed = scorePct >= 80 && speakingPct >= 70;
    const weakDetails = results.filter((r) => !r.correct);
    return { scorePct, speakingPct, passed, weakDetails };
  }, [finished, results]);

  const recordAnswer = (correct: boolean) => {
    const nextResults = [...results, { question: current, correct }];
    setResults(nextResults);
    setTypedAnswer("");

    if (index + 1 >= questions.length) {
      setFinished(true);
      const correctCount = nextResults.filter((r) => r.correct).length;
      const speakingItems = nextResults.filter(
        (r) => r.question.skill === "speaking",
      );
      const speakingCorrect = speakingItems.filter((r) => r.correct).length;
      const scorePct = Math.round((correctCount / nextResults.length) * 100);
      const speakingPct = speakingItems.length
        ? Math.round((speakingCorrect / speakingItems.length) * 100)
        : 100;
      if (scorePct >= 80 && speakingPct >= 70) {
        onSanaStateChange("celebrating", "rest");
        onPassExam({
          scorePct,
          speakingPct,
          stars: scorePct >= 95 ? 3 : scorePct >= 85 ? 2 : 1,
        });
      } else {
        onSanaStateChange("try_again", "rest");
      }
    } else {
      setIndex((i) => i + 1);
    }
  };

  const handleRetryFreshSet = () => {
    const nextPrev = new Set(questions.map((q) => q.id));
    setPreviousIds(nextPrev);
    setQuestions(drawTenQuestions(pool, nextPrev));
    setIndex(0);
    setResults([]);
    setFinished(false);
    setTypedAnswer("");
    onSanaStateChange("idle", "rest");
  };

  if (finished && summary) {
    return (
      <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-teal-800">
              Lesson Quiz Complete
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-stone-900">
              {summary.passed
                ? "🎉 Awesome work! You passed!"
                : "Almost there! Let's review your weak spots"}
            </h3>
            <p className="mt-1 text-sm text-stone-600">
              You need at least 80% overall and 70% on speaking to unlock the
              next lesson.
            </p>
          </div>
          <div className="flex gap-2">
            <div
              className={`rounded-2xl px-4 py-2 text-center ${
                summary.scorePct >= 80
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-orange-100 text-orange-900"
              }`}
            >
              <div className="text-[11px] font-semibold">Overall</div>
              <div className="text-lg font-extrabold">{summary.scorePct}%</div>
            </div>
            <div
              className={`rounded-2xl px-4 py-2 text-center ${
                summary.speakingPct >= 70
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-orange-100 text-orange-900"
              }`}
            >
              <div className="text-[11px] font-semibold">Speaking</div>
              <div className="text-lg font-extrabold">
                {summary.speakingPct}%
              </div>
            </div>
          </div>
        </div>

        {!summary.passed ? (
          <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="text-sm font-bold text-amber-950">
              Sana noticed {summary.weakDetails.length} tricky question
              {summary.weakDetails.length === 1 ? "" : "s"} — here is the quick
              fix:
            </p>
            <ul className="space-y-2 text-sm text-amber-950">
              {summary.weakDetails.map(({ question }) => (
                <li
                  key={question.id}
                  className="rounded-xl border border-amber-200/80 bg-white px-4 py-3"
                >
                  <div className="font-semibold text-stone-700">
                    {question.promptEn}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[#0d5c63]">
                      ✓ {expandPattern(question.correctAnswer, learnerName)}
                    </span>
                    <span className="text-xs text-stone-500">
                      ({question.phonemeTip})
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleRetryFreshSet}
              className="rounded-xl border-b-4 border-[#083c41] bg-[#0d5c63] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#09454a]"
            >
              Try Again with 10 Fresh Questions{" "}
              {previousIds.size > 0 ? "(New Set)" : ""}
            </button>
          </div>
        ) : (
          <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-sm font-bold text-emerald-900">
              Richtig! Sehr gut! You earned{" "}
              <span className="rounded bg-white px-2 py-0.5 text-emerald-800">
                +100 XP
              </span>{" "}
              and saved today&apos;s phrases to your daily review deck.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/"
                className="rounded-xl border-b-4 border-[#083c41] bg-[#0d5c63] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#09454a]"
              >
                Back to Learning Path →
              </Link>
              <Link
                href="/review"
                className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-800 hover:bg-stone-50"
              >
                Open Daily Practice
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!current) return null;

  const skillMeta = SKILL_BADGE[current.skill];
  const progressPct = Math.round(((index + 1) / questions.length) * 100);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#0d5c63]">
            <span>{skillMeta.icon}</span>
            <span>
              {skillMeta.label} · Question {index + 1} of {questions.length}
            </span>
          </span>
          <span className="text-stone-500">Pass goal: 8/10 overall</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-[#0d5c63] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {current.skill === "speaking" ? (
        <SpeakingTurnPanel
          promptDe={expandPattern(
            current.promptDe ?? current.correctAnswer,
            learnerName,
          )}
          promptEn={current.promptEn}
          acceptedPatterns={current.acceptedPatterns}
          phonemeTip={current.phonemeTip}
          learnerName={learnerName}
          level={level}
          speechRate={speechRate}
          quietMode={quietMode}
          onSanaStateChange={onSanaStateChange}
          onCompleteTurn={({ passed }) => recordAnswer(passed)}
        />
      ) : (
        <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div>
            <p className="text-lg font-extrabold text-stone-900">
              {current.promptEn}
            </p>
            {current.promptDe ? (
              <p className="mt-1.5 text-xl font-extrabold text-[#0d5c63]">
                {expandPattern(current.promptDe, learnerName)}
              </p>
            ) : null}
          </div>

          {current.audioText ? (
            <button
              type="button"
              onClick={() =>
                speakText(current.audioText!, "de", speechRate, {
                  onStart: () => onSanaStateChange("talking", "A"),
                  onViseme: (v) => onSanaStateChange("talking", v),
                  onEnd: () => onSanaStateChange("idle", "rest"),
                })
              }
              className="rounded-2xl border border-teal-300 border-b-2 bg-teal-50 px-5 py-3 text-sm font-extrabold text-teal-900 hover:bg-teal-100"
            >
              🔊 Play Sana&apos;s Voice
            </button>
          ) : null}

          {current.options ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {current.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => recordAnswer(option === current.correctAnswer)}
                  className="rounded-2xl border-2 border-stone-200 border-b-4 bg-stone-50/70 px-4 py-4 text-left text-sm font-bold text-stone-800 transition hover:border-[#0d5c63] hover:bg-teal-50/60 active:translate-y-0.5"
                >
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={typedAnswer}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  placeholder="Type your German answer here…"
                  className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium text-stone-900 focus:border-[#0d5c63] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const norm = normalizeGermanText(typedAnswer);
                    const ok = current.acceptedPatterns.some(
                      (p) =>
                        normalizeGermanText(expandPattern(p, learnerName)) ===
                        norm,
                    );
                    recordAnswer(ok);
                  }}
                  disabled={!typedAnswer.trim()}
                  className="rounded-xl border-b-2 border-stone-950 bg-stone-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-stone-800 disabled:opacity-40"
                >
                  Submit
                </button>
              </div>
              <UmlautKeyboard
                onInsert={(ch) => setTypedAnswer((prev) => prev + ch)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
