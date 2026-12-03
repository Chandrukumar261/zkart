"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, Cpu, Send, Sparkles } from "lucide-react";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  providerUsed?: string;
  actions?: { label: string; href: string }[];
}

const PRESET_PROMPTS = [
  "Analyze customer interest and ad segments",
  "Which products have low stock?",
  "Summarize customer retention and VIP accounts",
  "Summarize revenue, New Arrivals, and top products",
];

let turnCounter = 0;
function nextTurnId(prefix: string): string {
  turnCounter += 1;
  return `${prefix}_${turnCounter}`;
}

export function AiCopilotClient({
  initialStats,
}: {
  initialStats: {
    products: number;
    orders: number;
    telemetryEvents: number;
    avgScroll: number;
  };
}) {
  const [model, setModel] = useState<
    "zkart-reasoning-v4" | "gemini-2.5-pro" | "claude-sonnet-4"
  >("zkart-reasoning-v4");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      providerUsed: "Zkart AI Assistant",
      text: `Connected to live store data (${initialStats.products} products, ${initialStats.orders} orders, ${initialStats.telemetryEvents} customer activity events). Ask about customer segments, low stock alerts, or revenue trends.`,
      actions: [
        { label: "Open Customers (CRM)", href: "/crm" },
        { label: "Open Activity", href: "/telemetry" },
        { label: "Open Products", href: "/products" },
      ],
    },
  ]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userTurn: ChatTurn = {
      id: nextTurnId("u"),
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userTurn]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, model }),
      });
      const data = (await res.json()) as {
        reply?: string;
        providerUsed?: string;
        suggestedActions?: { label: string; href: string }[];
        error?: string;
      };
      setMessages((prev) => [
        ...prev,
        {
          id: nextTurnId("a"),
          role: "assistant",
          providerUsed: data.providerUsed ?? model,
          text: data.reply ?? data.error ?? "Unable to generate response.",
          actions: data.suggestedActions,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-hero-gradient flex flex-wrap items-center justify-between gap-4 rounded-xl p-5 text-white shadow-md">
        <div className="flex items-center gap-3">
          <span className="bg-brand-gradient flex h-10 w-10 items-center justify-center rounded-lg shadow">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold">
              Zkart AI Operations & Ad Intelligence Interface
            </h2>
            <p className="text-xs text-indigo-200">
              Live SQLite context · Optional Gemini / Claude / GPT model routing
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs">
          <Cpu className="h-3.5 w-3.5 text-indigo-200" />
          <select
            aria-label="Select AI Model"
            value={model}
            onChange={(e) =>
              setModel(
                e.target.value as
                  | "zkart-reasoning-v4"
                  | "gemini-2.5-pro"
                  | "claude-sonnet-4",
              )
            }
            className="bg-transparent font-mono text-xs font-medium text-white focus:outline-none"
          >
            <option value="zkart-reasoning-v4" className="text-slate-900">
              zkart-reasoning-v4 (Live DB)
            </option>
            <option value="gemini-2.5-pro" className="text-slate-900">
              gemini-2.5-pro (API Adapter)
            </option>
            <option value="claude-sonnet-4" className="text-slate-900">
              claude-sonnet-4 (API Adapter)
            </option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESET_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendPrompt(p)}
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-carbon)] hover:border-[var(--accent-cobalt)]"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="flex h-[460px] flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-2xl rounded-xl p-4 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-brand-gradient text-white"
                    : "border border-[var(--border-hairline)] bg-[var(--surface-stone)]/60 text-[var(--ink-carbon)]"
                }`}
              >
                {msg.role === "assistant" && (
                  <p className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[var(--accent-cobalt)]">
                    <Bot className="h-3.5 w-3.5" />
                    {msg.providerUsed}
                  </p>
                )}
                <pre className="whitespace-pre-wrap font-sans">{msg.text}</pre>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-2.5">
                    {msg.actions.map((act) => (
                      <Link
                        key={act.href}
                        href={act.href}
                        className="inline-flex items-center gap-1 rounded bg-[var(--surface-card)] px-2.5 py-1 font-medium text-[var(--accent-cobalt)] hover:underline"
                      >
                        {act.label}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex items-center gap-2 border-t border-[var(--border-hairline)] bg-[var(--surface-card)] p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask AI Copilot about customer behavior, ad targeting, stock, or developer JSON…"
            className="flex-1 rounded-md border border-[var(--border-hairline)] px-3.5 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-brand-gradient inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {loading ? "Thinking…" : "Run AI"}
          </button>
        </form>
      </div>
    </div>
  );
}
