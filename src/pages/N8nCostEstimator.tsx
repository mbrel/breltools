import { useState, useRef, useEffect } from "react";
import { Paperclip, Microphone, Stop } from "@phosphor-icons/react";
import { usePostHog } from "posthog-js/react";
import { NavLink } from "@/components/NavLink";
import { PortfolioLogo } from "@/components/PortfolioLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { ToolAbout } from "@/components/ToolAbout";
import { supabase } from "@/integrations/supabase/client";
import { VOLUME_TIERS, computeTotals, type Estimate } from "@/lib/n8n-estimate";

type Status = "idle" | "loading" | "success" | "error" | "rate_limited";

const LOADING_MESSAGES = [
  "Reading your workflow…",
  "Looking up service pricing…",
  "Running the numbers…",
  "Putting it together…",
];

const SAMPLE: Estimate = {
  summary: "AI support workflow",
  services: [
    { name: "OpenAI (GPT-4o)", cost_per_run_usd: 0.0175, fixed_monthly_usd: 0 },
    { name: "Gmail API", cost_per_run_usd: 0, fixed_monthly_usd: 0 },
    { name: "Slack API", cost_per_run_usd: 0, fixed_monthly_usd: 0 },
  ],
  notes: [
    "Using GPT-4o-mini for email classification could cut AI costs by ~90%.",
    "Combine classification and drafting into one AI call to reduce repeated tokens.",
  ],
};

const fmt = (n: number) => `$${n.toFixed(2)}`;

