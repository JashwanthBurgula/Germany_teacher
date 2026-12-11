"use client";

import React, { useState } from "react";
import type { GenderTag, WordToken } from "@/lib/types/curriculum";

interface GenderColoredTextProps {
  tokens: WordToken[];
  onTapWord: (token: WordToken) => void;
}

const GENDER_STYLES: Record<Exclude<GenderTag, null>, string> = {
  der: "border-blue-300 bg-blue-50 text-blue-900 hover:bg-blue-100",
  die: "border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100",
  das: "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
  pl: "border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100",
};

const GENDER_LABEL: Record<Exclude<GenderTag, null>, string> = {
  der: "der · Masculine noun",
  die: "die · Feminine noun",
  das: "das · Neutral noun",
  pl: "Plural",
};

export function GenderColoredText({
  tokens,
  onTapWord,
}: GenderColoredTextProps) {
  const [selectedToken, setSelectedToken] = useState<WordToken | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {tokens.map((token, idx) => {
          const isSelected = selectedToken?.text === token.text;
          const style = token.gender
            ? GENDER_STYLES[token.gender]
            : "border-stone-200 bg-white text-stone-900 hover:border-teal-400 hover:bg-teal-50/40";
          return (
            <button
              key={`${token.text}-${idx}`}
              type="button"
              onClick={() => {
                setSelectedToken(token);
                onTapWord(token);
              }}
              className={`rounded-2xl border-2 border-b-4 px-4 py-2 text-lg font-bold transition active:translate-y-0.5 ${style} ${
                isSelected ? "ring-2 ring-teal-500/40" : ""
              }`}
            >
              🔊 {token.text}
            </button>
          );
        })}
      </div>

      {selectedToken ? (
        <div className="animate-fade-up flex flex-wrap items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2 text-xs text-stone-800">
          <span className="text-sm font-extrabold text-teal-950">
            {selectedToken.text}
          </span>
          <span className="text-stone-400">means</span>
          <span className="font-bold text-stone-900">
            &ldquo;{selectedToken.meaning}&rdquo;
          </span>
          {selectedToken.ipa ? (
            <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-stone-600">
              {selectedToken.ipa}
            </span>
          ) : null}
          {selectedToken.gender ? (
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-stone-700">
              {GENDER_LABEL[selectedToken.gender]}
            </span>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-stone-400">
          👆 Tap any German word above to hear it and see its meaning
        </p>
      )}
    </div>
  );
}
