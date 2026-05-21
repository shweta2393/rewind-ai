import { GoogleGenerativeAI } from "@google/generative-ai";

const MODEL = "gemini-2.0-flash";

function getClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error(
      "GEMINI_API_KEY is missing. Get a free key at https://aistudio.google.com/apikey"
    );
  }
  return new GoogleGenerativeAI(key);
}

function parseJsonArray<T>(text: string): T[] {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("Could not parse JSON from model response");
  return JSON.parse(match[0]) as T[];
}

export async function generateMemoryQuestions(
  imageBase64: string,
  mimeType: string
): Promise<string[]> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({ model: MODEL });

  const prompt = `You help seniors preserve family memories from old photographs (1930s–1960s).
Look at this photo and write exactly 3 warm, simple spoken questions a grandchild might ask.
Each question should be one short sentence, easy for an elderly person to answer by voice.
Focus on people, place, feelings, and what was happening — not technical details.
Return ONLY a JSON array of 3 strings, no markdown.`;

  const result = await model.generateContent([
    prompt,
    { inlineData: { data: imageBase64, mimeType } },
  ]);

  const text = result.response.text();
  const questions = parseJsonArray<string>(text);
  if (questions.length !== 3) {
    throw new Error("Expected exactly 3 questions from Gemini");
  }
  return questions;
}

export async function generateNarrationScript(
  imageBase64: string,
  mimeType: string,
  qa: { question: string; answer: string }[]
): Promise<string> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({ model: MODEL });

  const answersBlock = qa
    .map((item, i) => `Q${i + 1}: ${item.question}\nA${i + 1}: ${item.answer}`)
    .join("\n\n");

  const prompt = `Write a gentle 45–75 second first-person memory journal narration for a family video.
Use the photo and the senior's spoken answers below. Write in plain, warm language suitable for text-to-speech.
Do not use stage directions or labels. One flowing paragraph only, about 120–180 words.

Answers:
${answersBlock}`;

  const result = await model.generateContent([
    prompt,
    { inlineData: { data: imageBase64, mimeType } },
  ]);

  return result.response.text().trim();
}
