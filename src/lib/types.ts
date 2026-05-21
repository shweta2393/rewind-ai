export type MemoryStep = "upload" | "processing" | "questions" | "generating" | "complete";

export type QuestionAnswer = {
  question: string;
  answer: string;
};

export type MemorySession = {
  originalImage: string;
  restoredImage: string;
  colorizedImage: string;
  questions: string[];
  answers: QuestionAnswer[];
  narrationScript: string;
  videoBlobUrl?: string;
};
