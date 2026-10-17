import { useState, useRef, useEffect } from "react";
import { Paperclip } from "@phosphor-icons/react";
import { usePostHog } from "posthog-js/react";
import { NavLink } from "@/components/NavLink";
import { PortfolioLogo } from "@/components/PortfolioLogo";
import { SiteFooter } from "@/components/SiteFooter";

const WEBHOOK_URL = "https://mbrel.app.n8n.cloud/webhook/estimate-workflow-cost";

type Status = "idle" | "loading" | "success" | "error" | "rate_limited";

interface CostLine { label: string; cost: string; }

interface ParsedBreakdown {
  platform: CostLine | null;
  services: CostLine[];
  total: string | null;
  basedOn: string | null;
  notes: string[];
}

const stripMarkdown = (s: string) =>
  s.replace(/\*\*/g, "").replace(/`/g, "").replace(/#{1,6}\s*/g, "")
   .replace(/[\u{1F300}-\u{1FFFF}]/gu, "").replace(/✅|⚠️|❌|💡|🔧|📊|🏁/g, "").trim();

const parseCostText = (text: string): ParsedBreakdown => {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);

  const itemMap = new Map<string, CostLine>();
  let total: string | null = null;
  let basedOn: string | null = null;
  const notes: string[] = [];
  let inNotes = false;
  let inSummaryTable = false;

  // Extract a dollar amount from a string, allowing ~ prefix
  const extractCost = (s: string) => {
    const m = s.match(/~?\$[\d,]+\.?\d*/);
    return m ? m[0].replace("~", "") : null;
  };

  for (const line of lines) {
    // Separator rows
    if (/^[\|\-\s]+$/.test(line)) continue;

    // Detect summary table (2-column table with Component/Cost or similar)
    if (/component|service|item/i.test(line) && /cost|price|estimate/i.test(line) && line.includes("|")) {
      inSummaryTable = true;
      continue;
    }

    // Notes/recommendations section
    if (/recommendation|key notes?|optimization|tips?:|suggestions?:/i.test(line) && !line.includes("$")) {
      inNotes = true;
      inSummaryTable = false;
      continue;
    }

    if (inNotes) {
      if (line.startsWith("#") || line.startsWith("|")) continue;
      if (/\?$/.test(line) || /would you like|want me to|shall i|can i help|let me know|feel free|any question/i.test(line)) continue;
      const cleaned = stripMarkdown(line.replace(/^[-•*\d.]+\s*/, ""));
      if (cleaned.length > 20) notes.push(cleaned);
      continue;
    }

    if (/based on:/i.test(line)) {
      basedOn = stripMarkdown(line.replace(/based on:/i, "").replace(/\|/g, "")).trim();
      continue;
    }

    // Parse 2-column table rows (exactly 2 data cells)
    if (line.startsWith("|")) {
      const cells = line.split("|").map(c => c.trim()).filter(Boolean);
      if (cells.length === 2) {
        const [rawLabel, rawCost] = cells;
        const cost = extractCost(rawCost);
        const label = stripMarkdown(rawLabel);

        if (!cost || !label || label.length < 2) continue;

        // Total row
        if (/total/i.test(label)) {
          total = cost;
          continue;
        }

        // Skip header-like rows and multi-scenario rows (but never skip n8n platform rows)
        const isN8nPlatform = /n8n|starter|pro cloud|enterprise cloud/i.test(label);
        if (!isN8nPlatform && /tier|model|provider|source|type|fits|included|per run|tokens/i.test(label)) continue;
        if (!isN8nPlatform && /turbo|gpt-3|gpt-4 |free rss|paid api/i.test(label)) continue;

        const key = label.toLowerCase().replace(/[^a-z0-9]/g, "");
        itemMap.set(key, { label, cost });
      }
      continue;
    }

    // Fallback: plain lines with a single dollar amount (non-table)
    const dollars = line.match(/\$[\d,]+\.?\d*/g);
    if (dollars?.length === 1 && !line.includes("|")) {
      if (/total.*estimate|estimate.*total|grand total/i.test(line)) {
        total = dollars[0];
        continue;
      }
      const label = stripMarkdown(line.replace(/\$[\d,]+\.?\d*.*/, "").replace(/\s+/g, " ")).trim();
      if (!label || label.length < 3) continue;
      const key = label.toLowerCase().replace(/[^a-z0-9]/g, "");
      itemMap.set(key, { label, cost: dollars[0] });
    }
  }

  const allItems = Array.from(itemMap.values());
  const platform = allItems.find(i => /n8n|starter|pro cloud|enterprise/i.test(i.label)) ?? null;
  const services = allItems.filter(i => i !== platform);

  return { platform, services, total, basedOn, notes: notes.slice(0, 5) };
};

const fmtCost = (cost: string, withUnit = false) => {
  const num = parseFloat(cost.replace(/[^0-9.]/g, ""));
  if (isNaN(num)) return cost;
  return withUnit ? `$${num.toFixed(2)} / mo` : `$${num.toFixed(2)}`;
};

const CostBreakdown = ({ result }: { result: string }) => {
  const { platform, services, total, basedOn, notes } = parseCostText(result);
  const allRows = [...(platform ? [platform] : []), ...services];

  return (
    <div className="space-y-6">
      {allRows.length > 0 && (
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: "0.5px solid hsl(var(--foreground) / 0.15)" }}>
              <th className="text-left text-xs font-medium uppercase tracking-widest text-foreground/65 pb-2">Service</th>
              <th className="text-right text-xs font-medium uppercase tracking-widest text-foreground/65 pb-2">/ mo</th>
            </tr>
          </thead>
          <tbody>
            {allRows.map((row, i) => (
              <tr key={i} style={{ borderBottom: "0.5px solid hsl(var(--foreground) / 0.06)" }}>
                <td className="py-1.5 text-sm text-foreground/65">{row.label}</td>
                <td className="py-1.5 text-right tabular-nums text-sm text-foreground/65">{fmtCost(row.cost)}</td>
              </tr>
            ))}
            {total && (
              <>
                <tr style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.15)" }}>
                  <td className="pt-3 text-sm font-medium text-foreground">Total estimate</td>
                  <td className="pt-3 text-right tabular-nums text-sm font-medium text-foreground">{fmtCost(total, true)}</td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      )}

      {basedOn && (
        <p className="text-xs text-foreground/35">Based on: {basedOn}</p>
      )}

      {notes.length > 0 && (
        <div className="space-y-2 pt-2">
          <p className="text-xs font-medium uppercase tracking-widest text-foreground/65">Key notes</p>
          {notes.map((note, i) => (
            <div key={i} className="flex gap-2">
              <span className="text-foreground/30 mt-0.5 shrink-0">–</span>
              <p className="text-sm text-foreground/65 leading-relaxed">{note}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


const LOADING_MESSAGES = [
  "Calculating costs…",
  "Reading your workflow…",
  "Looking up service pricing…",
  "Running the numbers…",
  "Putting it together…",
];

const SAMPLE_RESULT = `Here's the estimated monthly cost breakdown for your AI support workflow:

| Component | Cost |
| --- | --- |
| n8n Cloud Starter | $20.00 |
| OpenAI (GPT-4o API) | $14.50 |
| Slack API (Incoming Webhook) | $0.00 |
| **Total** | **$34.50** |

Based on: 500 runs/mo · ~1k tokens per execution

### Key Notes
- Using GPT-4o-mini for email classification could save ~$8/mo
- n8n Starter includes 2,500 executions/mo — you have headroom
`;

const N8nCostEstimator = () => {
  const posthog = usePostHog();
  const [description, setDescription] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [executions, setExecutions] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const loadingInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status === "loading") {
      setLoadingStep(0);
      loadingInterval.current = setInterval(() => {
        setLoadingStep((s) => (s + 1) % LOADING_MESSAGES.length);
      }, 3000);
    } else {
      if (loadingInterval.current) clearInterval(loadingInterval.current);
    }
    return () => { if (loadingInterval.current) clearInterval(loadingInterval.current); };
  }, [status]);

  const canSubmit = description.trim().length > 0;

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
        const summary = `Workflow: "${name}". Nodes: ${nodeTypes.join(", ")}.`;
        setDescription(summary);
      } catch {
        setDescription(ev.target?.result as string);
      }
      setFileName(file.name);
    };
    reader.readAsText(file);
  };

  const handleEstimate = async () => {
    if (!canSubmit) return;
    setStatus("loading");
    setResult(null);
    posthog?.capture("n8n_estimate_requested", {
      via_file: Boolean(fileName),
      has_executions: Boolean(executions),
    });

    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: `web-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          description: `${description.trim()}${executions ? ` Expected monthly executions: ${executions}.` : ""}`,
          ...(executions ? { volume: parseInt(executions, 10) } : {}),
        }),
      });

      if (res.status === 429) {
        setStatus("rate_limited");
        posthog?.capture("n8n_estimate_result", { outcome: "rate_limited" });
        return;
      }

      if (!res.ok) {
        setStatus("error");
        posthog?.capture("n8n_estimate_result", { outcome: "error" });
        return;
      }

      const data = await res.json();
      if (data?.estimation) {
        setResult(data.estimation);
        setStatus("success");
        posthog?.capture("n8n_estimate_result", { outcome: "success" });
      } else {
        setStatus("error");
        posthog?.capture("n8n_estimate_result", { outcome: "error" });
      }
    } catch {
      setStatus("error");
      posthog?.capture("n8n_estimate_result", { outcome: "error" });
    }
  };

  const fillExample = () => {
    setFileName(null);
    setDescription("AI support workflow: monitors a Gmail inbox for support emails, classifies them with OpenAI GPT-4o, drafts a reply, and posts a daily summary to Slack.");
    setExecutions("500");
    posthog?.capture("n8n_sample_loaded");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-32 py-8 sm:py-12">
          {/* Top menu */}
          <div className="flex flex-col items-center gap-5 pt-0 mb-12 sm:flex-row sm:justify-between sm:gap-4">
            <PortfolioLogo />
            <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 sm:gap-4">
              <NavLink
                to="/"
                className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                Color Generator
              </NavLink>
              <NavLink
                to="/n8n-cost-estimator"
                className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                n8n Cost Estimator
              </NavLink>
              <NavLink
                to="/px-to-tailwind"
                className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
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
              Describe your workflow or attach the JSON export — get a monthly cost breakdown in seconds.
            </p>
          </header>

          {/* Divider */}
          <div className="mb-10 sm:mb-16" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

          {/* Two-column tool */}
          <div className="flex flex-col md:flex-row md:gap-12 lg:gap-0">
            {/* Left column: inputs */}
            <div className="md:w-1/2 space-y-9 md:pr-0 lg:pr-16">

              {/* Workflow input */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  Your Workflow
                </label>
                <div className="relative">
                  <textarea
                    value={fileName ? `[${fileName}]` : description}
                    onChange={(e) => { setDescription(e.target.value); setFileName(null); }}
                    placeholder="Describe what your workflow does and which services it uses — Gmail, Slack, OpenAI, Notion, etc. Or paste the exported JSON, or attach it below."
                    rows={5}
                    className="block w-full bg-transparent px-4 py-3 pb-10 text-sm text-foreground placeholder:text-foreground/50 outline-none transition-colors resize-none"
                    style={{ border: "1px solid hsl(var(--foreground) / 0.1)", borderRadius: "2px" }}
                    onFocus={(e) => (e.target.style.borderColor = "hsl(var(--foreground) / 0.4)")}
                    onBlur={(e) => (e.target.style.borderColor = "hsl(var(--foreground) / 0.1)")}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-3 right-3 text-foreground/40 hover:text-foreground/70 transition-colors"
                    title="Attach workflow JSON"
                  >
                    <Paperclip size={16} />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>
              </div>

              {/* Executions */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  Expected monthly runs
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={executions}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) setExecutions(e.target.value);
                  }}
                  placeholder="e.g. 30"
                  className="block w-56 bg-transparent px-4 py-3 text-4xl font-sans text-foreground placeholder:text-foreground/30 outline-none transition-colors"
                  style={{ border: "1px solid hsl(var(--foreground) / 0.1)", borderRadius: "2px" }}
                  onFocus={(e) => (e.target.style.borderColor = "hsl(var(--foreground) / 0.4)")}
                  onBlur={(e) => (e.target.style.borderColor = "hsl(var(--foreground) / 0.1)")}
                />
                <p className="text-xs text-foreground/55">Scheduled daily: 30 · Hourly: 720 · Webhook: depends on traffic · Leave blank if unsure</p>
              </div>

              {/* Button */}
              <button
                onClick={handleEstimate}
                disabled={!canSubmit || status === "loading"}
                className="bg-foreground text-background px-6 py-2.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {status === "loading" ? LOADING_MESSAGES[0] : "Estimate"}
              </button>
            </div>

            {/* Vertical divider */}
            <div className="hidden md:block" style={{ borderLeft: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

            {/* Right column: result */}
            <div className="md:w-1/2 md:pl-0 lg:pl-16 mt-12 md:mt-0">

              {status === "idle" && (
                <div className="space-y-6 px-6 py-6 rounded-[2px]" style={{ backgroundColor: "hsl(40 20% 97%)" }}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-medium uppercase tracking-widest text-foreground/50">Sample preview</p>
                    <button
                      type="button"
                      onClick={fillExample}
                      className="text-xs font-medium uppercase tracking-widest text-foreground/65 hover:text-foreground transition-colors"
                    >
                      Use this example
                    </button>
                  </div>
                  <CostBreakdown result={SAMPLE_RESULT} />
                  <p className="text-xs text-foreground/35 pt-2">
                    Fill in your workflow on the left to calculate yours.
                  </p>
                </div>
              )}

              {status === "loading" && (
                <div className="space-y-3">
                  <p className="text-sm text-foreground/50 transition-all duration-500">
                    {LOADING_MESSAGES[loadingStep]}
                  </p>
                  <div className="space-y-2">
                    {[100, 80, 90, 60].map((w, i) => (
                      <div
                        key={i}
                        className="h-3 animate-pulse rounded-[2px]"
                        style={{
                          width: `${w}%`,
                          backgroundColor: "hsl(var(--foreground) / 0.07)",
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {status === "rate_limited" && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">That's a lot of workflows.</p>
                  <p className="text-sm text-foreground/65">
                    The estimator has hit its daily limit. It resets at midnight UTC — come back tomorrow and we'll have your breakdown ready.
                  </p>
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

              {status === "success" && result && (() => {
                const parsed = parseCostText(result);
                const hasStructured = parsed.platform || parsed.services.length > 0 || parsed.total;
                return (
                  <div
                    className="space-y-6 px-6 py-6 rounded-[2px]"
                    style={{ backgroundColor: "hsl(40 20% 97%)" }}
                  >
                    <p className="text-xs font-medium uppercase tracking-widest text-foreground/65">Cost breakdown</p>
                    {hasStructured ? (
                      <CostBreakdown result={result} />
                    ) : (
                      <pre className="text-sm text-foreground/65 whitespace-pre-wrap font-sans leading-relaxed">{result}</pre>
                    )}
                    <p className="text-xs text-foreground/35 pt-2">
                      Estimates are indicative. Verify against official pricing pages before making financial decisions.
                    </p>
                  </div>
                );
              })()}

            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default N8nCostEstimator;
