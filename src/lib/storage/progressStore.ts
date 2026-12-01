import { createInitialCard } from "@/lib/srs/fsrs";
import type { CefrLevel, SrsCard, UserProgress } from "@/lib/types/curriculum";

const STORAGE_KEY = "german_with_sana_progress_v1";

export function createDefaultProgress(): UserProgress {
  const today = new Date().toISOString().slice(0, 10);
  const seedItems: Array<{
    itemId: string;
    german: string;
    english: string;
    ipa: string;
    grammarTag: string;
  }> = [
    {
      itemId: "A1.S01.L01.P01",
      german: "Hallo!",
      english: "Hello!",
      ipa: "/ˈhaloː/",
      grammarTag: "greeting",
    },
    {
      itemId: "A1.S01.L01.P05",
      german: "Ich heiße …",
      english: "My name is …",
      ipa: "/ɪç ˈhaɪ̯sə/",
      grammarTag: "heißen_1sg",
    },
    {
      itemId: "A1.S01.L01.P07",
      german: "Tschüss!",
      english: "Bye!",
      ipa: "/tʃʏs/",
      grammarTag: "farewell",
    },
  ];

  const srsDeck: Record<string, SrsCard> = {};
  for (const item of seedItems) {
    srsDeck[item.itemId] = createInitialCard(item);
  }

  return {
    learnerName: "Mia",
    currentLevel: "A1",
    xp: 0,
    streakDays: 1,
    lastActiveDate: today,
    englishSupportPct: 70,
    speechRate: 0.95,
    subtitlesEnabled: true,
    quietMode: false,
    completedLessons: {},
    pendingSpeakingQueue: [],
    srsDeck,
  };
}

export function loadProgress(): UserProgress {
  if (typeof window === "undefined") return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...createDefaultProgress(),
      ...parsed,
      srsDeck: parsed.srsDeck ?? createDefaultProgress().srsDeck,
      completedLessons: parsed.completedLessons ?? {},
      pendingSpeakingQueue: parsed.pendingSpeakingQueue ?? [],
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === "undefined") return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const updated: UserProgress = {
      ...progress,
      lastActiveDate: today,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota failures
  }
}

export function applyPlacementLevel(
  progress: UserProgress,
  level: CefrLevel,
): UserProgress {
  const defaultEnMix: Record<CefrLevel, number> = {
    A1: 70,
    A2: 50,
    B1: 25,
    B2: 10,
  };
  return {
    ...progress,
    currentLevel: level,
    englishSupportPct: defaultEnMix[level],
  };
}
