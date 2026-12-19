import { useEffect, useState } from "react";
import { Bot, Cpu, Send, Sparkles } from "lucide-react";

const FALLBACK_CATALOG = {
  gemini: [
    { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", tag: "Fast · Default", chat: true },
    { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash-Lite", tag: "Fast", chat: true },
    { id: "gemini-3-flash-preview", label: "Gemini 3 Flash Preview", tag: "Preview", chat: true },
    { id: "gemini-flash-latest", label: "Gemini Flash Latest", tag: "Balanced", chat: true },
    { id: "gemini-flash-lite-latest", label: "Gemini Flash-Lite Latest", tag: "Ultra-Fast", chat: true },
    { id: "gemini-3.5-flash", label: "Gemini 3.5 Flash", tag: "Reasoning", chat: true },
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", tag: "Next-Gen", chat: true },
    { id: "gemini-pro-latest", label: "Gemini Pro Latest", tag: "Pro Flagship", chat: true },
  ],
  groq: [
    { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B", tag: "Fast Chat", chat: true },
    { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B", tag: "Flagship Reasoning", chat: true },
    { id: "qwen/qwen3.8-27b", label: "Qwen 3.8 27B", tag: "Reasoning", chat: true },
    { id: "allam-2-7b", label: "ALLaM 2 7B", tag: "Multilingual", chat: true },
    { id: "openai/gpt-oss-safeguard-20b", label: "GPT-OSS Safeguard 20B", tag: "Safety Chat", chat: true },
    { id: "meta-llama/llama-prompt-guard-2-22m", label: "Llama Prompt Guard 2 22M", tag: "Safety Guard", chat: false },
    { id: "meta-llama/llama-prompt-guard-2-86m", label: "Llama Prompt Guard 2 86M", tag: "Safety Guard", chat: false },
    { id: "whisper-large-v3", label: "Whisper Large v3", tag: "Speech-to-Text", chat: false },
    { id: "whisper-large-v3-turbo", label: "Whisper Large v3 Turbo", tag: "Speech-to-Text", chat: false },
    { id: "canopylabs/orpheus-v1-english", label: "Orpheus v1 English", tag: "Text-to-Speech", chat: false },
    { id: "canopylabs/orpheus-arabic-saudi", label: "Orpheus Arabic Saudi", tag: "Text-to-Speech", chat: false },
  ],
};

export default function OperationsAdvisorPanel({ session, onAskAdvisor, heightClass = "h-[580px]" }) {
  const catalog = session?.modelCatalog || FALLBACK_CATALOG;
  const geminiModels = catalog.gemini || FALLBACK_CATALOG.gemini;
  const groqModels = catalog.groq || FALLBACK_CATALOG.groq;

  const [selectedProvider, setSelectedProvider] = useState(
    session?.serverEngine?.provider === "groq" ? "groq" : "gemini"
  );
  const [selectedModel, setSelectedModel] = useState(
    session?.serverEngine?.model || geminiModels[0].id
  );
  const [advisorQ, setAdvisorQ] = useState("");
  const [advisorHistory, setAdvisorHistory] = useState([
    {
      role: "assistant",
      text: "Hi! Choose any Gemini (8) or Groq (11) AI agent version above and ask me about demand forecasts, FSSAI 2019 safety checks, expiring stock, or NGO pickup matching.",
    },
  ]);
  const [advisorBusy, setAdvisorBusy] = useState(false);

  useEffect(() => {
    const list = selectedProvider === "groq" ? groqModels : geminiModels;
    if (!list.some((m) => m.id === selectedModel)) {
      setSelectedModel(list[0]?.id || "");
    }
  }, [selectedProvider]);

  const activeModels = selectedProvider === "groq" ? groqModels : geminiModels;
  const activeMeta = activeModels.find((m) => m.id === selectedModel) || activeModels[0];

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!advisorQ.trim()) return;
    const q = advisorQ.trim();
    setAdvisorQ("");
    setAdvisorHistory((prev) => [...prev, { role: "user", text: q }]);
    setAdvisorBusy(true);
    try {
      const res = await onAskAdvisor(q, selectedProvider, selectedModel);
      setAdvisorHistory((prev) => [
        ...prev,
        { role: "assistant", text: res.answer, mode: res.mode },
      ]);
    } catch (err) {
      setAdvisorHistory((prev) => [
        ...prev,
        { role: "assistant", text: `Error: ${err.message}` },
      ]);
    } finally {
      setAdvisorBusy(false);
    }
  };

  return (
    <div className={`card-surface flex ${heightClass} flex-col overflow-hidden`}>
      {/* Header */}
      <div className="border-b border-slate-100 bg-forest-950 px-4 py-3 text-white dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-emerald-300" />
            <div>
              <h3 className="font-display text-sm font-bold">AI Operations Advisor</h3>
              <p className="text-[10px] text-emerald-200/80">
                {session?.serverEngine?.configured
                  ? `${geminiModels.length} Gemini + ${groqModels.length} Groq versions ready`
                  : "Empirical Local Telemetry Mode"}
              </p>
            </div>
          </div>
          <Sparkles className="h-4 w-4 text-emerald-300" />
        </div>

        {/* Provider & AI Agent Version Selector */}
        <div className="mt-2.5 space-y-1.5 rounded-xl bg-white/10 p-2">
          <div className="grid grid-cols-2 gap-1 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setSelectedProvider("gemini")}
              className={`rounded-lg py-1 transition ${
                selectedProvider === "gemini"
                  ? "bg-emerald-400 text-forest-950 shadow-sm"
                  : "text-emerald-100 hover:bg-white/10"
              }`}
            >
              Gemini ({geminiModels.length} versions)
            </button>
            <button
              type="button"
              onClick={() => setSelectedProvider("groq")}
              className={`rounded-lg py-1 transition ${
                selectedProvider === "groq"
                  ? "bg-emerald-400 text-forest-950 shadow-sm"
                  : "text-emerald-100 hover:bg-white/10"
              }`}
            >
              Groq ({groqModels.length} versions)
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <select
              aria-label="Choose AI Agent Version"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-forest-900 px-2 py-1 text-[11px] font-semibold text-white focus:outline-none"
            >
              {activeModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.tag})
                </option>
              ))}
            </select>
          </div>
          {activeMeta && !activeMeta.chat && (
            <p className="text-[10px] text-amber-200">
              Note: {activeMeta.label} is {activeMeta.tag}; chat queries route via GPT-OSS 20B.
            </p>
          )}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
        {advisorHistory.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-2xl p-3 leading-relaxed ${
              m.role === "user"
                ? "ml-6 bg-forest-900 text-white"
                : "mr-4 border border-emerald-900/10 bg-emerald-50/70 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            }`}
          >
            <p className="whitespace-pre-line">{m.text}</p>
            {m.mode && (
              <span className="mt-1.5 inline-block text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                Agent: {m.mode}
              </span>
            )}
          </div>
        ))}
        {advisorBusy && (
          <div className="mr-8 rounded-2xl border border-emerald-900/10 bg-emerald-50/50 p-3 text-[11px] text-slate-500">
            Asking {activeMeta?.label || selectedModel}...
          </div>
        )}
      </div>

      {/* Quick Prompts + Input */}
      <div className="border-t border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {["FSSAI safety rules?", "Expiring stock?", "How NGO matching works?"].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setAdvisorQ(q)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {q}
            </button>
          ))}
        </div>
        <form onSubmit={handleAsk} className="flex gap-2">
          <input
            value={advisorQ}
            onChange={(e) => setAdvisorQ(e.target.value)}
            placeholder={`Ask ${activeMeta?.label || "AI Advisor"}...`}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={advisorBusy}
            className="rounded-xl bg-forest-900 px-3 py-2 text-white hover:bg-forest-800 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
