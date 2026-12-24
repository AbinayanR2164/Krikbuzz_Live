import { useState } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
import { askTheMatch } from "../lib/api";
import type { InningsSummary } from "../types";

interface AskAiPanelProps {
  matchId: string;
  summaries: InningsSummary[];
}

interface QaItem {
  id: string;
  question: string;
  answer: string;
  source: string;
}

const SUGGESTIONS = [
  "Who is the top scorer?",
  "Who took the most wickets?",
  "How many sixes?",
  "What is the weather?",
];

export function AskAiPanel({ matchId, summaries }: AskAiPanelProps) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<QaItem[]>([]);

  async function submitQuestion(qText: string) {
    const trimmed = qText.trim();
    if (!trimmed) return;

    setAsking(true);
    setError(null);
    try {
      const res = await askTheMatch(matchId, trimmed);
      setHistory((prev) => [
        {
          id: `${Date.now()}`,
          question: trimmed,
          answer: res.answer,
          source: res.source,
        },
        ...prev.slice(0, 5),
      ]);
      setQuestion("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not get an answer");
    } finally {
      setAsking(false);
    }
  }

  const latestSummary = summaries[0];

  return (
    <section
      aria-label="Ask the match AI"
      className="rounded-2xl border border-slate-800/90 bg-[#0f1624]/90 p-4 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="h-4 w-4 text-sky-400" aria-hidden="true" />
          Ask the Match (AI)
        </div>
        <span className="text-[10px] font-medium text-slate-500">Grounded in DB data</span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={asking}
            onClick={() => submitQuestion(s)}
            className="rounded-full border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300 disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={300}
          placeholder="Ask about score, top scorer, wickets..."
          aria-label="Ask a question about the match"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
        />
        <button
          type="submit"
          disabled={asking || !question.trim()}
          aria-label="Ask AI"
          className="inline-flex items-center justify-center rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
        >
          {asking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300"
        >
          {error}
        </p>
      )}

      {history.length > 0 && (
        <ul className="mt-3 max-h-52 space-y-2 overflow-y-auto pr-1">
          {history.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-xs"
            >
              <p className="font-semibold text-slate-300">Q: {item.question}</p>
              <p className="mt-1 leading-relaxed text-sky-200">{item.answer}</p>
              <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                Source: {item.source}
              </p>
            </li>
          ))}
        </ul>
      )}

      {latestSummary && (
        <div className="mt-3 border-t border-slate-800/80 pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
            Innings {latestSummary.innings} Highlights
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
            {latestSummary.highlights.map((line, i) => (
              <li key={i} className="flex gap-1.5">
                <span className="text-amber-400">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
