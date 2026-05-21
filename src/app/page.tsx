import { MemoryWizard } from "@/components/MemoryWizard";

export default function Home() {
  return (
    <div className="min-h-full bg-gradient-to-b from-amber-50 to-orange-50">
      <header className="bg-amber-900 text-amber-50 py-6 px-6 shadow-md">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-4xl font-bold tracking-tight">Rewind</h1>
          <p className="text-xl mt-2 opacity-95">
            Preserve family memories with your voice — no typing required
          </p>
        </div>
      </header>

      <main className="px-6 py-10">
        <MemoryWizard />
      </main>

      <footer className="px-6 py-8 text-center text-lg text-slate-600 max-w-2xl mx-auto">
        <p>
          100% free stack: Google Gemini, Hugging Face DeOldify, Edge TTS, and
          browser video tools. Add a free API key to get started — see README.
        </p>
      </footer>
    </div>
  );
}
