import type { CefrLevel } from "@/lib/types/curriculum";

export interface EvaluationResult {
  passed: boolean;
  contentScore: number;
  grammarScore: number;
  pronunciationScore: number;
  detectedEnglish: boolean;
  feedbackTitle: string;
  feedbackBody: string;
  modelAnswer: string;
  soundTip?: string;
}

const LEVEL_PRONUNCIATION_FLOOR: Record<CefrLevel, number> = {
  A1: 60,
  A2: 65,
  B1: 70,
  B2: 75,
};

const COMMON_ENGLISH_TOKENS = new Set([
  "i",
  "am",
  "my",
  "name",
  "is",
  "hello",
  "hi",
  "good",
  "morning",
  "evening",
  "bye",
  "goodbye",
  "what",
  "your",
  "the",
  "and",
  "yes",
  "no",
]);

export function normalizeGermanText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:"'„“‚‘()]/g, "")
    .replace(/\s+/g, " ");
}

/**
 * Converts German orthography into rough phonetic tokens so minor spelling/STT drift
 * (e.g., "ss" vs "ß", "ae" vs "ä", "heisse" vs "heiße") is scored fairly.
 */
export function toGermanPhoneticKey(input: string): string {
  return normalizeGermanText(input)
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/sch/g, "sh")
    .replace(/tsch/g, "ch")
    .replace(/ei/g, "ai")
    .replace(/ie/g, "ii");
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[m][n];
}

export function stringSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const dist = levenshteinDistance(a, b);
  return Math.max(0, 1 - dist / Math.max(a.length, b.length));
}

export function looksLikeEnglishReply(transcript: string): boolean {
  const words = normalizeGermanText(transcript).split(" ").filter(Boolean);
  if (words.length === 0) return false;
  let englishHits = 0;
  for (const w of words) {
    if (COMMON_ENGLISH_TOKENS.has(w)) englishHits += 1;
  }
  return englishHits / words.length >= 0.5;
}

export function expandPattern(pattern: string, learnerName: string): string {
  const safeName = learnerName.trim() || "Mia";
  return pattern.replace(/\{name\}/gi, safeName);
}

/**
 * Evaluates a learner's spoken or typed German response against accepted patterns.
 * Separates meaning/content accuracy from pronunciation/spelling clarity,
 * and powers Sana's 3-attempt Retry Ladder.
 */
export function evaluateGermanResponse(params: {
  learnerInput: string;
  acceptedPatterns: string[];
  learnerName: string;
  level: CefrLevel;
  asrConfidence?: number;
  attemptNumber?: number;
  phonemeTip?: string;
}): EvaluationResult {
  const {
    learnerInput,
    acceptedPatterns,
    learnerName,
    level,
    asrConfidence = 0.85,
    attemptNumber = 1,
    phonemeTip,
  } = params;

  const cleanInput = normalizeGermanText(learnerInput);
  const expandedTargets = acceptedPatterns.map((p) =>
    expandPattern(p, learnerName),
  );
  const primaryModel = expandedTargets[0] ?? "";

  if (!cleanInput) {
    return {
      passed: false,
      contentScore: 0,
      grammarScore: 0,
      pronunciationScore: 0,
      detectedEnglish: false,
      feedbackTitle: "I couldn't hear anything",
      feedbackBody: "Please try speaking clearly into your microphone.",
      modelAnswer: primaryModel,
    };
  }

  // Detect English L1 fallback (e.g., "I am Mia")
  if (looksLikeEnglishReply(cleanInput)) {
    return {
      passed: false,
      contentScore: 20,
      grammarScore: 0,
      pronunciationScore: 50,
      detectedEnglish: true,
      feedbackTitle: "Nicht ganz — let's switch to German!",
      feedbackBody: `You replied in English. Try saying: "${primaryModel}"`,
      modelAnswer: primaryModel,
      soundTip: phonemeTip,
    };
  }

  let bestExactSim = 0;
  let bestPhoneticSim = 0;
  let bestModel = primaryModel;

  const inputPhon = toGermanPhoneticKey(cleanInput);

  for (const candidate of expandedTargets) {
    const normCand = normalizeGermanText(candidate);
    const exactSim = stringSimilarity(cleanInput, normCand);
    const phonSim = stringSimilarity(inputPhon, toGermanPhoneticKey(normCand));
    if (phonSim > bestPhoneticSim || exactSim > bestExactSim) {
      bestExactSim = Math.max(bestExactSim, exactSim);
      bestPhoneticSim = Math.max(bestPhoneticSim, phonSim);
      bestModel = candidate;
    }
  }

  const contentScore = Math.round(bestPhoneticSim * 100);
  const grammarScore = Math.round(bestExactSim * 100);
  const pronunciationScore = Math.round(
    clampScore(bestPhoneticSim * 70 + asrConfidence * 30),
  );

  const pronFloor = LEVEL_PRONUNCIATION_FLOOR[level];
  const meaningPass = contentScore >= 72;
  const pronPass = pronunciationScore >= pronFloor;

  if (meaningPass && pronPass) {
    const celebrations = [
      "Richtig! Sehr gut!",
      "Perfekt! Wunderbar!",
      "Klasse! That sounded natural!",
    ];
    return {
      passed: true,
      contentScore,
      grammarScore,
      pronunciationScore,
      detectedEnglish: false,
      feedbackTitle: celebrations[attemptNumber % celebrations.length],
      feedbackBody:
        grammarScore < 92
          ? `Great meaning! Watch the exact spelling/ending: "${bestModel}".`
          : `Spot on: "${bestModel}"`,
      modelAnswer: bestModel,
    };
  }

  if (meaningPass && !pronPass) {
    return {
      passed: level === "A1" && pronunciationScore >= 45,
      contentScore,
      grammarScore,
      pronunciationScore,
      detectedEnglish: false,
      feedbackTitle: "Right words — polish the sound!",
      feedbackBody: phonemeTip
        ? `Your meaning is right. Sound tip: ${phonemeTip}`
        : `Your meaning is right. Listen closely to "${bestModel}" and try again.`,
      modelAnswer: bestModel,
      soundTip: phonemeTip,
    };
  }

  // Retry Ladder guidance for failed attempts
  if (attemptNumber === 1) {
    return {
      passed: false,
      contentScore,
      grammarScore,
      pronunciationScore,
      detectedEnglish: false,
      feedbackTitle: "Nicht ganz (Not quite)",
      feedbackBody: `Check the German phrase structure. Hint: start with "${bestModel.split(" ")[0]}…"`,
      modelAnswer: bestModel,
      soundTip: phonemeTip,
    };
  }

  if (attemptNumber === 2) {
    return {
      passed: false,
      contentScore,
      grammarScore,
      pronunciationScore,
      detectedEnglish: false,
      feedbackTitle: "Listen and repeat slowly",
      feedbackBody: `Say this slowly after Sana: "${bestModel}"`,
      modelAnswer: bestModel,
      soundTip: phonemeTip,
    };
  }

  return {
    passed: false,
    contentScore,
    grammarScore,
    pronunciationScore,
    detectedEnglish: false,
    feedbackTitle: "Let's save this for tomorrow's review",
    feedbackBody: `The model answer is "${bestModel}". I've added it to your review deck so it sticks!`,
    modelAnswer: bestModel,
    soundTip: phonemeTip,
  };
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}