const CostBreakdown = ({ estimate }: { estimate: Estimate }) => {
  const [tierIdx, setTierIdx] = useState(0);
  const tier = VOLUME_TIERS[tierIdx];
  const { rows, total } = computeTotals(estimate, tier);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-widest text-foreground/65">Runs per month</p>
        <div className="flex flex-wrap gap-1.5">
          {VOLUME_TIERS.map((t, i) => (
            <button
              key={t.runs}
              type="button"
              onClick={() => setTierIdx(i)}
              className={`px-2.5 py-0.5 text-sm font-medium rounded-[2px] transition-colors ${
                i === tierIdx ? "bg-foreground text-background" : "bg-transparent text-foreground/65 hover:text-foreground"
              }`}
            >
              {i === VOLUME_TIERS.length - 1 ? `${t.label}+` : `≤ ${t.label}`}
            </button>
          ))}
        </div>
      </div>

      <table className="w-full">
        <thead>
          <tr style={{ borderBottom: "0.5px solid hsl(var(--foreground) / 0.15)" }}>
            <th className="text-left text-xs font-medium uppercase tracking-widest text-foreground/65 pb-2">Service</th>
            <th className="text-right text-xs font-medium uppercase tracking-widest text-foreground/65 pb-2">/ mo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ borderBottom: "0.5px solid hsl(var(--foreground) / 0.06)" }}>
              <td className="py-1.5 text-sm text-foreground/65">{row.label}</td>
              <td className="py-1.5 text-right tabular-nums text-sm text-foreground/65">{fmt(row.cost)}</td>
            </tr>
          ))}
          <tr>
            <td className="pt-3 text-sm font-medium text-foreground">Total estimate</td>
            <td className="pt-3 text-right tabular-nums text-sm font-medium text-foreground">{fmt(total)} / mo</td>
          </tr>
        </tbody>
      </table>

      {estimate.notes.length > 0 && (
        <div className="space-y-2 pt-2">
          <p className="text-xs font-medium uppercase tracking-widest text-foreground/65">Key notes</p>
          {estimate.notes.slice(0, 4).map((note, i) => (
            <div key={i} className="flex gap-2">
              <span className="text-foreground/30 mt-0.5 shrink-0">–</span>
              <p className="text-sm text-foreground/65 leading-relaxed">{note}</p>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-foreground/40 pt-2">
        Rough estimates. Always verify current rates with each provider before budgeting.
      </p>
    </div>
  );
};

const pickMime = () => {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
};

const N8nCostEstimator = () => {
  const posthog = usePostHog();
  const [description, setDescription] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const voiceSupported =
    typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    if (status !== "loading") return;
    setLoadingStep(0);
    const id = setInterval(() => setLoadingStep((s) => (s + 1) % LOADING_MESSAGES.length), 3000);
    return () => clearInterval(id);
  }, [status]);

  useEffect(() => () => { if (recorderRef.current?.state === "recording") recorderRef.current.stop(); }, []);

  const canSubmit = description.trim().length > 0;

  const transcribe = async (blob: Blob, base: string) => {
    setTranscribing(true);
    const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const fd = new FormData();
    fd.append("file", new File([blob], `dictation.${ext}`, { type: blob.type.split(";")[0] || "audio/webm" }));
    const { data, error } = await supabase.functions.invoke("transcribe-audio", { body: fd });
    setTranscribing(false);
    if (error || typeof data?.text !== "string") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const code = (error as any)?.context?.status;
      setVoiceError(code === 429 ? "Too many requests right now. Try again in a minute." : "Couldn't transcribe that. Try again.");
      return;
    }
    const spoken = data.text.trim();
    if (!spoken) { setVoiceError("No speech detected. Try again."); return; }
    setDescription(base ? `${base} ${spoken}` : spoken);
    textareaRef.current?.focus();
  };

  const toggleVoice = async () => {
    if (listening) {
      recorderRef.current?.stop();
      return;
    }
    if (transcribing) return;
    setVoiceError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setVoiceError("Microphone access was blocked. Allow it in your browser to dictate.");
      return;
    }
    const base = fileName ? "" : description.trim();
    setFileName(null);
    const mime = pickMime();
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setListening(false);
      const blob = new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" });
      if (blob.size) transcribe(blob, base);
    };
    recorderRef.current = rec;
    rec.start();
    setListening(true);
    posthog?.capture("n8n_voice_started");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target?.result as string);
        const name = json.name || "Unnamed workflow";
        const nodes: { type?: string; name?: string }[] = json.nodes || [];
        const nodeTypes = nodes
          .map((n) => n.type?.replace("n8n-nodes-base.", "").replace("@n8n/n8n-nodes-langchain.", "") || n.name)
          .filter(Boolean);
        setDescription(`Workflow: "${name}". Nodes: ${nodeTypes.join(", ")}.`);
      } catch {
        setDescription(ev.target?.result as string);
      }
      setFileName(file.name);
    };
    reader.readAsText(file);
  };

  const handleEstimate = async () => {
    if (!canSubmit) return;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setStatus("loading");
    setEstimate(null);
    posthog?.capture("n8n_estimate_requested", { via_file: Boolean(fileName) });

    const { data, error } = await supabase.functions.invoke("estimate-workflow-cost", {
      body: { description: description.trim() },
    });

    if (error) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const code = (error as any)?.context?.status;
      setStatus(code === 429 ? "rate_limited" : "error");
      posthog?.capture("n8n_estimate_result", { outcome: code === 429 ? "rate_limited" : "error" });
      return;
    }
    if (data?.estimate?.services) {
      setEstimate(data.estimate);
      setStatus("success");
      posthog?.capture("n8n_estimate_result", { outcome: "success" });
    } else {
      setStatus("error");
      posthog?.capture("n8n_estimate_result", { outcome: "error" });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-32 py-8 sm:py-12">
          {/* Top menu */}
          <div className="flex flex-col items-center gap-5 pt-0 mb-12 sm:flex-row sm:justify-between sm:gap-4">
            <PortfolioLogo />
            <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 sm:gap-4">
              <NavLink to="/" className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors" activeClassName="text-foreground">
                Color Generator
              </NavLink>
              <NavLink to="/n8n-cost-estimator" className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors" activeClassName="text-foreground">
                n8n Cost Estimator
              </NavLink>
              <NavLink to="/px-to-tailwind" className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors" activeClassName="text-foreground">
                PX → Tailwind
              </NavLink>
            </nav>
          </div>

          {/* Hero */}
          <header className="mb-10 sm:mb-16">
            <h1 className="font-display text-5xl sm:text-[56px] font-semibold leading-[1.1] tracking-tight text-foreground">
              n8n Workflow
              <br />
              Cost Estimator
            </h1>
            <p className="mt-4 text-base text-foreground/65">
              Describe your workflow, dictate it, or attach the JSON export — get a monthly cost breakdown in seconds.
            </p>
          </header>

          <div className="mb-10 sm:mb-16" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

          <div className="flex flex-col md:flex-row md:gap-12 lg:gap-0">
            {/* Left column */}
            <div className="md:w-1/2 space-y-9 md:pr-0 lg:pr-16">
              <div className="space-y-2">
                <label htmlFor="workflow" className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  Your Workflow
                </label>
                <div className="relative">
                  <textarea
                    id="workflow"
                    ref={textareaRef}
                    value={fileName ? `[${fileName}]` : description}
                    onChange={(e) => { setDescription(e.target.value); setFileName(null); }}
                    placeholder="Describe what your workflow does and which services it uses — Gmail, Slack, OpenAI, Notion, etc. Or paste the exported JSON, or attach it below."
                    rows={6}
                    className="block w-full bg-transparent px-4 py-3 pb-11 text-sm text-foreground placeholder:text-foreground/50 outline-none transition-colors resize-none"
                    style={{ border: "1px solid hsl(var(--foreground) / 0.25)", borderRadius: "2px" }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "hsl(var(--foreground))";
                      e.target.style.outline = "2px solid hsl(var(--foreground) / 0.2)";
                      e.target.style.outlineOffset = "2px";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "hsl(var(--foreground) / 0.25)";
                      e.target.style.outline = "none";
                    }}
                  />
                  <div className="absolute bottom-3 right-3 flex items-center gap-3">
                    {(listening || transcribing) && (
                      <span className="flex items-center gap-1.5 text-xs text-foreground/65">
                        <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-pulse" />
                        {listening ? "Listening…" : "Transcribing…"}
                      </span>
                    )}
                    {voiceSupported && (
                      <button
                        type="button"
                        onClick={toggleVoice}
                        className={`transition-colors ${listening ? "text-foreground" : "text-foreground/40 hover:text-foreground/70"}`}
                        title={listening ? "Stop dictation" : "Dictate your workflow"}
                        aria-label={listening ? "Stop dictation" : "Dictate your workflow"}
                      >
                        {listening ? <Stop size={16} weight="fill" /> : <Microphone size={16} />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-foreground/40 hover:text-foreground/70 transition-colors"
                      title="Attach workflow JSON"
                      aria-label="Attach workflow JSON"
                    >
                      <Paperclip size={16} />
                    </button>
                  </div>
                  <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
                </div>
                {voiceError && <p className="text-sm text-destructive">{voiceError}</p>}
              </div>

              <button
                onClick={handleEstimate}
                disabled={!canSubmit || status === "loading"}
                className="bg-foreground text-background px-6 py-2.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {status === "loading" ? "Estimating…" : "Estimate"}
              </button>
            </div>

            <div className="hidden md:block" style={{ borderLeft: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

            {/* Right column */}
            <div className="md:w-1/2 md:pl-0 lg:pl-16 mt-12 md:mt-0">
              {status === "idle" && (
                <div className="space-y-6 px-6 py-6 rounded-[2px]" style={{ backgroundColor: "hsl(40 20% 97%)" }}>
                  <p className="text-xs font-medium uppercase tracking-widest text-foreground/50">Sample preview · AI support workflow</p>
                  <CostBreakdown estimate={SAMPLE} />
                </div>
              )}

              {status === "loading" && (
                <div className="space-y-3">
                  <p className="text-sm text-foreground/50">{LOADING_MESSAGES[loadingStep]}</p>
                  <div className="space-y-2">
                    {[100, 80, 90, 60].map((w, i) => (
                      <div key={i} className="h-3 animate-pulse rounded-[2px]" style={{ width: `${w}%`, backgroundColor: "hsl(var(--foreground) / 0.07)" }} />
                    ))}
                  </div>
                </div>
              )}

              {status === "rate_limited" && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">That's a lot of workflows.</p>
                  <p className="text-sm text-foreground/65">The estimator is busy right now. Try again in a minute.</p>
                </div>
              )}

              {status === "error" && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Something went wrong.</p>
                  <p className="text-sm text-foreground/65">
                    The estimator couldn't process your request. Try again in a moment — or export your workflow from n8n (⋮ → Download) and attach the JSON file.
                  </p>
                </div>
              )}

              {status === "success" && estimate && (
                <div className="space-y-6 px-6 py-6 rounded-[2px]" style={{ backgroundColor: "hsl(40 20% 97%)" }}>
                  <p className="text-xs font-medium uppercase tracking-widest text-foreground/65">Cost breakdown</p>
                  <CostBreakdown estimate={estimate} />
                  <p className="text-xs text-foreground/35 pt-2">
                    Estimates are indicative. Verify against official pricing pages before making financial decisions.
                  </p>
                </div>
              )}
            </div>
          </div>
          <ToolAbout title="How the n8n cost estimate works">
            <p>Describe what your workflow does and which services it calls, dictate it, or paste or attach the JSON you export from n8n.</p>
            <p>The estimator lists the third-party services the workflow uses, such as AI model calls, email or SMS, with what each one costs per run and any fixed monthly fee. Pick how many times it runs a month, from 500 to 40,000, and it adds the matching n8n Cloud plan to give you a monthly total, plus a few notes on where you could save.</p>
            <p>It's an estimate, not a quote. Actual costs depend on your plan, your data volumes and each provider's current pricing.</p>
          </ToolAbout>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default N8nCostEstimator;
