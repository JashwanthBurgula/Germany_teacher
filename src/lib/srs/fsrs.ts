import type { SrsCard } from "@/lib/types/curriculum";

export type FsrsRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

/**
 * First-party implementation of FSRS-4.5 core memory stability & retrievability math.
 * Replaces static 1/3/7/14/30 day buckets so learners avoid review pileups past 300+ words.
 */
const DEFAULT_WEIGHTS = [
  0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05,
  0.34, 1.26, 0.29, 2.61,
];

const TARGET_RETENTION = 0.9;
const DECAY_FACTOR = -0.5;
const FACTOR = Math.pow(TARGET_RETENTION, 1 / DECAY_FACTOR) - 1;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createInitialCard(params: {
  itemId: string;
  german: string;
  english: string;
  ipa?: string;
  grammarTag: string;
  now?: Date;
}): SrsCard {
  const now = params.now ?? new Date();
  return {
    itemId: params.itemId,
    german: params.german,
    english: params.english,
    ipa: params.ipa,
    grammarTag: params.grammarTag,
    stability: 0,
    difficulty: 5,
    reps: 0,
    lapses: 0,
    isWeak: false,
    dueAt: now.toISOString(),
  };
}

export function computeRetrievability(card: SrsCard, now = new Date()): number {
  if (!card.lastReviewedAt || card.stability <= 0) return 0;
  const elapsedDays = Math.max(
    0,
    (now.getTime() - new Date(card.lastReviewedAt).getTime()) / 86_400_000,
  );
  return Math.pow(1 + (FACTOR * elapsedDays) / card.stability, DECAY_FACTOR);
}

export function scheduleFsrsReview(
  card: SrsCard,
  rating: FsrsRating,
  now = new Date(),
): SrsCard {
  const w = DEFAULT_WEIGHTS;
  const isNew = card.reps === 0;

  let nextDifficulty: number;
  let nextStability: number;
  let lapses = card.lapses;

  if (isNew) {
    nextDifficulty = clamp(w[4] - (rating - 3) * w[5], 1, 10);
    nextStability = Math.max(0.2, w[rating - 1]);
  } else {
    const r = computeRetrievability(card, now);
    nextDifficulty = clamp(
      card.difficulty - w[6] * (rating - 3),
      1,
      10,
    );
    // Mean reversion toward w[4]
    nextDifficulty = clamp(w[7] * w[4] + (1 - w[7]) * nextDifficulty, 1, 10);

    if (rating === 1) {
      lapses += 1;
      nextStability = Math.max(
        0.2,
        w[11] *
          Math.pow(nextDifficulty, -w[12]) *
          (Math.pow(card.stability + 1, w[13]) - 1) *
          Math.exp(w[14] * (1 - r)),
      );
    } else {
      const hardPenalty = rating === 2 ? w[15] : 1;
      const easyBonus = rating === 4 ? w[16] : 1;
      nextStability =
        card.stability *
        (1 +
          Math.exp(w[8]) *
            (11 - nextDifficulty) *
            Math.pow(card.stability, -w[9]) *
            (Math.exp((1 - r) * w[10]) - 1) *
            hardPenalty *
            easyBonus);
    }
  }

  const intervalDays =
    rating === 1
      ? 1
      : Math.max(1, Math.round((nextStability / FACTOR) * (Math.pow(TARGET_RETENTION, 1 / DECAY_FACTOR) - 1)));

  const dueAt = new Date(now.getTime() + intervalDays * 86_400_000).toISOString();

  return {
    ...card,
    stability: Number(nextStability.toFixed(2)),
    difficulty: Number(nextDifficulty.toFixed(2)),
    reps: card.reps + 1,
    lapses,
    isWeak: rating === 1,
    lastReviewedAt: now.toISOString(),
    dueAt,
  };
}

export function getDueReviewQueue(
  deck: Record<string, SrsCard>,
  limit = 12,
  now = new Date(),
): SrsCard[] {
  const nowMs = now.getTime();
  return Object.values(deck)
    .filter((card) => new Date(card.dueAt).getTime() <= nowMs || card.isWeak)
    .sort((a, b) => {
      if (a.isWeak !== b.isWeak) return a.isWeak ? -1 : 1;
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    })
    .slice(0, limit);
}
