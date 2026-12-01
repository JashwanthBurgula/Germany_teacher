"use client";

import React from "react";
import type { VisemeShape } from "@/lib/speech/speechProvider";
import type { SanaAnimationState } from "@/lib/types/curriculum";

interface SanaAvatarProps {
  state: SanaAnimationState;
  viseme?: VisemeShape;
  caption?: string;
  size?: "sm" | "md" | "lg";
}

const STATE_BADGE: Record<
  SanaAnimationState,
  { label: string; color: string }
> = {
  idle: { label: "Ready", color: "bg-slate-100 text-slate-700" },
  talking: { label: "Speaking", color: "bg-teal-100 text-teal-800" },
  listening: { label: "Listening…", color: "bg-emerald-100 text-emerald-800" },
  thinking: { label: "Checking…", color: "bg-amber-100 text-amber-800" },
  happy: { label: "Sehr gut!", color: "bg-green-100 text-green-800" },
  try_again: { label: "Try again", color: "bg-orange-100 text-orange-800" },
  celebrating: { label: "Perfekt!", color: "bg-indigo-100 text-indigo-800" },
  pointing: { label: "Look here", color: "bg-sky-100 text-sky-800" },
};

function renderMouth(viseme: VisemeShape, state: SanaAnimationState) {
  if (state === "happy" || state === "celebrating") {
    return (
      <path
        d="M88 94 Q100 105 112 94 Z"
        fill="#ffffff"
        stroke="#4a251d"
        strokeWidth="2"
      />
    );
  }
  if (state === "try_again") {
    return (
      <path
        d="M91 97 Q100 93 109 97"
        fill="none"
        stroke="#4a251d"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    );
  }

  switch (viseme) {
    case "A":
      return (
        <ellipse
          cx="100"
          cy="96"
          rx="8"
          ry="6.5"
          fill="#6b2323"
          stroke="#4a251d"
          strokeWidth="1.8"
        />
      );
    case "E":
      return (
        <path
          d="M89 95 Q100 101 111 95 Q100 92 89 95 Z"
          fill="#ffffff"
          stroke="#4a251d"
          strokeWidth="1.8"
        />
      );
    case "I":
      return (
        <rect
          x="90"
          y="94"
          width="20"
          height="4.5"
          rx="2"
          fill="#ffffff"
          stroke="#4a251d"
          strokeWidth="1.6"
        />
      );
    case "O":
    case "U":
      return (
        <ellipse
          cx="100"
          cy="96"
          rx={viseme === "U" ? 4.5 : 6.5}
          ry={viseme === "U" ? 4.5 : 6}
          fill="#6b2323"
          stroke="#4a251d"
          strokeWidth="1.8"
        />
      );
    case "M":
      return (
        <line
          x1="91"
          y1="96"
          x2="109"
          y2="96"
          stroke="#4a251d"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      );
    case "rest":
    default:
      return (
        <path
          d="M90 95 Q100 101 110 95"
          fill="none"
          stroke="#4a251d"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
  }
}

export function SanaAvatar({
  state,
  viseme = "rest",
  caption,
  size = "md",
}: SanaAvatarProps) {
  const badge = STATE_BADGE[state];
  const dims =
    size === "sm"
      ? "w-24 h-24"
      : size === "lg"
        ? "w-44 h-44"
        : "w-32 h-32";

  const isListening = state === "listening";
  const isCelebrating = state === "celebrating";
  const isPointing = state === "pointing";

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={`relative rounded-2xl bg-gradient-to-b from-slate-100 to-slate-200 border border-slate-200 shadow-sm p-2 transition-transform duration-300 ${
          isCelebrating ? "scale-105 ring-4 ring-amber-300/60" : ""
        } ${isListening ? "ring-4 ring-emerald-400/50" : ""}`}
      >
        <svg
          viewBox="0 0 200 200"
          className={dims}
          role="img"
          aria-label={`Sana the German teacher (${badge.label})`}
        >
          {/* Back hair */}
          <path
            d="M55 75 C52 38, 148 38, 145 75 L150 128 C145 135, 130 132, 128 124 L72 124 C70 132, 55 135, 50 128 Z"
            fill="#2b2121"
          />

          {/* Teal Cardigan & Dark Patterned Blouse */}
          <path
            d="M46 196 L56 144 C60 132, 74 128, 86 128 L114 128 C126 128, 140 132, 144 144 L154 196 Z"
            fill="#0f5c64"
          />
          <path d="M84 128 L116 128 L112 196 L88 196 Z" fill="#4e3b32" />
          {/* Leaf motifs on blouse */}
          <circle cx="96" cy="148" r="2.2" fill="#d9a441" />
          <circle cx="105" cy="158" r="2.2" fill="#d9a441" />
          <circle cx="95" cy="170" r="2.2" fill="#d9a441" />
          <circle cx="104" cy="182" r="2.2" fill="#d9a441" />

          {/* Pointing arm when pointing or celebrating */}
          {isPointing || isCelebrating ? (
            <path
              d="M56 150 L24 124 L31 118 L64 139 Z"
              fill="#0f5c64"
            />
          ) : null}
          {(isPointing || isCelebrating) && (
            <circle cx="24" cy="120" r="7" fill="#d98b5f" />
          )}

          {/* Neck */}
          <rect x="89" y="106" width="22" height="26" rx="8" fill="#d98b5f" />

          {/* Face */}
          <ellipse cx="100" cy="78" rx="31" ry="35" fill="#e09468" />

          {/* Blush */}
          <ellipse cx="79" cy="86" rx="5.5" ry="3" fill="#d86c5a" opacity="0.45" />
          <ellipse cx="121" cy="86" rx="5.5" ry="3" fill="#d86c5a" opacity="0.45" />

          {/* Front Hair Swoop */}
          <path
            d="M68 68 C72 42, 128 40, 134 68 C120 55, 86 54, 68 68 Z"
            fill="#2b2121"
          />

          {/* Eyebrows */}
          <path
            d={
              state === "try_again"
                ? "M78 65 Q84 62 91 65"
                : "M78 64 Q84 60 91 63"
            }
            stroke="#2b2121"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={
              state === "try_again"
                ? "M109 65 Q116 62 122 65"
                : "M109 63 Q116 60 122 64"
            }
            stroke="#2b2121"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />

          {/* Eyes */}
          <ellipse cx="85" cy="75" rx="4.5" ry="4" fill="#231919" />
          <ellipse cx="115" cy="75" rx="4.5" ry="4" fill="#231919" />
          <circle cx="86.5" cy="73.5" r="1.4" fill="#ffffff" />
          <circle cx="116.5" cy="73.5" r="1.4" fill="#ffffff" />

          {/* Glasses */}
          <rect
            x="72"
            y="67"
            width="24"
            height="16"
            rx="5"
            fill="none"
            stroke="#262c36"
            strokeWidth="2.6"
          />
          <rect
            x="104"
            y="67"
            width="24"
            height="16"
            rx="5"
            fill="none"
            stroke="#262c36"
            strokeWidth="2.6"
          />
          <line
            x1="96"
            y1="74"
            x2="104"
            y2="74"
            stroke="#262c36"
            strokeWidth="2.6"
          />

          {/* Nose */}
          <path
            d="M100 76 L97 86 L102 87"
            fill="none"
            stroke="#b56c47"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Mouth / Real-time Viseme */}
          {renderMouth(viseme, state)}

          {/* Headset Band + Earcup + Mic Boom */}
          <path
            d="M72 48 C92 32, 132 42, 134 75"
            fill="none"
            stroke="#3d4d58"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <ellipse cx="134" cy="79" rx="6" ry="10" fill="#4e6270" />
          <path
            d="M134 86 Q128 103 108 102"
            fill="none"
            stroke="#33414b"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <ellipse cx="107" cy="102" rx="4.5" ry="3" fill="#222c33" />
        </svg>

        <span
          className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${badge.color}`}
        >
          {badge.label}
        </span>
      </div>

      {caption ? (
        <p className="mt-2 max-w-xs text-center text-xs font-medium text-slate-600">
          {caption}
        </p>
      ) : null}
    </div>
  );
}
