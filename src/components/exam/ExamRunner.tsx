"use client";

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
    const weakTags = Array.from(
      new Set(results.filter((r) => !r.correct).map((r) => r.question.grammarTag)),
    );
    const weakDetails = results.filter((r) => !r.correct);
    return { scorePct, speakingPct, passed, weakTags, weakDetails };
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
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              {summary.passed
                ? "Lesson Exam Passed!"
                : "Almost There — Quick Targeted Review"}
            </h3>
            <p className="text-sm text-slate-600">
              Pass mark: 80% overall and 70% on speaking.
            </p>
          </div>
          <div className="flex gap-2">
            <span
              className={`rounded-xl px-3 py-1.5 text-sm font-bold ${
                summary.scorePct >= 80
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-orange-100 text-orange-800"
              }`}
            >
              Overall: {summary.scorePct}%
            </span>
            <span
              className={`rounded-xl px-3 py-1.5 text-sm font-bold ${
                summary.speakingPct >= 70
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-orange-100 text-orange-800"
              }`}
            >
              Speaking: {summary.speakingPct}%
            </span>
          </div>
        </div>

        {!summary.passed ? (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-950">
              Sana&apos;s targeted remediation (only your weak spots):
            </p>
            <ul className="space-y-2 text-sm text-amber-900">
              {summary.weakDetails.map(({ question }) => (
                <li
                  key={question.id}
                  className="rounded-lg bg-white/80 px-3 py-2"
                >
                  <span className="font-semibold">{question.promptEn}</span> →{" "}
                  <span className="font-bold text-teal-800">
                    {expandPattern(question.correctAnswer, learnerName)}
                  </span>{" "}
                  <span className="text-xs text-slate-600">
                    ({question.phonemeTip})
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={handleRetryFreshSet}
              className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800"
            >
              Retry with 10 New Questions ({previousIds.size === 0 ? "Fresh Pool" : "Rotated Pool"})
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            Richtig! Sehr gut! You unlocked the next lesson and earned{" "}
            <span className="font-bold">+100 XP</span>.
          </div>
        )}
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>
          Exam Question {index + 1} of {questions.length} ·{" "}
          <span className="uppercase text-teal-700">{current.skill}</span>
        </span>
        <span>Pass gate: ≥80% overall, ≥70% speaking</span>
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
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-base font-bold text-slate-900">
            {current.promptEn}
          </p>
          {current.promptDe ? (
            <p className="text-lg font-semibold text-teal-800">
              {expandPattern(current.promptDe, learnerName)}
            </p>
          ) : null}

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
              className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100"
            >
              Play Sana&apos;s Audio
            </button>
          ) : null}

          {current.options ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {current.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => recordAnswer(option === current.correctAnswer)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:border-teal-600 hover:bg-teal-50"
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
                  placeholder="Type your German answer…"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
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
                  className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-40"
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
