"use client";

import { useCallback, useState } from "react";
import { restorePhoto, dataUrlToBlob } from "@/lib/image-restore";
import { buildMemoryVideo } from "@/lib/build-video";
import { VoiceRecorder, speakAloud } from "@/components/VoiceRecorder";
import type { MemoryStep, QuestionAnswer } from "@/lib/types";

function dataUrlToBase64(dataUrl: string): string {
  return dataUrl.split(",")[1] ?? "";
}

function mimeFromDataUrl(dataUrl: string): string {
  return dataUrl.match(/data:(.*?);/)?.[1] ?? "image/jpeg";
}

export function MemoryWizard() {
  const [step, setStep] = useState<MemoryStep>("upload");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);

  const [originalImage, setOriginalImage] = useState("");
  const [restoredImage, setRestoredImage] = useState("");
  const [colorizedImage, setColorizedImage] = useState("");
  const [usedAiColorize, setUsedAiColorize] = useState(true);

  const [questions, setQuestions] = useState<string[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<QuestionAnswer[]>([]);
  const [draftAnswer, setDraftAnswer] = useState("");

  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setStep("processing");
    setStatus("Restoring your photo…");

    try {
      const restored = await restorePhoto(file);
      setOriginalImage(URL.createObjectURL(file));
      setRestoredImage(restored);

      const blob = dataUrlToBlob(restored);
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          resolve(dataUrlToBase64(result));
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const mimeType = mimeFromDataUrl(restored);

      setStatus("Adding color with AI (free)…");
      const colorRes = await fetch("/api/colorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const colorData = await colorRes.json();
      if (!colorRes.ok) throw new Error(colorData.error ?? "Colorization failed");

      setColorizedImage(colorData.colorized);
      setUsedAiColorize(colorData.usedAiColorize ?? false);

      setStatus("Preparing memory questions…");
      const colorBase64 = dataUrlToBase64(colorData.colorized);
      const qRes = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: colorBase64,
          mimeType: mimeFromDataUrl(colorData.colorized),
        }),
      });
      const qData = await qRes.json();
      if (!qRes.ok) throw new Error(qData.error ?? "Could not generate questions");

      setQuestions(qData.questions);
      setQuestionIndex(0);
      setAnswers([]);
      setDraftAnswer("");
      setStep("questions");

      setTimeout(() => speakAloud(qData.questions[0]), 600);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setStep("upload");
    }
  }, []);

  const submitAnswer = useCallback(
    async (text: string) => {
      const answer = text.trim() || draftAnswer.trim();
      if (!answer) return;

      const qa: QuestionAnswer = {
        question: questions[questionIndex],
        answer,
      };
      const newAnswers = [...answers, qa];
      setAnswers(newAnswers);
      setDraftAnswer("");

      if (questionIndex < questions.length - 1) {
        const next = questionIndex + 1;
        setQuestionIndex(next);
        setTimeout(() => speakAloud(questions[next]), 400);
        return;
      }

      setStep("generating");
      setStatus("Writing your memory story…");
      setError(null);

      try {
        const imageBase64 = dataUrlToBase64(colorizedImage);
        const mimeType = mimeFromDataUrl(colorizedImage);

        const scriptRes = await fetch("/api/script", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64,
            mimeType,
            answers: newAnswers,
          }),
        });
        const scriptData = await scriptRes.json();
        if (!scriptRes.ok) throw new Error(scriptData.error ?? "Script failed");

        setStatus("Recording narration (free voice)…");
        const ttsRes = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: scriptData.script }),
        });
        if (!ttsRes.ok) {
          const err = await ttsRes.json();
          throw new Error(err.error ?? "Narration failed");
        }
        const audioBlob = await ttsRes.blob();

        setStatus("Creating your video journal…");
        const videoBlob = await buildMemoryVideo(
          colorizedImage,
          audioBlob,
          setProgress
        );

        if (videoUrl) URL.revokeObjectURL(videoUrl);
        setVideoUrl(URL.createObjectURL(videoBlob));
        setStep("complete");
        setStatus("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Video creation failed");
        setStep("questions");
      }
    },
    [
      answers,
      colorizedImage,
      draftAnswer,
      questionIndex,
      questions,
      videoUrl,
    ]
  );

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-8">
      {step === "upload" && (
        <section className="flex flex-col gap-6 items-center">
          <label
            htmlFor="photo-upload"
            className="w-full min-h-[200px] flex flex-col items-center justify-center gap-4 rounded-2xl border-4 border-dashed border-amber-700 bg-amber-50 cursor-pointer hover:bg-amber-100 transition-colors p-8"
          >
            <span className="text-4xl" aria-hidden>
              📷
            </span>
            <span className="text-2xl font-semibold text-center text-amber-950">
              Tap to upload an old family photo
            </span>
            <span className="text-lg text-amber-800 text-center">
              Childhood, wedding, college — no typing needed
            </span>
            <input
              id="photo-upload"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>
        </section>
      )}

      {step === "processing" && (
        <section className="text-center flex flex-col gap-6 items-center py-12">
          <div
            className="w-16 h-16 border-4 border-amber-700 border-t-transparent rounded-full animate-spin"
            role="status"
          />
          <p className="text-2xl font-medium">{status}</p>
          <p className="text-lg text-slate-600">This may take a minute on first use.</p>
          {(restoredImage || colorizedImage) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mt-4">
              {restoredImage && (
                <figure>
                  <img
                    src={restoredImage}
                    alt="Restored preview"
                    className="rounded-xl shadow-lg w-full"
                  />
                  <figcaption className="text-lg mt-2">Restored</figcaption>
                </figure>
              )}
              {colorizedImage && (
                <figure>
                  <img
                    src={colorizedImage}
                    alt="Colorized preview"
                    className="rounded-xl shadow-lg w-full"
                  />
                  <figcaption className="text-lg mt-2">Colorized</figcaption>
                </figure>
              )}
            </div>
          )}
        </section>
      )}

      {step === "questions" && questions.length > 0 && (
        <section className="flex flex-col gap-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {originalImage && (
              <img
                src={colorizedImage || restoredImage}
                alt="Your memory photo"
                className="rounded-xl shadow-lg w-full"
              />
            )}
            <div className="flex flex-col gap-2 justify-center">
              <p className="text-lg text-slate-600">
                Question {questionIndex + 1} of {questions.length}
              </p>
              {!usedAiColorize && (
                <p className="text-sm text-amber-800 bg-amber-50 p-2 rounded-lg">
                  AI colorize was busy — we used your restored photo. Try again later
                  for full color.
                </p>
              )}
              <button
                type="button"
                className="text-lg text-amber-800 underline text-left"
                onClick={() => speakAloud(questions[questionIndex])}
              >
                Hear question again
              </button>
            </div>
          </div>

          <h2 className="text-3xl font-semibold leading-snug text-amber-950">
            {questions[questionIndex]}
          </h2>

          <VoiceRecorder
            onTranscript={(text) => {
              setDraftAnswer(text);
              submitAnswer(text);
            }}
          />

          <label className="sr-only" htmlFor="answer-fallback">
            Or type your answer
          </label>
          <textarea
            id="answer-fallback"
            value={draftAnswer}
            onChange={(e) => setDraftAnswer(e.target.value)}
            placeholder="Or type here if voice is unavailable"
            className="w-full min-h-[100px] text-xl p-4 rounded-xl border-2 border-slate-300"
            rows={3}
          />

          <button
            type="button"
            onClick={() => submitAnswer(draftAnswer)}
            className="w-full min-h-[56px] rounded-xl bg-amber-700 text-white text-xl font-semibold hover:bg-amber-800"
          >
            {questionIndex < questions.length - 1
              ? "Next question"
              : "Create my memory video"}
          </button>
        </section>
      )}

      {step === "generating" && (
        <section className="text-center flex flex-col gap-6 py-12">
          <div
            className="w-16 h-16 border-4 border-amber-700 border-t-transparent rounded-full animate-spin"
            role="status"
          />
          <p className="text-2xl">{status}</p>
          {progress > 0 && (
            <p className="text-lg">Video progress: {progress}%</p>
          )}
        </section>
      )}

      {step === "complete" && videoUrl && (
        <section className="flex flex-col gap-6 items-center">
          <h2 className="text-3xl font-semibold text-center">
            Your memory video is ready
          </h2>
          <video
            src={videoUrl}
            controls
            className="w-full rounded-2xl shadow-xl"
            playsInline
          />
          <a
            href={videoUrl}
            download="family-memory.mp4"
            className="w-full min-h-[56px] flex items-center justify-center rounded-xl bg-emerald-700 text-white text-xl font-semibold hover:bg-emerald-800"
          >
            Download video
          </a>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="text-xl text-amber-800 underline"
          >
            Preserve another memory
          </button>
        </section>
      )}

      {error && (
        <div
          role="alert"
          className="bg-red-50 border-2 border-red-300 text-red-900 text-lg p-4 rounded-xl"
        >
          {error}
        </div>
      )}
    </div>
  );
}
