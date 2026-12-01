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
  onCompleteTurn: (result: { passed: boolean; score: number; markWeak: boolean }) => void;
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
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
            Attempt {attempt} of 3
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900">{promptDe}</p>
          <p className="text-sm text-slate-600">{promptEn}</p>
        </div>
        <button
          type="button"
          onClick={() => playSanaLine(promptDe, "de")}
          className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
        >
          Hear Sana
        </button>
      </div>

      {/* Microphone controls */}
      {!quietMode && speechSupported ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
          <button
            type="button"
            onClick={isListening ? stopMic : startMic}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-xs transition ${
              isListening
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-teal-700 hover:bg-teal-800"
            }`}
          >
            {isListening ? "Stop Listening" : "Speak German Now"}
          </button>

          <div className="flex flex-1 items-center gap-2">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-emerald-500 transition-all duration-75"
                style={{ width: `${micLevel}%` }}
              />
            </div>
            <span className="text-xs font-medium text-slate-500">
              {isListening ? "Mic active" : "Ready"}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {quietMode
            ? "Quiet Mode is active — practise by typing below or defer speaking."
            : "Live SpeechRecognition is unavailable in this browser — type your response below."}
        </div>
      )}

      {/* Typed practice / fallback */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Or type what you said in German…"
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleEvaluate(typedInput, 0.85)}
            disabled={!typedInput.trim()}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            Check
          </button>
        </div>
        <UmlautKeyboard onInsert={(ch) => setTypedInput((prev) => prev + ch)} />
      </div>

      {statusNote ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-medium text-sky-900">
          {statusNote} (Does not count against your attempts.)
        </div>
      ) : null}

      {evaluation ? (
        <div
          className={`space-y-2 rounded-xl border p-4 ${
            evaluation.passed
              ? "border-emerald-300 bg-emerald-50"
              : "border-orange-300 bg-orange-50"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-900">
              {evaluation.feedbackTitle}
            </p>
            <div className="flex gap-2 text-[11px] font-semibold">
              <span className="rounded bg-white px-2 py-0.5 text-slate-700">
                Meaning: {evaluation.contentScore}%
              </span>
              <span className="rounded bg-white px-2 py-0.5 text-slate-700">
                Clarity: {evaluation.pronunciationScore}%
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-700">{evaluation.feedbackBody}</p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleAdvanceOrRetry}
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              {evaluation.passed
                ? "Continue"
                : attempt >= 3
                  ? "Save as Weak & Move On"
                  : "Try Again"}
            </button>
            {!evaluation.passed ? (
              <button
                type="button"
                onClick={() => {
                  setEvaluation(null);
                  setStatusNote("Mic reset — this retry won't count as a miss.");
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                My mic wasn&apos;t heard clearly
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
