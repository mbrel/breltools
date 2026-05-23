import { useState, useRef, useEffect } from "react";
import { LinkedinLogo, Paperclip } from "@phosphor-icons/react";
import { NavLink } from "@/components/NavLink";
import logoSvg from "@/assets/logo.svg";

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

const parseCostText = (text: string): ParsedBreakdown => {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);

  // Extract all lines that contain a dollar amount
  const costLineRe = /^(.+?)\s{1,}\$?([\d,]+\.?\d*)\s*(?:\/\s*mo)?$/;
  const dollarRe = /\$[\d,]+\.?\d*/g;

  const platform: CostLine[] = [];
  const services: CostLine[] = [];
  let total: string | null = null;
  let basedOn: string | null = null;
  const notes: string[] = [];
  let inNotes = false;

  for (const line of lines) {
    // Notes section trigger
    if (/key notes?|optimization tips?|tips?:|notes?:/i.test(line) && !line.match(dollarRe)) {
      inNotes = true;
      continue;
    }

    if (inNotes) {
      const cleaned = line.replace(/^[-•*\d.]+\s*/, "").replace(/\*\*/g, "").trim();
      if (cleaned.length > 10) notes.push(cleaned);
      continue;
    }

    // Based on line
    if (/based on:/i.test(line)) {
      basedOn = line.replace(/based on:/i, "").trim();
      continue;
    }

    // Total line
    if (/total/i.test(line)) {
      const match = line.match(/\$[\d,]+\.?\d*/);
      if (match) total = match[0];
      continue;
    }

    // Cost line with dollar amount
    const dollars = line.match(/\$[\d,]+\.?\d*/g);
    if (dollars && dollars.length > 0) {
      const cost = dollars[dollars.length - 1];
      const label = line
        .replace(/\|/g, "")
        .replace(/\*\*/g, "")
        .replace(/\$[\d,]+\.?\d*.*/, "")
        .replace(/✅|🟢|🟡|🔴|💡|🤖|📡|💬/g, "")
        .trim()
        .replace(/\s+/g, " ");

      if (!label || label.length < 2) continue;

      if (/n8n|starter|pro cloud|enterprise/i.test(label)) {
        platform.push({ label, cost });
      } else {
        services.push({ label, cost });
      }
    }
  }

  return {
    platform: platform[0] ?? null,
    services,
    total,
    basedOn,
    notes: notes.slice(0, 5),
  };
};

const fmt = (cost: string) => {
  const num = parseFloat(cost.replace(/[^0-9.]/g, ""));
  return isNaN(num) ? cost : `$${num.toFixed(2)} / mo`;
};

const CostBreakdown = ({ result }: { result: string }) => {
  const { platform, services, total, basedOn, notes } = parseCostText(result);

  return (
    <div className="space-y-1">
      {platform && (
        <>
          <p className="text-xs font-medium uppercase tracking-widest text-foreground/35 pb-1">n8n platform</p>
          <div className="flex justify-between items-baseline pb-3">
            <span className="text-sm text-foreground/70">{platform.label}</span>
            <span className="text-sm text-foreground/70 tabular-nums">{fmt(platform.cost)}</span>
          </div>
        </>
      )}

      {services.length > 0 && (
        <>
          <p className="text-xs font-medium uppercase tracking-widest text-foreground/35 pb-1">External services</p>
          {services.map((s, i) => (
            <div key={i} className="flex justify-between items-baseline">
              <span className="text-sm text-foreground/70">{s.label}</span>
              <span className="text-sm text-foreground/70 tabular-nums">{fmt(s.cost)}</span>
            </div>
          ))}
        </>
      )}

      {total && (
        <>
          <div className="my-4" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.15)" }} />
          <div className="flex justify-between items-baseline">
            <span className="text-sm font-medium text-foreground">Total estimate</span>
            <span className="text-sm font-medium text-foreground tabular-nums">{fmt(total)}</span>
          </div>
        </>
      )}

      {basedOn && (
        <p className="text-xs text-foreground/35 pt-1">Based on: {basedOn}</p>
      )}

      {notes.length > 0 && (
        <div className="space-y-2 pt-6">
          <p className="text-xs font-medium uppercase tracking-widest text-foreground/35">Key notes</p>
          {notes.map((note, i) => (
            <p key={i} className="text-sm text-foreground/65 leading-relaxed">{note}</p>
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

const N8nCostEstimator = () => {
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
        return;
      }

      if (!res.ok) {
        setStatus("error");
        return;
      }

      const data = await res.json();
      if (data?.estimation) {
        setResult(data.estimation);
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-32 py-8 sm:py-12">
          {/* Top menu */}
          <div className="flex justify-end pt-0 mb-12">
            <nav className="flex gap-4">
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
                  How many times a month will it run?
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
                <p className="text-xs text-foreground/55">30 = once a day · 720 = once an hour · 1 = one-off</p>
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
                <p className="text-sm text-foreground/30">Your cost breakdown will appear here.</p>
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
                <div
                  className="p-5 space-y-2"
                  style={{
                    border: "1px solid hsl(var(--foreground) / 0.1)",
                    borderRadius: "2px",
                  }}
                >
                  <p className="text-sm font-medium text-foreground">That's a lot of workflows.</p>
                  <p className="text-sm text-foreground/65">
                    The estimator has hit its daily limit. It resets at midnight UTC — come back tomorrow and we'll have your breakdown ready.
                  </p>
                </div>
              )}

              {status === "error" && (
                <div
                  className="p-5 space-y-2"
                  style={{
                    border: "1px solid hsl(var(--foreground) / 0.1)",
                    borderRadius: "2px",
                  }}
                >
                  <p className="text-sm font-medium text-foreground">Something went wrong.</p>
                  <p className="text-sm text-foreground/65">
                    The estimator couldn't process your request. Try again in a moment — or export your workflow from n8n (⋮ → Download) and attach the JSON file.
                  </p>
                </div>
              )}

              {status === "success" && result && (
                <div className="space-y-6">
                  <p className="text-xs font-medium uppercase tracking-widest text-foreground/35">Cost breakdown</p>
                  <CostBreakdown result={result} />
                  <p className="text-xs text-foreground/35 pt-2">
                    Estimates are indicative. Verify against official pricing pages before making financial decisions.
                  </p>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer>
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-24">
          <div style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
          <div className="flex items-center justify-between py-16">
            <a href="https://martinaperez.com" target="_blank" rel="noopener noreferrer">
              <img src={logoSvg} alt="Martina Perez" className="h-3 hover:opacity-60 transition-opacity" />
            </a>
            <a
              href="https://www.linkedin.com/in/martinabrel/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-foreground/50 transition-colors"
            >
              <LinkedinLogo size={20} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default N8nCostEstimator;
