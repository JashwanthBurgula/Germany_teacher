export type CefrLevel = "A1" | "A2" | "B1" | "B2";

export type SanaAnimationState =
  | "idle"
  | "talking"
  | "listening"
  | "thinking"
  | "happy"
  | "try_again"
  | "celebrating"
  | "pointing";

export type GenderTag = "der" | "die" | "das" | "pl" | null;

export type LessonStepId =
  | "warmup"
  | "goal"
  | "listen"
  | "see"
  | "understand"
  | "practise"
  | "speak"
  | "exam";

export interface WordToken {
  text: string;
  meaning: string;
  ipa?: string;
  gender?: GenderTag;
}

export interface PhraseItem {
  id: string;
  german: string;
  english: string;
  soundTip: string;
  ipa: string;
  grammarTag: string;
  tokens: WordToken[];
  timeOfDayHint?: "morning" | "day" | "evening" | "any";
}

export interface SoundLabItem {
  id: string;
  prompt: string;
  audioText: string;
  targetSound: "ei" | "ie";
  hint: string;
}

export interface PracticeQuestion {
  id: string;
  kind: "listening_choice" | "match_time" | "fill_gap" | "word_order";
  promptEn: string;
  promptDe?: string;
  audioText?: string;
  options?: string[];
  tiles?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  grammarTag: string;
}

export interface SpeakingTurn {
  id: string;
  stage: "repeat" | "answer" | "roleplay";
  sanaPromptDe: string;
  sanaPromptEn: string;
  acceptedPatterns: string[];
  pronunciationTarget: string;
  hintEn: string;
  grammarTag: string;
}

export interface ExamQuestion {
  id: string;
  skill: "listening" | "reading" | "typing" | "speaking";
  promptEn: string;
  promptDe?: string;
  audioText?: string;
  options?: string[];
  correctAnswer: string;
  acceptedPatterns: string[];
  grammarTag: string;
  phonemeTip: string;
}

export interface LessonData {
  id: string;
  level: CefrLevel;
  stageNumber: number;
  lessonNumber: number;
  title: string;
  canDoGoal: string;
  sanaIntroDe: string;
  sanaIntroEn: string;
  sanaMix: { en: number; de: number };
  phrases: PhraseItem[];
  soundLab: {
    title: string;
    ruleShort: string;
    items: SoundLabItem[];
  };
  understandTip: {
    title: string;
    explanation: string;
    examples: { de: string; en: string }[];
  };
  practiceQuestions: PracticeQuestion[];
  speakingTurns: SpeakingTurn[];
  examPool: ExamQuestion[];
}

export interface StageBlueprint {
  id: string;
  level: CefrLevel;
  stageNumber: number;
  title: string;
  lessonCount: number;
  keyLanguage: string;
  speakingMission: string;
}

export interface LevelBlueprint {
  level: CefrLevel;
  name: string;
  canDoSummary: string;
  stagesCount: number;
  lessonsCount: number;
  estimatedHours: string;
  sanaLanguageMix: string;
  pronunciationThreshold: number;
  vocabTarget: string;
  stages: StageBlueprint[];
}

export interface SrsCard {
  itemId: string;
  german: string;
  english: string;
  ipa?: string;
  grammarTag: string;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  isWeak: boolean;
  dueAt: string;
  lastReviewedAt?: string;
}

export interface UserProgress {
  learnerName: string;
  currentLevel: CefrLevel;
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  englishSupportPct: number;
  speechRate: number;
  subtitlesEnabled: boolean;
  quietMode: boolean;
  completedLessons: Record<
    string,
    {
      scorePct: number;
      speakingPct: number;
      stars: number;
      completedAt: string;
    }
  >;
  pendingSpeakingQueue: string[];
  srsDeck: Record<string, SrsCard>;
}
