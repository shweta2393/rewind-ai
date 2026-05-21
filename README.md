# Rewind — Voice-First Memory Journal for Seniors

Preserve family memories from old photos (1930s–1960s) **without typing**. Upload a photo, answer 3 spoken questions, and receive a video journal — built entirely on **free** services.

## Flow

1. **Upload** — childhood, wedding, college photos
2. **Restore & colorize** — browser restoration + free DeOldify on Hugging Face Spaces
3. **Voice Q&A** — AI asks 3 gentle questions; answers via microphone (Web Speech API)
4. **Video journal** — Gemini writes narration, Edge TTS speaks it, ffmpeg.wasm builds a Ken Burns memory video

## Cost: $0 to run

| Component | Service | Cost |
|-----------|---------|------|
| Photo restore | Browser canvas | Free |
| AI colorize | Hugging Face DeOldify Spaces | Free (public Spaces) |
| Questions + script | Google Gemini 2.0 Flash | Free tier ([AI Studio](https://aistudio.google.com/apikey)) |
| Voice input | Web Speech API (Chrome/Edge) | Free |
| Narration | Microsoft Edge TTS (`edge-tts-universal`) | Free |
| Video assembly | ffmpeg.wasm in browser | Free |

**You need one free API key:** `GEMINI_API_KEY` (optional `HF_TOKEN` for more reliable colorization).

No paid OpenAI, Replicate, Runway, or cloud GPU required. Video is a **memory slideshow** (photo + narration), not generative AI video — which keeps the stack free and fast on ordinary laptops.

## Setup

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Chrome or Edge** for voice input.

## Environment

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes | Free key from Google AI Studio |
| `HF_TOKEN` | No | Hugging Face token if DeOldify Space sleeps |

## Senior-friendly design

- Large text (20px+ base) and buttons (72px tap targets)
- High-contrast amber palette
- Questions read aloud automatically
- Voice-first with typed fallback

## Limitations (honest)

- **Colorization** depends on public Hugging Face Spaces; they may sleep or queue. Restoration still runs locally; color may fall back to the restored image.
- **Voice recognition** works best in Chrome/Edge desktop; Safari support varies.
- **First video** downloads ffmpeg.wasm (~25MB) once in the browser.
- Free Gemini quotas apply (~1,500 requests/day on Flash models).

## Scripts

```bash
npm run dev    # development
npm run build  # production build
npm run start  # production server
```

## License

MIT — use and adapt for family memory projects.
