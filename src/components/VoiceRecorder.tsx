"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SpeechRecognitionCtor = new () => SpeechRecognition;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Props = {
  onTranscript: (text: string) => void;
  disabled?: boolean;
};

export function VoiceRecorder({ onTranscript, disabled }: Props) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    setSupported(!!getSpeechRecognition());
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor || disabled) return;

    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    const finalParts: string[] = [];

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalParts.push(transcript);
        } else {
          interimText += transcript;
        }
      }
      setInterim([...finalParts, interimText].join(" ").trim());
    };

    recognition.onend = () => {
      setListening(false);
      const text = finalParts.join(" ").trim();
      if (text) onTranscript(text);
      setInterim("");
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    setInterim("");
    recognition.start();
  }, [disabled, onTranscript]);

  if (!supported) {
    return (
      <p className="text-lg text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-4">
        Voice input needs Chrome or Edge. You can type your answer in the box below
        instead.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <button
        type="button"
        onClick={listening ? stop : start}
        disabled={disabled}
        className={`w-full max-w-md min-h-[72px] rounded-2xl text-2xl font-semibold transition-all shadow-md ${
          listening
            ? "bg-red-600 text-white animate-pulse"
            : "bg-emerald-700 text-white hover:bg-emerald-800"
        } disabled:opacity-50`}
        aria-pressed={listening}
      >
        {listening ? "Tap when finished speaking" : "Tap and tell your memory"}
      </button>
      {interim && (
        <p className="text-xl text-slate-600 italic text-center px-4">
          &ldquo;{interim}&rdquo;
        </p>
      )}
    </div>
  );
}

export function speakAloud(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}
