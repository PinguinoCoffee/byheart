import { splitSentences } from "./text";

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function recognitionSupported(): boolean {
  return typeof window !== "undefined" && "webkitSpeechRecognition" in window;
}

export function getVoices(): SpeechSynthesisVoice[] {
  if (!speechSupported()) return [];
  return window.speechSynthesis.getVoices();
}

/** Some browsers populate voices asynchronously. */
export function onVoicesReady(callback: (voices: SpeechSynthesisVoice[]) => void): () => void {
  if (!speechSupported()) return () => {};
  const emit = () => callback(window.speechSynthesis.getVoices());
  emit();
  window.speechSynthesis.addEventListener("voiceschanged", emit);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", emit);
}

type SpeakOptions = {
  rate?: number;
  voiceURI?: string | null;
  onSegment?: (index: number) => void;
  onEnd?: () => void;
};

/** Reads the text sentence by sentence so the UI can highlight along. */
export function speakSequence(text: string, options: SpeakOptions): () => void {
  if (!speechSupported()) {
    options.onEnd?.();
    return () => {};
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const segments = splitSentences(text);
  if (!segments.length) {
    options.onEnd?.();
    return () => {};
  }
  const voice = getVoices().find((v) => v.voiceURI === options.voiceURI) ?? null;
  let cancelled = false;

  const speakAt = (index: number) => {
    if (cancelled) return;
    if (index >= segments.length) {
      options.onEnd?.();
      return;
    }
    options.onSegment?.(index);
    const utterance = new SpeechSynthesisUtterance(segments[index]);
    utterance.rate = options.rate ?? 0.95;
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    utterance.onend = () => speakAt(index + 1);
    utterance.onerror = () => {
      if (!cancelled) options.onEnd?.();
    };
    synth.speak(utterance);
  };

  speakAt(0);

  return () => {
    cancelled = true;
    synth.cancel();
  };
}

export type Recognizer = {
  start: () => void;
  stop: () => void;
};

type RecognizeOptions = {
  lang?: string;
  onResult: (transcript: string, final: boolean) => void;
  onError: (message: string) => void;
  onEnd?: () => void;
};

export function createRecognizer(options: RecognizeOptions): Recognizer | null {
  const Ctor: any =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = options.lang ?? "en-US";

  recognition.onresult = (event: any) => {
    let transcript = "";
    let final = false;
    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript + " ";
      if (event.results[i].isFinal) final = true;
    }
    options.onResult(transcript.trim(), final);
  };
  recognition.onerror = (event: any) => {
    const code = event?.error ?? "unknown";
    const messages: Record<string, string> = {
      "not-allowed": "Microphone access was blocked. Allow it in your browser settings, or use Type It instead.",
      "service-not-allowed": "Speech recognition is unavailable in this browser. Use Type It instead.",
      "no-speech": "I did not hear anything. Try again, a little closer to the microphone.",
      network: "Speech recognition needs a network connection in this browser.",
    };
    options.onError(messages[code] ?? `Speech recognition error: ${code}.`);
  };
  recognition.onend = () => options.onEnd?.();

  let running = false;
  return {
    start: () => {
      if (running) return;
      running = true;
      try {
        recognition.start();
      } catch {
        running = false;
      }
    },
    stop: () => {
      running = false;
      try {
        recognition.stop();
      } catch {
        /* already stopped */
      }
    },
  };
}
