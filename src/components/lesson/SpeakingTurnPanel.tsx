"use client";

import React, { useEffect, useRef, useState } from "react";
import { UmlautKeyboard } from "@/components/lesson/UmlautKeyboard";
import {
  evaluateGermanResponse,
  type EvaluationResult,
} from "@/lib/speech/germanEvaluator";
import {
  isSpeechRecognitionSupported,
  speakText,
  startGermanRecognition,
  type RecognitionHandle,
  type VisemeShape,
} from "@/lib/speech/speechProvider";
import type { CefrLevel, SanaAnimationState } from "@/lib/types/curriculum";

interface SpeakingTurnPanelProps {
  promptDe: string;
  promptEn: string;
  acceptedPatterns: string[];
  phonemeTip?: string;
  learnerName: string;
  level: CefrLevel;
  speechRate: number;
  quietMode: boolean;
  onSanaStateChange: (state: SanaAnimationState, viseme?: VisemeShape) => void;
  onCompleteTurn: (result: {
    passed: boolean;
    score: number;
    markWeak: boolean;
  }) => void;
}

export function SpeakingTurnPanel({
  promptDe,
  promptEn,
  acceptedPatterns,
  phonemeTip,
  learnerName,
  level,
  speechRate,
  quietMode,
  onSanaStateChange,
  onCompleteTurn,
}: SpeakingTurnPanelProps) {
  const [isListening, setIsListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [attempt, setAttempt] = useState(1);
  const [typedInput, setTypedInput] = useState("");
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recHandleRef = useRef<RecognitionHandle | null>(null);

  useEffect(() => {
    setSpeechSupported(isSpeechRecognitionSupported());
    setAttempt(1);
    setTypedInput("");
    setStatusNote(null);
    setEvaluation(null);
    return () => {
      recHandleRef.current?.stop();
    };
  }, [promptDe, promptEn]);

  const playSanaLine = (text: string, lang: "de" | "en", rate = speechRate) => {
    speakText(text, lang, rate, {
      onStart: () => onSanaStateChange("talking", "A"),
      onViseme: (v) => onSanaStateChange("talking", v),
      onEnd: () => onSanaStateChange("idle", "rest"),
    });
  };

  const handleEvaluate = (input: string, confidence = 0.85) => {
    onSanaStateChange("thinking", "rest");
    const result = evaluateGermanResponse({
      learnerInput: input,
      acceptedPatterns,
      learnerName,
      level,
      asrConfidence: confidence,
      attemptNumber: attempt,
      phonemeTip,
    });
    setEvaluation(result);

    if (result.passed) {
      onSanaStateChange("celebrating", "rest");
      playSanaLine(result.feedbackTitle, "de");
      return;
    }

    onSanaStateChange("try_again", "rest");
    if (attempt === 2) {
      playSanaLine(result.modelAnswer, "de", 0.75);
    } else {
      playSanaLine(result.feedbackTitle, "de");
    }
  };

  const startMic = () => {
    setStatusNote(null);
    setEvaluation(null);
    setIsListening(true);
    onSanaStateChange("listening", "rest");

    recHandleRef.current = startGermanRecognition({
      onLevel: (rms) => setMicLevel(Math.min(100, Math.round(rms * 420))),
      onTranscript: (transcript, confidence) => {
        setIsListening(false);
        setMicLevel(0);
        setTypedInput(transcript);
        handleEvaluate(transcript, confidence);
      },
      onNoSpeech: (reason) => {
        setIsListening(false);
        setMicLevel(0);
        onSanaStateChange("idle", "rest");
        setStatusNote(reason);
      },
      onEnd: () => {
        setIsListening(false);
        setMicLevel(0);
      },
    });
  };

  const stopMic = () => {
    recHandleRef.current?.stop();
    setIsListening(false);
    setMicLevel(0);
  };

  const handleAdvanceOrRetry = () => {
    if (!evaluation) return;
    if (evaluation.passed) {
      onCompleteTurn({
        passed: true,
        score: evaluation.pronunciationScore,
        markWeak: false,
      });
      return;
    }
    if (attempt >= 3) {
      onCompleteTurn({
        passed: false,
        score: evaluation.pronunciationScore,
        markWeak: true,
      });
      return;
    }
    setAttempt((a) => a + 1);
    setEvaluation(null);
    setTypedInput("");
  };

  return (
    <div className="space-y-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
      {/* Prompt card */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-teal-50/70 p-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-teal-800 shadow-2xs">
              Try {attempt} of 3
            </span>
            <span className="text-xs font-medium text-stone-500">
              Listen first, then speak in German
            </span>
          </div>
          <p className="pt-1 text-xl font-extrabold text-stone-900">
            {promptDe}
          </p>
          <p className="text-sm font-medium text-stone-600">{promptEn}</p>
        </div>

        <button
          type="button"
          onClick={() => playSanaLine(promptDe, "de")}
          className="rounded-xl border border-teal-300 border-b-2 bg-white px-3.5 py-2 text-xs font-bold text-teal-900 shadow-2xs hover:bg-teal-50 active:translate-y-0.5"
        >
          🔊 Hear Sana
        </button>
      </div>

      {/* Big Friendly Microphone CTA */}
      {!quietMode && speechSupported ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-5">
          <button
            type="button"
            onClick={isListening ? stopMic : startMic}
            className={`flex items-center gap-2.5 rounded-2xl border-b-4 px-7 py-3.5 text-base font-extrabold text-white shadow-sm transition active:translate-y-0.5 ${
              isListening
                ? "animate-pulse border-rose-800 bg-rose-600 hover:bg-rose-700"
                : "border-[#083c41] bg-[#0d5c63] hover:bg-[#09454a]"
            }`}
          >
            <span>{isListening ? "⏹️" : "🎙️"}</span>
            <span>
              {isListening ? "Tap to Finish Speaking" : "Tap & Speak German"}
            </span>
          </button>

          <div className="flex w-full max-w-xs items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-75"
                style={{ width: `${micLevel}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-stone-500">
              {isListening ? "Hearing you…" : "Mic ready"}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          {quietMode
            ? "🤫 Quiet Mode is on — type your German answer below instead of speaking out loud."
            : "Your browser doesn't support live mic speech recognition — type your German answer below to practise with Sana."}
        </div>
      )}

      {/* Typed practice / fallback */}
      <div className="space-y-2.5">
        <label className="block text-xs font-semibold text-stone-500">
          Prefer typing, or want to edit what Sana heard?
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Type your German reply here…"
            className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-900 focus:border-[#0d5c63] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleEvaluate(typedInput, 0.85)}
            disabled={!typedInput.trim()}
            className="rounded-xl border-b-2 border-stone-950 bg-stone-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-stone-900 disabled:opacity-40"
          >
            Check
          </button>
        </div>
        <UmlautKeyboard onInsert={(ch) => setTypedInput((prev) => prev + ch)} />
      </div>

      {statusNote ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-sky-900">
          ℹ️ {statusNote} (This doesn&apos;t count as a mistake.)
        </div>
      ) : null}

      {evaluation ? (
        <div
          className={`animate-fade-up space-y-3 rounded-2xl border-2 p-4 ${
            evaluation.passed
              ? "border-emerald-300 bg-emerald-50"
              : "border-orange-300 bg-orange-50"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-base font-extrabold text-stone-900">
              {evaluation.passed ? "✅ " : "💡 "}
              {evaluation.feedbackTitle}
            </p>
            <div className="flex gap-2 text-xs font-bold">
              <span className="rounded-full bg-white px-3 py-1 text-stone-700 shadow-2xs">
                Meaning: {evaluation.contentScore}%
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-stone-700 shadow-2xs">
                Clarity: {evaluation.pronunciationScore}%
              </span>
            </div>
          </div>

          <p className="text-sm font-medium text-stone-700">
            {evaluation.feedbackBody}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleAdvanceOrRetry}
              className="rounded-xl border-b-2 border-stone-950 bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800"
            >
              {evaluation.passed
                ? "Next →"
                : attempt >= 3
                  ? "Save for Tomorrow's Review & Continue →"
                  : "Try Again"}
            </button>
            {!evaluation.passed ? (
              <button
                type="button"
                onClick={() => {
                  setEvaluation(null);
                  setStatusNote("Mic reset — try speaking again cleanly.");
                }}
                className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
              >
                My mic didn&apos;t hear me properly
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
