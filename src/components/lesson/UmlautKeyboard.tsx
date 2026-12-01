"use client";

import React from "react";

interface UmlautKeyboardProps {
  onInsert: (char: string) => void;
}

const GERMAN_KEYS = ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"];

export function UmlautKeyboard({ onInsert }: UmlautKeyboardProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      aria-label="German special character keys"
    >
      <span className="mr-1 text-xs font-medium text-slate-500">
        German keys:
      </span>
      {GERMAN_KEYS.map((ch) => (
        <button
          key={ch}
          type="button"
          onClick={() => onInsert(ch)}
          className="min-w-[2.1rem] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-teal-600 hover:bg-teal-50 active:scale-95"
        >
          {ch}
        </button>
      ))}
    </div>
  );
}
