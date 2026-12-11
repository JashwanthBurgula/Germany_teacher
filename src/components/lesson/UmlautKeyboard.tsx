"use client";

import React from "react";

interface UmlautKeyboardProps {
  onInsert: (char: string) => void;
}

const GERMAN_KEYS = [
  { char: "ä", hint: "eh" },
  { char: "ö", hint: "er" },
  { char: "ü", hint: "oo" },
  { char: "ß", hint: "ss" },
  { char: "Ä", hint: "" },
  { char: "Ö", hint: "" },
  { char: "Ü", hint: "" },
];

export function UmlautKeyboard({ onInsert }: UmlautKeyboardProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2"
      aria-label="German special character keys"
    >
      <span className="text-xs font-semibold text-stone-500">
        Tap German letters:
      </span>
      <div className="flex flex-wrap gap-1.5">
        {GERMAN_KEYS.map(({ char }) => (
          <button
            key={char}
            type="button"
            onClick={() => onInsert(char)}
            className="min-w-[2.4rem] rounded-xl border border-stone-300 border-b-2 bg-white px-2.5 py-1.5 text-sm font-bold text-stone-900 shadow-2xs transition hover:border-teal-600 hover:bg-teal-50 active:translate-y-0.5"
          >
            {char}
          </button>
        ))}
      </div>
    </div>
  );
}
