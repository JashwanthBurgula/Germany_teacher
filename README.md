# Germany_teacher — German with Sana (Zero to B2)

Interactive CEFR **A1 → A2 → B1 → B2** German learning platform with **Sana**, built with Next.js (App Router), TypeScript, and Tailwind CSS — **100% first-party with zero third-party API keys**, ready to deploy on Vercel.

## Features
- **8-Step Lesson Player (`/lesson/A1.S01.L01`)**: Warm-up, Goal, Listen (`0.75×` / `1.0×` + Sound Lab `ei` vs `ie`), See (gender color-coding: `der` blue, `die` red, `das` green), Understand, Practise, Speak with Sana, and Lesson Exam.
- **Animated 8-State Sana Rig**: SVG character with real-time lip-sync visemes synchronized to browser speech synthesis.
- **Zero-Key Speech Evaluation**: Web Speech API (`de-DE`) + Web Audio RMS mic check + deterministic German phonetic/L1-English evaluator + 3-attempt Retry Ladder + Quiet Mode + on-screen `ä ö ü ß` keys.
- **Mastery-Gated Randomized Exams**: Draws 10 questions across listening, reading, typing, and speaking (`≥80%` overall, `≥70%` speaking) with targeted remediation.
- **FSRS Spaced Repetition (`/review`)** and **Adaptive Placement Test (`/placement`)**.

## Local Development
```bash
npm install
npm test
npm run typecheck
npm run build
npm run dev
```

## Deploy to Vercel
Import `JashwanthBurgula/Germany_teacher` in [Vercel](https://vercel.com/new) (zero environment variables required) or run `npx vercel --prod`.
