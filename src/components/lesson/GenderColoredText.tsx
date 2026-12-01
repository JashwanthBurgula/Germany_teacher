"use client";

import React, { useState } from "react";
import type { GenderTag, WordToken } from "@/lib/types/curriculum";

interface GenderColoredTextProps {
  tokens: WordToken[];
  onTapWord: (token: WordToken) => void;
}

const GENDER_STYLES: Record<Exclude<GenderTag, null>, string> = {
  der: "border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100",
  die: "border-red-300 bg-red-50 text-red-800 hover:bg-red-100",
  das: "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  pl: "border-purple-300 bg-purple-50 text-purple-800 hover:bg-purple-100",
};

export function GenderColoredText({
  tokens,
  onTapWord,
}: GenderColoredTextProps) {
  const [selectedToken, setSelectedToken] = useState<WordToken | null>(null);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {tokens.map((token, idx) => {
          const style = token.gender
            ? GENDER_STYLES[token.gender]
            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50";
          return (
            <button
              key={`${token.text}-${idx}`}
              type="button"
              onClick={() => {
                setSelectedToken(token);
                onTapWord(token);
              }}
              className={`rounded-xl border px-3 py-1.5 text-base font-semibold transition active:scale-95 ${style}`}
            >
              {token.text}
            </button>
          );
        })}
      </div>

      {selectedToken ? (
        <div className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1 text-xs text-slate-700">
          <span className="font-bold">{selectedToken.text}</span>
          <span>→ {selectedToken.meaning}</span>
          {selectedToken.ipa ? (
            <span className="font-mono text-slate-500">
              {selectedToken.ipa}
            </span>
          ) : null}
          {selectedToken.gender ? (
            <span className="rounded bg-white px-1.5 py-0.5 font-semibold uppercase text-[10px]">
              {selectedToken.gender}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
