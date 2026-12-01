"use client";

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

const STEPS: Array<{ id: LessonStepId; label: string; min: number }> = [
  { id: "warmup", label: "1. Warm-up", min: 2 },
  { id: "goal", label: "2. Goal", min: 1 },
  { id: "listen", label: "3. Listen", min: 4 },
  { id: "see", label: "4. See", min: 4 },
  { id: "understand", label: "5. Understand", min: 3 },
  { id: "practise", label: "6. Practise", min: 6 },
  { id: "speak", label: "7. Speak", min: 4 },
  { id: "exam", label: "8. Exam", min: 5 },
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
  const [practiceFeedback, setPracticeFeedback] = useState<string | null>(null);

  // Speaking step state
  const [speakIdx, setSpeakIdx] = useState(0);
  const [speakingCompleted, setSpeakingCompleted] = useState(false);

  const currentStep = STEPS[stepIndex];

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
      {/* Step progress bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              {lesson.level} · Stage {lesson.stageNumber} · Lesson{" "}
              {lesson.lessonNumber}
            </p>
            <h1 className="text-xl font-bold text-slate-900">{lesson.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              Name:
              <input
                type="text"
                value={progress.learnerName}
                onChange={(e) =>
                  onUpdateProgress({ ...progress, learnerName: e.target.value })
                }
                className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowEnglish((s) => !s)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              EN Subtitles: {showEnglish ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          {STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold transition ${
                idx === stepIndex
                  ? "bg-teal-700 text-white"
                  : idx < stepIndex
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <div>{s.label}</div>
              <div className="opacity-75">{s.min}m</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main layout: Sana stage + Step workspace */}
      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <aside className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <SanaAvatar
            state={sanaState}
            viseme={viseme}
            caption={
              currentStep.id === "goal"
                ? lesson.canDoGoal
                : `Sana (${lesson.sanaMix.en}% EN / ${lesson.sanaMix.de}% DE)`
            }
          />
          <button
            type="button"
            onClick={() => playSanaAudio(lesson.sanaIntroDe, "de")}
            className="mt-4 w-full rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
          >
            Hear Sana&apos;s Greeting
          </button>
        </aside>

        <section className="space-y-4">
          {/* 1. Warm-up */}
          {currentStep.id === "warmup" && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900">
                1. Warm-up: 3 Quick Review Questions
              </h2>
              <p className="text-sm text-slate-600">
                Spaced repetition keeps earlier phrases fresh before learning
                something new.
              </p>
              <div className="space-y-3">
                {warmupCards.map((card) => (
                  <div
                    key={card.itemId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <div>
                      <p className="text-base font-bold text-slate-900">
                        {card.german}
                      </p>
                      {showEnglish ? (
                        <p className="text-xs text-slate-600">{card.english}</p>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => playSanaAudio(card.german, "de")}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        Hear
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
                        className={`rounded-lg px-3 py-1 text-xs font-bold ${
                          warmupDone[card.itemId]
                            ? "bg-emerald-600 text-white"
                            : "bg-teal-700 text-white hover:bg-teal-800"
                        }`}
                      >
                        {warmupDone[card.itemId] ? "Reviewed ✓" : "I know this"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={goNextStep}
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                Next: Today&apos;s Goal →
              </button>
            </div>
          )}

          {/* 2. Goal */}
          {currentStep.id === "goal" && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wide text-teal-700">
                2. One Small Goal
              </p>
              <h2 className="text-2xl font-bold text-slate-900">
                {lesson.canDoGoal}
              </h2>
              <div className="rounded-xl bg-teal-50 p-4">
                <p className="text-base font-bold text-teal-950">
                  {lesson.sanaIntroDe}
                </p>
                {showEnglish ? (
                  <p className="mt-1 text-sm text-teal-800">
                    {lesson.sanaIntroEn}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => playSanaAudio(lesson.sanaIntroDe, "de")}
                  className="rounded-xl border border-teal-300 bg-white px-4 py-2 text-sm font-semibold text-teal-800"
                >
                  Listen to Sana
                </button>
                <button
                  type="button"
                  onClick={goNextStep}
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800"
                >
                  Start Listening →
                </button>
              </div>
            </div>
          )}

          {/* 3. Listen + Sound Lab */}
          {currentStep.id === "listen" && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900">
                3. Listen: Slow & Natural Speed
              </h2>
              <div className="space-y-2.5">
                {lesson.phrases.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"
                  >
                    <div>
                      <p className="text-base font-bold text-slate-900">
                        {p.german}
                      </p>
                      {showEnglish ? (
                        <p className="text-xs text-slate-600">{p.english}</p>
                      ) : null}
                      <p className="mt-0.5 text-[11px] text-teal-700">
                        Tip: {p.soundTip}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => playSanaAudio(p.german, "de", 0.72)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        0.75× Slow
                      </button>
                      <button
                        type="button"
                        onClick={() => playSanaAudio(p.german, "de", 1.0)}
                        className="rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800"
                      >
                        1.0× Natural
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Sound lab */}
              <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                <p className="text-sm font-bold text-indigo-950">
                  {lesson.soundLab.title}
                </p>
                <p className="text-xs text-indigo-800">
                  {lesson.soundLab.ruleShort}
                </p>
                {lesson.soundLab.items.map((sl) => (
                  <div
                    key={sl.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3"
                  >
                    <span className="text-xs font-semibold text-slate-800">
                      {sl.prompt}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => playSanaAudio(sl.audioText, "de", 0.8)}
                        className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold"
                      >
                        Play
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
                          className="rounded bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-700"
                        >
                          {choice}
                        </button>
                      ))}
                      {soundLabAnswers[sl.id] !== undefined ? (
                        <span className="text-xs font-bold">
                          {soundLabAnswers[sl.id] ? "✓" : `Hint: ${sl.hint}`}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={goNextStep}
                className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800"
              >
                Next: See & Tap Words →
              </button>
            </div>
          )}

          {/* 4. See */}
          {currentStep.id === "see" && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  4. See: Tap Any Word to Hear & Check Gender
                </h2>
                <p className="text-xs text-slate-600">
                  Nouns are color-coded:{" "}
                  <span className="font-bold text-blue-700">der (blue)</span>,{" "}
                  <span className="font-bold text-red-700">die (red)</span>,{" "}
                  <span className="font-bold text-emerald-700">das (green)</span>.
                </p>
              </div>
              <div className="space-y-4">
                {lesson.phrases.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <GenderColoredText
                      tokens={p.tokens}
                      onTapWord={(tok) => {
                        handleSanaState("pointing", "rest");
                        playSanaAudio(tok.text, "de", 0.9);
                      }}
                    />
                    {showEnglish ? (
                      <p className="mt-2 text-xs text-slate-600">
                        Full phrase: {p.english}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={goNextStep}
                className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800"
              >
                Next: Understand the Rule →
              </button>
            </div>
          )}

          {/* 5. Understand */}
          {currentStep.id === "understand" && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wide text-teal-700">
                5. Understand (Under 60 Words)
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                {lesson.understandTip.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-700">
                {lesson.understandTip.explanation}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {lesson.understandTip.examples.map((ex) => (
                  <div
                    key={ex.de}
                    className="rounded-xl border border-teal-200 bg-teal-50 p-3"
                  >
                    <p className="font-bold text-teal-950">{ex.de}</p>
                    <p className="text-xs text-teal-800">{ex.en}</p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={goNextStep}
                className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800"
              >
                Next: Interactive Practice →
              </button>
            </div>
          )}

          {/* 6. Practise */}
          {currentStep.id === "practise" && currentPractice && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  6. Practise ({practiceIdx + 1}/
                  {lesson.practiceQuestions.length})
                </h2>
              </div>
              <p className="text-base font-semibold text-slate-900">
                {currentPractice.promptEn}
              </p>
              {currentPractice.promptDe ? (
                <p className="text-lg font-bold text-teal-800">
                  {currentPractice.promptDe}
                </p>
              ) : null}

              {currentPractice.audioText ? (
                <button
                  type="button"
                  onClick={() =>
                    playSanaAudio(currentPractice.audioText!, "de", 0.9)
                  }
                  className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800"
                >
                  Play Audio
                </button>
              ) : null}

              {currentPractice.options ? (
                <div className="grid gap-2 sm:grid-cols-3">
                  {currentPractice.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const ok = opt === currentPractice.correctAnswer;
                        handleSanaState(ok ? "happy" : "try_again", "rest");
                        setPracticeFeedback(
                          ok
                            ? "Richtig! Sehr gut!"
                            : `Not quite — expected "${currentPractice.correctAnswer}".`,
                        );
                      }}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:border-teal-600 hover:bg-teal-50"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ) : null}

              {currentPractice.kind === "fill_gap" ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={gapInput}
                      onChange={(e) => setGapInput(e.target.value)}
                      placeholder="Type the missing word…"
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                        setPracticeFeedback(
                          ok
                            ? "Richtig! Great spelling with ß!"
                            : `Expected "${currentPractice.correctAnswer}".`,
                        );
                      }}
                      className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white"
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
                  <div className="min-h-11 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-2.5 text-sm font-bold text-teal-900">
                    {builtTiles.length > 0
                      ? builtTiles.join(" ")
                      : "Tap words below in order…"}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {currentPractice.tiles.map((tile) => (
                      <button
                        key={tile}
                        type="button"
                        onClick={() =>
                          setBuiltTiles((b) =>
                            b.includes(tile) ? b : [...b, tile],
                          )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-teal-50"
                      >
                        {tile}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setBuiltTiles([])}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ok =
                          builtTiles.join(" ") ===
                          currentPractice.correctAnswer;
                        handleSanaState(ok ? "happy" : "try_again", "rest");
                        setPracticeFeedback(
                          ok
                            ? "Perfekt! Verb is in position 2!"
                            : `Try: "${currentPractice.correctAnswer}"`,
                        );
                      }}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Check Order
                    </button>
                  </div>
                </div>
              ) : null}

              {practiceFeedback ? (
                <div className="flex items-center justify-between rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-900">
                  <span>{practiceFeedback}</span>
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
                    className="rounded-lg bg-teal-700 px-3 py-1 text-xs font-bold text-white"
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
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>
                      7. Speak with Sana · Turn {speakIdx + 1} of{" "}
                      {lesson.speakingTurns.length} (
                      {currentSpeakTurn.stage.toUpperCase()})
                    </span>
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
                <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                  <h2 className="text-lg font-bold text-emerald-950">
                    Great speaking session! Ready for the 5-minute Lesson Exam?
                  </h2>
                  <p className="text-sm text-emerald-800">
                    Score at least 80% overall and 70% on speaking to unlock the
                    next lesson.
                  </p>
                  <button
                    type="button"
                    onClick={goNextStep}
                    className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white"
                  >
                    Start Lesson Exam →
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
