"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import { ExamRunner } from "@/components/exam/ExamRunner";
import { GenderColoredText } from "@/components/lesson/GenderColoredText";
import { SpeakingTurnPanel } from "@/components/lesson/SpeakingTurnPanel";
import { UmlautKeyboard } from "@/components/lesson/UmlautKeyboard";
import { SanaAvatar } from "@/components/sana/SanaAvatar";
import { createInitialCard, scheduleFsrsReview } from "@/lib/srs/fsrs";
import {
  expandPattern,
  normalizeGermanText,
} from "@/lib/speech/germanEvaluator";
import { speakText, type VisemeShape } from "@/lib/speech/speechProvider";
import type {
  LessonData,
  LessonStepId,
  SanaAnimationState,
  UserProgress,
} from "@/lib/types/curriculum";

interface LessonPlayerProps {
  lesson: LessonData;
  progress: UserProgress;
  onUpdateProgress: (next: UserProgress) => void;
}

const STEPS: Array<{
  id: LessonStepId;
  shortTitle: string;
  helperTitle: string;
  helperDesc: string;
}> = [
  {
    id: "warmup",
    shortTitle: "Warm-up",
    helperTitle: "Quick Warm-up",
    helperDesc: "Let's quickly refresh 3 words before learning anything new.",
  },
  {
    id: "goal",
    shortTitle: "Goal",
    helperTitle: "Today's Goal",
    helperDesc: "Meet Sana and see what you'll be able to say in 20 minutes.",
  },
  {
    id: "listen",
    shortTitle: "Listen",
    helperTitle: "Listen to How German Sounds",
    helperDesc: "Play each phrase slowly first, then at natural speed.",
  },
  {
    id: "see",
    shortTitle: "See Words",
    helperTitle: "Tap Words to Hear & See Meanings",
    helperDesc: "Tap any word to hear it clearly and spot noun colors.",
  },
  {
    id: "understand",
    shortTitle: "Quick Tip",
    helperTitle: "One Simple Pattern",
    helperDesc: "No heavy grammar — just one 30-second tip with 2 examples.",
  },
  {
    id: "practise",
    shortTitle: "Practise",
    helperTitle: "Try It Yourself",
    helperDesc: "Short listening, typing, and sentence-building exercises.",
  },
  {
    id: "speak",
    shortTitle: "Speak",
    helperTitle: "Speak Out Loud with Sana",
    helperDesc: "Repeat after Sana, answer her question, and say goodbye.",
  },
  {
    id: "exam",
    shortTitle: "Quiz",
    helperTitle: "Quick 10-Question Lesson Check",
    helperDesc: "Score 8/10 to unlock your next lesson!",
  },
];

