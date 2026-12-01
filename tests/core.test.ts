import assert from "node:assert/strict";
import test from "node:test";
import { LESSON_A1_S01_L01 } from "../src/data/curriculum/a1-s01-l01.ts";
import { CURRICULUM_ROADMAP } from "../src/data/curriculum/roadmap.ts";
import { evaluateGermanResponse } from "../src/lib/speech/germanEvaluator.ts";
import {
  createInitialCard,
  getDueReviewQueue,
  scheduleFsrsReview,
} from "../src/lib/srs/fsrs.ts";

test("evaluateGermanResponse accepts valid German variants and rejects English L1", () => {
  const pass = evaluateGermanResponse({
    learnerInput: "Ich heiße Mia",
    acceptedPatterns: ["Ich heiße {name}", "Mein Name ist {name}"],
    learnerName: "Mia",
    level: "A1",
    asrConfidence: 0.9,
  });
  assert.equal(pass.passed, true);
  assert.equal(pass.detectedEnglish, false);

  const eng = evaluateGermanResponse({
    learnerInput: "I am Mia",
    acceptedPatterns: ["Ich heiße {name}"],
    learnerName: "Mia",
    level: "A1",
  });
  assert.equal(eng.passed, false);
  assert.equal(eng.detectedEnglish, true);
});

test("evaluateGermanResponse provides 3-step Retry Ladder guidance", () => {
  const step2 = evaluateGermanResponse({
    learnerInput: "Bananenbrot",
    acceptedPatterns: ["Guten Morgen"],
    learnerName: "Mia",
    level: "A1",
    attemptNumber: 2,
  });
  assert.equal(step2.passed, false);
  assert.match(step2.feedbackTitle, /repeat slowly/i);

  const step3 = evaluateGermanResponse({
    learnerInput: "Bananenbrot",
    acceptedPatterns: ["Guten Morgen"],
    learnerName: "Mia",
    level: "A1",
    attemptNumber: 3,
  });
  assert.equal(step3.passed, false);
  assert.match(step3.feedbackTitle, /tomorrow/i);
});

test("FSRS prioritizes weak cards and scales stability", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  const c1 = createInitialCard({
    itemId: "c1",
    german: "Hallo!",
    english: "Hello!",
    grammarTag: "greeting",
    now,
  });
  const c2 = createInitialCard({
    itemId: "c2",
    german: "Tschüss!",
    english: "Bye!",
    grammarTag: "farewell",
    now,
  });

  const c1Good = scheduleFsrsReview(c1, 3, now);
  const c2Again = scheduleFsrsReview(c2, 1, now);

  assert.ok(c1Good.stability > c2Again.stability);
  assert.equal(c2Again.isWeak, true);

  const queue = getDueReviewQueue({ c1: c1Good, c2: c2Again }, 10, now);
  assert.equal(queue[0]?.itemId, "c2");
});

test("Curriculum roadmap matches 32 stages and 176 lessons", () => {
  const totalStages = CURRICULUM_ROADMAP.reduce(
    (sum, l) => sum + l.stages.length,
    0,
  );
  const totalLessons = CURRICULUM_ROADMAP.reduce(
    (sum, l) => sum + l.stages.reduce((s, st) => s + st.lessonCount, 0),
    0,
  );
  assert.equal(totalStages, 32);
  assert.equal(totalLessons, 176);

  const skills = new Set(LESSON_A1_S01_L01.examPool.map((q) => q.skill));
  assert.deepEqual(
    ["listening", "reading", "typing", "speaking"].every((s) => skills.has(s as never)),
    true,
  );
  assert.ok(LESSON_A1_S01_L01.examPool.length >= 20);
});
