"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function ConsolePanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: messages }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Error connecting to AI." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed right-0 top-1/2 z-50 -translate-y-1/2 rounded-l-xl border border-slate-200 bg-white/90 p-2.5 shadow-lg shadow-slate-950/5 transition-colors hover:bg-indigo-50"
      >
        <ChevronRight size={13} className={cn("text-slate-500 transition-transform duration-300", open && "rotate-180")} />
      </button>

      <aside className={cn(
        "fixed right-0 top-0 z-40 flex h-full w-[320px] flex-col border-l border-slate-200 bg-white/92 shadow-2xl shadow-slate-950/10 backdrop-blur-xl transition-transform duration-300",
        open ? "translate-x-0" : "translate-x-full"
      )}>
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
          <Sparkles size={13} className="text-indigo-600" />
          <span className="text-[13px] font-semibold text-slate-900">AI Advisor</span>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {messages.length === 0 && (
            <p className="mt-10 px-4 text-center text-xs leading-relaxed text-slate-400">
              Ask about your portfolio, Fluid health, pool strategy, or DeFi risks
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={cn(
              "rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap",
              m.role === "user"
                ? "ml-6 border border-slate-200 bg-slate-50 text-slate-800"
                : "border border-indigo-100 bg-indigo-50 text-slate-800"
            )}>
              {m.content}
            </div>
          ))}
          {loading && (
            <div className="animate-pulse rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 py-2.5 text-xs text-slate-400">
              thinking...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-slate-200 p-4">
          <div className="flex gap-2 items-end">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask anything..."
              rows={2}
              className="fin-input min-h-16 flex-1 resize-none text-xs"
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              className="rounded-xl border border-indigo-200 bg-indigo-50 p-2.5 text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-30"
            >
              <Send size={12} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