export function LessonPlayer({
  lesson,
  progress,
  onUpdateProgress,
}: LessonPlayerProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [sanaState, setSanaState] = useState<SanaAnimationState>("idle");
  const [viseme, setViseme] = useState<VisemeShape>("rest");
  const [showEnglish, setShowEnglish] = useState(progress.subtitlesEnabled);

  // Warm-up state
  const warmupCards = useMemo(
    () => Object.values(progress.srsDeck).slice(0, 3),
    [progress.srsDeck],
  );
  const [warmupDone, setWarmupDone] = useState<Record<string, boolean>>({});

  // Sound lab state
  const [soundLabAnswers, setSoundLabAnswers] = useState<
    Record<string, boolean>
  >({});

  // Practice state
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [gapInput, setGapInput] = useState("");
  const [builtTiles, setBuiltTiles] = useState<string[]>([]);
  const [practiceFeedback, setPracticeFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Speaking step state
  const [speakIdx, setSpeakIdx] = useState(0);
  const [speakingCompleted, setSpeakingCompleted] = useState(false);

  const currentStep = STEPS[stepIndex];
  const progressPct = Math.round(((stepIndex + 1) / STEPS.length) * 100);

  const handleSanaState = (
    nextState: SanaAnimationState,
    nextViseme: VisemeShape = "rest",
  ) => {
    setSanaState(nextState);
    setViseme(nextViseme);
  };

  const playSanaAudio = (text: string, lang: "de" | "en", rate = 1) => {
    speakText(text, lang, rate, {
      onStart: () => handleSanaState("talking", "A"),
      onViseme: (v) => handleSanaState("talking", v),
      onEnd: () => handleSanaState("idle", "rest"),
    });
  };

  const goNextStep = () => {
    if (stepIndex + 1 < STEPS.length) {
      setStepIndex((i) => i + 1);
      handleSanaState("idle", "rest");
    }
  };

  const goPrevStep = () => {
    if (stepIndex > 0) {
      setStepIndex((i) => i - 1);
      handleSanaState("idle", "rest");
    }
  };

  const currentPractice = lesson.practiceQuestions[practiceIdx];
  const currentSpeakTurn = lesson.speakingTurns[speakIdx];

  const handleExamPass = (summary: {
    scorePct: number;
    speakingPct: number;
    stars: number;
  }) => {
    const nextDeck = { ...progress.srsDeck };
    for (const phrase of lesson.phrases) {
      if (!nextDeck[phrase.id]) {
        nextDeck[phrase.id] = createInitialCard({
          itemId: phrase.id,
          german: phrase.german,
          english: phrase.english,
          ipa: phrase.ipa,
          grammarTag: phrase.grammarTag,
        });
      }
    }

    onUpdateProgress({
      ...progress,
      xp: progress.xp + 100,
      srsDeck: nextDeck,
      completedLessons: {
        ...progress.completedLessons,
        [lesson.id]: {
          scorePct: summary.scorePct,
          speakingPct: summary.speakingPct,
          stars: summary.stars,
          completedAt: new Date().toISOString(),
        },
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Clean Guided Top Bar */}
      <div className="rounded-3xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
            >
              ← Path
            </Link>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0d5c63]">
                Unit {lesson.stageNumber} · Lesson {lesson.lessonNumber}
              </p>
              <h1 className="text-lg font-extrabold text-stone-900 sm:text-xl">
                {lesson.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-600">
              <span>Your name:</span>
              <input
                type="text"
                value={progress.learnerName}
                onChange={(e) =>
                  onUpdateProgress({ ...progress, learnerName: e.target.value })
                }
                className="w-20 rounded-lg bg-white px-2 py-0.5 text-xs font-bold text-stone-900 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowEnglish((s) => !s)}
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
            >
              {showEnglish ? "🇬🇧 English Help: ON" : "🇬🇧 English Help: OFF"}
            </button>
          </div>
        </div>

        {/* Sleek Segmented Progress Bar */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-500">
            <span className="text-[#0d5c63]">
              Step {stepIndex + 1} of {STEPS.length}: {currentStep.shortTitle}
            </span>
            <span>{progressPct}% complete</span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                title={`Jump to ${s.shortTitle}`}
                onClick={() => setStepIndex(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  idx < stepIndex
                    ? "bg-emerald-500 hover:bg-emerald-600"
                    : idx === stepIndex
                      ? "bg-[#0d5c63]"
                      : "bg-stone-200 hover:bg-stone-300"
                }`}
                aria-label={`Step ${idx + 1}: ${s.shortTitle}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Stage: Sana + Focused Activity */}
      <div className="grid gap-6 md:grid-cols-[260px_1fr]">
        <aside className="flex flex-col items-center justify-between rounded-3xl border border-stone-200 bg-white p-5 shadow-xs">
          <SanaAvatar
            state={sanaState}
            viseme={viseme}
            caption={currentStep.helperDesc}
          />
          <div className="mt-4 w-full space-y-2">
            <button
              type="button"
              onClick={() => playSanaAudio(lesson.sanaIntroDe, "de")}
              className="w-full rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-xs font-bold text-teal-900 hover:bg-teal-100"
            >
              🔊 Hear Sana&apos;s Greeting
            </button>
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={goPrevStep}
                className="w-full rounded-xl px-3 py-1.5 text-xs font-semibold text-stone-500 hover:bg-stone-100"
              >
                ← Back to previous step
              </button>
            ) : null}
          </div>
        </aside>

        <section className="space-y-4">
          {/* 1. Warm-up */}
          {currentStep.id === "warmup" && (
            <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-stone-900">
                  {currentStep.helperTitle}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Tap <strong>Hear</strong> to listen, then click{" "}
                  <strong>Got it!</strong> when you recognize the phrase.
                </p>
              </div>

              <div className="space-y-3">
                {warmupCards.map((card) => (
                  <div
                    key={card.itemId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4"
                  >
                    <div>
                      <p className="text-lg font-extrabold text-stone-900">
                        {card.german}
                      </p>
                      {showEnglish ? (
                        <p className="text-xs font-medium text-stone-500">
                          {card.english}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => playSanaAudio(card.german, "de")}
                        className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
                      >
                        🔊 Hear
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updatedCard = scheduleFsrsReview(card, 3);
                          onUpdateProgress({
                            ...progress,
                            xp: progress.xp + 5,
                            srsDeck: {
                              ...progress.srsDeck,
                              [card.itemId]: updatedCard,
                            },
                          });
                          setWarmupDone((d) => ({ ...d, [card.itemId]: true }));
                          handleSanaState("happy", "rest");
                        }}
                        className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                          warmupDone[card.itemId]
                            ? "bg-emerald-600 text-white"
                            : "bg-[#0d5c63] text-white hover:bg-[#09454a]"
                        }`}
                      >
                        {warmupDone[card.itemId] ? "Reviewed ✓" : "Got it!"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={goNextStep}
                className="w-full rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#09454a] sm:w-auto"
              >
                Continue to Today&apos;s Goal →
              </button>
            </div>
          )}

          {/* 2. Goal */}
          {currentStep.id === "goal" && (
            <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                🎯 Today&apos;s Goal
              </span>
              <h2 className="text-2xl font-extrabold text-stone-900">
                {lesson.canDoGoal}
              </h2>
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
                <p className="text-lg font-extrabold text-teal-950">
                  &ldquo;{lesson.sanaIntroDe}&rdquo;
                </p>
                {showEnglish ? (
                  <p className="mt-1.5 text-sm font-medium text-teal-800">
                    {lesson.sanaIntroEn}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => playSanaAudio(lesson.sanaIntroDe, "de")}
                  className="rounded-2xl border border-teal-300 bg-white px-5 py-3 text-sm font-bold text-teal-900 hover:bg-teal-50"
                >
                  🔊 Listen to Sana
                </button>
                <button
                  type="button"
                  onClick={goNextStep}
                  className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#09454a]"
                >
                  Start Listening →
                </button>
              </div>
            </div>
          )}

          {/* 3. Listen + Sound Lab */}
          {currentStep.id === "listen" && (
            <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-stone-900">
                  {currentStep.helperTitle}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Use <strong>🐢 Slow</strong> first if German sounds fast, then
                  try <strong>🔊 Normal</strong>.
                </p>
              </div>

              <div className="space-y-3">
                {lesson.phrases.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50/60 p-4"
                  >
                    <div>
                      <p className="text-lg font-extrabold text-stone-900">
                        {p.german}
                      </p>
                      {showEnglish ? (
                        <p className="text-sm font-medium text-stone-600">
                          {p.english}
                        </p>
                      ) : null}
                      <p className="mt-1 text-xs font-medium text-[#0d5c63]">
                        💡 {p.soundTip}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => playSanaAudio(p.german, "de", 0.72)}
                        className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
                      >
                        🐢 Slow
                      </button>
                      <button
                        type="button"
                        onClick={() => playSanaAudio(p.german, "de", 1.0)}
                        className="rounded-xl bg-[#0d5c63] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#09454a]"
                      >
                        🔊 Normal
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Sound lab */}
              <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
                <p className="text-sm font-extrabold text-indigo-950">
                  🎧 {lesson.soundLab.title}
                </p>
                <p className="text-xs font-medium text-indigo-900">
                  {lesson.soundLab.ruleShort}
                </p>
                {lesson.soundLab.items.map((sl) => (
                  <div
                    key={sl.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3.5 shadow-2xs"
                  >
                    <span className="text-xs font-bold text-stone-800">
                      {sl.prompt}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playSanaAudio(sl.audioText, "de", 0.8)}
                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
                      >
                        🔊 Play
                      </button>
                      {(["ei", "ie"] as const).map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          onClick={() => {
                            const ok = choice === sl.targetSound;
                            setSoundLabAnswers((a) => ({ ...a, [sl.id]: ok }));
                            handleSanaState(ok ? "happy" : "try_again", "rest");
                          }}
                          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-indigo-700"
                        >
                          {choice}
                        </button>
                      ))}
                      {soundLabAnswers[sl.id] !== undefined ? (
                        <span className="text-xs font-extrabold text-stone-800">
                          {soundLabAnswers[sl.id] ? "✅ Yes!" : `💡 ${sl.hint}`}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={goNextStep}
                className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#09454a]"
              >
                Next: Tap &amp; Explore Words →
              </button>
            </div>
          )}

          {/* 4. See */}
          {currentStep.id === "see" && (
            <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-stone-900">
                  {currentStep.helperTitle}
                </h2>
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-800">
                    Blue = der (masculine)
                  </span>
                  <span className="rounded-full bg-rose-50 px-3 py-1 text-rose-800">
                    Red = die (feminine)
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">
                    Green = das (neutral)
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {lesson.phrases.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4"
                  >
                    <GenderColoredText
                      tokens={p.tokens}
                      onTapWord={(tok) => {
                        handleSanaState("pointing", "rest");
                        playSanaAudio(tok.text, "de", 0.9);
                      }}
                    />
                    {showEnglish ? (
                      <p className="mt-2 text-xs font-semibold text-stone-500">
                        Full phrase: &ldquo;{p.english}&rdquo;
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={goNextStep}
                className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#09454a]"
              >
                Next: See the Simple Rule →
              </button>
            </div>
          )}

          {/* 5. Understand */}
          {currentStep.id === "understand" && (
            <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900">
                💡 Quick Grammar Tip (30 sec)
              </span>
              <h2 className="text-2xl font-extrabold text-stone-900">
                {lesson.understandTip.title}
              </h2>
              <p className="text-base leading-relaxed text-stone-700">
                {lesson.understandTip.explanation}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {lesson.understandTip.examples.map((ex) => (
                  <div
                    key={ex.de}
                    className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4"
                  >
                    <p className="text-lg font-extrabold text-teal-950">
                      {ex.de}
                    </p>
                    <p className="mt-1 text-sm font-medium text-teal-800">
                      {ex.en}
                    </p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={goNextStep}
                className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#09454a]"
              >
                Next: Interactive Practice →
              </button>
            </div>
          )}

          {/* 6. Practise */}
          {currentStep.id === "practise" && currentPractice && (
            <div className="animate-fade-up space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#0d5c63]">
                  Practice {practiceIdx + 1} of{" "}
                  {lesson.practiceQuestions.length}
                </span>
                <div className="flex gap-1.5">
                  {lesson.practiceQuestions.map((q, idx) => (
                    <span
                      key={q.id}
                      className={`h-2 w-6 rounded-full ${
                        idx <= practiceIdx ? "bg-[#0d5c63]" : "bg-stone-200"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="text-xl font-extrabold text-stone-900">
                {currentPractice.promptEn}
              </p>
              {currentPractice.promptDe ? (
                <p className="rounded-2xl bg-teal-50 px-4 py-3 text-xl font-extrabold text-[#0d5c63]">
                  {currentPractice.promptDe}
                </p>
              ) : null}

              {currentPractice.audioText ? (
                <button
                  type="button"
                  onClick={() =>
                    playSanaAudio(currentPractice.audioText!, "de", 0.9)
                  }
                  className="rounded-2xl border border-teal-300 border-b-2 bg-teal-50 px-5 py-3 text-sm font-extrabold text-teal-900 hover:bg-teal-100"
                >
                  🔊 Play Sana&apos;s Audio
                </button>
              ) : null}

              {currentPractice.options ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {currentPractice.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === currentPractice.correctAnswer;
                        handleSanaState(ok ? "happy" : "try_again", "rest");
                        setPracticeFeedback({
                          ok,
                          text: ok
                            ? "Richtig! Sehr gut!"
                            : `Not quite — the right match is "${currentPractice.correctAnswer}".`,
                        });
                      }}
                      className="rounded-2xl border-2 border-stone-200 border-b-4 bg-stone-50/70 px-4 py-4 text-sm font-bold text-stone-800 transition hover:border-[#0d5c63] hover:bg-teal-50/60 active:translate-y-0.5"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : null}

              {currentPractice.kind === "fill_gap" ? (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={gapInput}
                      onChange={(e) => setGapInput(e.target.value)}
                      placeholder="Type the missing German word…"
                      className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const norm = normalizeGermanText(gapInput);
                        const targets = currentPractice.acceptedAnswers ?? [
                          currentPractice.correctAnswer,
                        ];
                        const ok = targets.some(
                          (t) => normalizeGermanText(t) === norm,
                        );
                        handleSanaState(ok ? "happy" : "try_again", "rest");
                        setPracticeFeedback({
                          ok,
                          text: ok
                            ? "Richtig! Great spelling!"
                            : `Expected "${currentPractice.correctAnswer}".`,
                        });
                      }}
                      className="rounded-xl border-b-2 border-stone-950 bg-stone-900 px-5 py-2.5 text-sm font-bold text-white"
                    >
                      Check
                    </button>
                  </div>
                  <UmlautKeyboard
                    onInsert={(ch) => setGapInput((prev) => prev + ch)}
                  />
                </div>
              ) : null}

              {currentPractice.kind === "word_order" &&
              currentPractice.tiles ? (
                <div className="space-y-3">
                  <div className="min-h-12 rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-3 text-base font-extrabold text-[#0d5c63]">
                    {builtTiles.length > 0
                      ? builtTiles.join(" ")
                      : "Tap the word tiles below in order…"}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {currentPractice.tiles.map((tile) => (
                      <button
                        key={tile}
                        type="button"
                        onClick={() =>
                          setBuiltTiles((b) =>
                            b.includes(tile) ? b : [...b, tile],
                          )
                        }
                        className="rounded-xl border border-stone-300 border-b-2 bg-white px-4 py-2 text-sm font-bold text-stone-900 hover:bg-teal-50"
                      >
                        {tile}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setBuiltTiles([])}
                      className="rounded-xl px-3 py-2 text-xs font-bold text-stone-500 hover:bg-stone-100"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ok =
                          builtTiles.join(" ") ===
                          currentPractice.correctAnswer;
                        handleSanaState(ok ? "happy" : "try_again", "rest");
                        setPracticeFeedback({
                          ok,
                          text: ok
                            ? "Perfekt! Verb is in position 2!"
                            : `Correct order: "${currentPractice.correctAnswer}"`,
                        });
                      }}
                      className="rounded-xl border-b-2 border-stone-950 bg-stone-900 px-4 py-2 text-xs font-bold text-white"
                    >
                      Check Order
                    </button>
                  </div>
                </div>
              ) : null}

              {practiceFeedback ? (
                <div
                  className={`animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-bold ${
                    practiceFeedback.ok
                      ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                      : "border-orange-300 bg-orange-50 text-orange-950"
                  }`}
                >
                  <span>
                    {practiceFeedback.ok ? "✅ " : "💡 "}
                    {practiceFeedback.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeFeedback(null);
                      setGapInput("");
                      setBuiltTiles([]);
                      if (practiceIdx + 1 < lesson.practiceQuestions.length) {
                        setPracticeIdx((i) => i + 1);
                      } else {
                        goNextStep();
                      }
                    }}
                    className="rounded-xl bg-[#0d5c63] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#09454a]"
                  >
                    Continue →
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {/* 7. Speak with Sana */}
          {currentStep.id === "speak" && (
            <div className="space-y-4">
              {!speakingCompleted && currentSpeakTurn ? (
                <>
                  <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs font-bold text-stone-600">
                    <span>
                      Speaking Turn {speakIdx + 1} of{" "}
                      {lesson.speakingTurns.length} ·{" "}
                      <span className="uppercase text-[#0d5c63]">
                        {currentSpeakTurn.stage}
                      </span>
                    </span>
                    <div className="flex gap-1.5">
                      {lesson.speakingTurns.map((t, idx) => (
                        <span
                          key={t.id}
                          className={`h-2 w-6 rounded-full ${
                            idx <= speakIdx ? "bg-[#0d5c63]" : "bg-stone-200"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <SpeakingTurnPanel
                    promptDe={expandPattern(
                      currentSpeakTurn.sanaPromptDe,
                      progress.learnerName,
                    )}
                    promptEn={expandPattern(
                      currentSpeakTurn.sanaPromptEn,
                      progress.learnerName,
                    )}
                    acceptedPatterns={currentSpeakTurn.acceptedPatterns}
                    phonemeTip={expandPattern(
                      currentSpeakTurn.hintEn,
                      progress.learnerName,
                    )}
                    learnerName={progress.learnerName}
                    level={lesson.level}
                    speechRate={progress.speechRate}
                    quietMode={progress.quietMode}
                    onSanaStateChange={handleSanaState}
                    onCompleteTurn={({ markWeak }) => {
                      if (markWeak) {
                        const weakId = currentSpeakTurn.id;
                        onUpdateProgress({
                          ...progress,
                          srsDeck: {
                            ...progress.srsDeck,
                            [weakId]: {
                              ...createInitialCard({
                                itemId: weakId,
                                german: expandPattern(
                                  currentSpeakTurn.pronunciationTarget,
                                  progress.learnerName,
                                ),
                                english: currentSpeakTurn.sanaPromptEn,
                                grammarTag: currentSpeakTurn.grammarTag,
                              }),
                              isWeak: true,
                            },
                          },
                        });
                      }
                      if (speakIdx + 1 < lesson.speakingTurns.length) {
                        setSpeakIdx((i) => i + 1);
                      } else {
                        setSpeakingCompleted(true);
                      }
                    }}
                  />
                </>
              ) : (
                <div className="animate-fade-up space-y-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-6">
                  <h2 className="text-xl font-extrabold text-emerald-950">
                    🎉 Awesome speaking session!
                  </h2>
                  <p className="text-sm font-medium text-emerald-900">
                    Now take the quick 10-question check (about 5 minutes).
                    Score 80% overall and 70% on speaking to unlock the next
                    lesson!
                  </p>
                  <button
                    type="button"
                    onClick={goNextStep}
                    className="rounded-2xl border-b-4 border-[#083c41] bg-[#0d5c63] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#09454a]"
                  >
                    Start Quick Lesson Quiz →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 8. Lesson Exam */}
          {currentStep.id === "exam" && (
            <ExamRunner
              pool={lesson.examPool}
              learnerName={progress.learnerName}
              level={lesson.level}
              speechRate={progress.speechRate}
              quietMode={progress.quietMode}
              onSanaStateChange={handleSanaState}
              onPassExam={handleExamPass}
            />
          )}
        </section>
      </div>
    </div>
  );
}
