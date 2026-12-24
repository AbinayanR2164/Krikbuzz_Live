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
      className="rounded-2xl border border-[#E3E8EC] bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E3E8EC] pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
          <Sparkles className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          Ask the Match
        </div>
        <span className="text-[11px] font-medium text-[#6B7280]">DB-grounded</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={asking}
            onClick={() => submitQuestion(s)}
            className="rounded-full border border-[#E3E8EC] bg-[#F4F6F8] px-3 py-1 text-[11px] font-medium text-[#374151] transition hover:border-[#007A5A] hover:bg-[#E6F4EF] hover:text-[#044A39] disabled:opacity-50"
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
          id="ask-ai-input"
          name="question"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={300}
          placeholder="Ask about score, top scorer, wickets..."
          aria-label="Ask a question about the match"
          className="min-w-0 flex-1 rounded-full border border-[#CBD3DA] bg-[#F4F6F8] px-4 py-2 text-xs text-[#111827] placeholder-[#6B7280] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={asking || !question.trim()}
          aria-label="Ask AI"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-white transition hover:bg-[#1E40AF] disabled:opacity-45"
        >
          {asking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2.5 rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
          {error}
        </p>
      )}

      {history.length > 0 && (
        <ul className="mt-3 max-h-52 space-y-2 overflow-y-auto pr-1">
          {history.map((item) => (
            <li key={item.id} className="rounded-xl bg-[#F4F6F8] p-3 text-xs">
              <p className="font-semibold text-[#4B5563]">{item.question}</p>
              <p className="mt-1 leading-relaxed text-[#111827]">{item.answer}</p>
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                {item.source}
              </p>
            </li>
          ))}
        </ul>
      )}

      {latestSummary && (
        <div className="mt-3.5 border-t border-[#E3E8EC] pt-3">
          <p className="text-[11px] font-bold text-[#B45309]">
            Innings {latestSummary.innings} highlights
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-[#374151]">
            {latestSummary.highlights.map((line, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-[#007A5A]" aria-hidden="true">
                  •
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
