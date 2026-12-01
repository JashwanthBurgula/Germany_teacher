export type VisemeShape = "rest" | "A" | "E" | "I" | "O" | "U" | "M";

export interface SpeechSynthesisCallbacks {
  onStart?: () => void;
  onViseme?: (viseme: VisemeShape) => void;
  onEnd?: () => void;
}

export interface RecognitionHandle {
  stop: () => void;
}

function charToViseme(ch: string): VisemeShape {
  const lower = ch.toLowerCase();
  if ("aä".includes(lower)) return "A";
  if ("eé".includes(lower)) return "E";
  if ("iï".includes(lower)) return "I";
  if ("oö".includes(lower)) return "O";
  if ("uü".includes(lower)) return "U";
  if ("mbp".includes(lower)) return "M";
  return "E";
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as unknown as Record<string, unknown>;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

function pickVoice(langPrefix: "de" | "en"): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  const exact = voices.find((v) =>
    v.lang.toLowerCase().startsWith(langPrefix === "de" ? "de-de" : "en-us"),
  );
  if (exact) return exact;
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ?? null
  );
}

/**
 * Speaks text using the browser's built-in TTS (zero external API keys).
 * Drives real-time lip-sync viseme callbacks via boundary events + fallback cadence.
 */
export function speakText(
  text: string,
  lang: "de" | "en",
  rate = 1,
  callbacks?: SpeechSynthesisCallbacks,
): () => void {
  if (!isSpeechSynthesisSupported()) {
    callbacks?.onStart?.();
    const timer = window.setTimeout(() => {
      callbacks?.onViseme?.("rest");
      callbacks?.onEnd?.();
    }, Math.max(900, text.length * 55));
    return () => window.clearTimeout(timer);
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "de" ? "de-DE" : "en-US";
  utterance.rate = Math.max(0.65, Math.min(1.25, rate));
  const voice = pickVoice(lang);
  if (voice) utterance.voice = voice;

  let visemeTimer: number | null = null;
  let cursor = 0;

  const stopCadence = () => {
    if (visemeTimer !== null) {
      window.clearInterval(visemeTimer);
      visemeTimer = null;
    }
    callbacks?.onViseme?.("rest");
  };

  utterance.onstart = () => {
    callbacks?.onStart?.();
    visemeTimer = window.setInterval(() => {
      const ch = text[cursor % Math.max(1, text.length)] ?? " ";
      cursor += 1;
      callbacks?.onViseme?.(ch === " " ? "rest" : charToViseme(ch));
    }, Math.round(95 / Math.max(0.65, rate)));
  };

  utterance.onboundary = (event) => {
    const ch = text[event.charIndex] ?? "a";
    callbacks?.onViseme?.(charToViseme(ch));
  };

  utterance.onend = () => {
    stopCadence();
    callbacks?.onEnd?.();
  };

  utterance.onerror = () => {
    stopCadence();
    callbacks?.onEnd?.();
  };

  window.speechSynthesis.speak(utterance);

  return () => {
    stopCadence();
    window.speechSynthesis.cancel();
  };
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Starts German speech recognition using browser native engine (zero API keys)
 * with Web Audio RMS level monitoring to catch silent/no-mic attempts cleanly.
 */
export function startGermanRecognition(params: {
  onTranscript: (transcript: string, confidence: number) => void;
  onNoSpeech: (reason: string) => void;
  onLevel?: (rms: number) => void;
  onEnd?: () => void;
  maxDurationMs?: number;
}): RecognitionHandle {
  const win = window as unknown as Record<
    string,
    new () => BrowserSpeechRecognition
  >;
  const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

  let stopped = false;
  let audioCtx: AudioContext | null = null;
  let mediaStream: MediaStream | null = null;
  let rafId = 0;
  let maxPeak = 0;
  let gotResult = false;

  const cleanupAudio = () => {
    if (rafId) cancelAnimationFrame(rafId);
    mediaStream?.getTracks().forEach((t) => t.stop());
    if (audioCtx && audioCtx.state !== "closed") {
      void audioCtx.close();
    }
  };

  if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStream = stream;
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (stopped) return;
          analyser.getByteTimeDomainData(buf);
          let sumSq = 0;
          for (let i = 0; i < buf.length; i++) {
            const norm = (buf[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / buf.length);
          if (rms > maxPeak) maxPeak = rms;
          params.onLevel?.(rms);
          rafId = requestAnimationFrame(tick);
        };
        tick();
      })
      .catch(() => {
        // Recognition can still attempt if browser manages mic permission directly
      });
  }

  if (!SpeechRec) {
    return {
      stop: () => {
        stopped = true;
        cleanupAudio();
        params.onNoSpeech(
          "Live speech recognition is unavailable in this browser. Type your German reply below to practise with Sana.",
        );
        params.onEnd?.();
      },
    };
  }

  const rec = new SpeechRec();
  rec.lang = "de-DE";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;

  const safetyTimer = window.setTimeout(() => {
    if (!stopped) rec.stop();
  }, params.maxDurationMs ?? 10000);

  rec.onresult = (event) => {
    gotResult = true;
    const alt = event.results?.[0]?.[0];
    const transcript = alt?.transcript?.trim() ?? "";
    const confidence = typeof alt?.confidence === "number" ? alt.confidence : 0.82;
    if (!transcript) {
      params.onNoSpeech("I couldn't hear you clearly — please try again.");
    } else {
      params.onTranscript(transcript, confidence);
    }
  };

  rec.onerror = (ev) => {
    gotResult = true;
    if (ev.error === "no-speech" || ev.error === "audio-capture") {
      params.onNoSpeech("I couldn't hear you — check your mic and try again.");
    } else if (ev.error === "not-allowed") {
      params.onNoSpeech(
        "Microphone permission was blocked. Enable it or use the text input fallback.",
      );
    } else {
      params.onNoSpeech("Audio wasn't clear — please try again (this doesn't count as a mistake).");
    }
  };

  rec.onend = () => {
    window.clearTimeout(safetyTimer);
    cleanupAudio();
    if (!gotResult && !stopped) {
      params.onNoSpeech(
        maxPeak < 0.015
          ? "I couldn't hear you — please speak a little closer and try again."
          : "I couldn't catch that — please try again.",
      );
    }
    params.onEnd?.();
  };

  try {
    rec.start();
  } catch {
    cleanupAudio();
    params.onNoSpeech("Could not start microphone — please try again or type.");
    params.onEnd?.();
  }

  return {
    stop: () => {
      stopped = true;
      window.clearTimeout(safetyTimer);
      try {
        rec.stop();
      } catch {
        // already stopped
      }
      cleanupAudio();
    },
  };
}
