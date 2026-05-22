import { useState, useRef } from "react";
import { LinkedinLogo, Paperclip } from "@phosphor-icons/react";
import { NavLink } from "@/components/NavLink";
import logoSvg from "@/assets/logo.svg";

const FREQUENCY_OPTIONS = [
  { value: "once", label: "One-off" },
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const WEBHOOK_URL = "https://mbrel.app.n8n.cloud/webhook/estimate-workflow-cost";

type Status = "idle" | "loading" | "success" | "error" | "rate_limited";

const N8nCostEstimator = () => {
  const [description, setDescription] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [frequency, setFrequency] = useState("daily");
  const [volume, setVolume] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<string | null>(null);

  const canSubmit = description.trim().length > 0;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setDescription(ev.target?.result as string);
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
          description: `${description.trim()} Frequency: ${frequency}.${volume ? ` Scale: ${volume} items per execution.` : ""}`,
          frequency,
          ...(volume ? { volume: parseInt(volume, 10) } : {}),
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
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-32 py-16 sm:py-24">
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
          <header className="mb-16 sm:mb-28">
            <h1 className="font-display text-5xl sm:text-[56px] font-semibold leading-[1.1] tracking-tight text-foreground">
              n8n Workflow
              <br />
              Cost Estimator
            </h1>
            <p className="mt-4 text-base text-foreground/65">
              Paste your workflow URL or describe what it does — get a monthly cost breakdown in seconds.
            </p>
          </header>

          {/* Divider */}
          <div className="mb-16 sm:mb-24" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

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
                    placeholder="Describe what your workflow does and which services it uses — Gmail, Slack, OpenAI, Notion, etc. Or attach the exported JSON."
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

              {/* Frequency */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  How often does it run?
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FREQUENCY_OPTIONS.map((f) => (
                    <button
                      key={f.value}
                      onClick={() => setFrequency(f.value)}
                      className={`px-2.5 py-0.5 text-sm font-medium rounded-[2px] transition-colors ${
                        frequency === f.value
                          ? "bg-foreground text-background"
                          : "bg-transparent text-foreground/65 hover:text-foreground"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Volume */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  What's the scale?
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={volume}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) setVolume(e.target.value);
                  }}
                  placeholder="e.g. 3000"
                  className="block w-56 bg-transparent px-4 py-3 text-4xl font-sans text-foreground placeholder:text-foreground/30 outline-none transition-colors"
                  style={{ border: "1px solid hsl(var(--foreground) / 0.1)", borderRadius: "2px" }}
                  onFocus={(e) => (e.target.style.borderColor = "hsl(var(--foreground) / 0.4)")}
                  onBlur={(e) => (e.target.style.borderColor = "hsl(var(--foreground) / 0.1)")}
                />
                <p className="text-xs text-foreground/55">How much does it process each time it runs? e.g. 3,000 emails, 50 Notion rows, 1 Slack message</p>
              </div>

              {/* Button */}
              <button
                onClick={handleEstimate}
                disabled={!canSubmit || status === "loading"}
                className="bg-foreground text-background px-6 py-2.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {status === "loading" ? "Estimating…" : "Estimate"}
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
                  <p className="text-sm text-foreground/50">Calculating costs…</p>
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
                <div className="space-y-4">
                  <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                    Cost breakdown
                  </label>
                  <div
                    className="p-5 text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap font-mono"
                    style={{
                      border: "1px solid hsl(var(--foreground) / 0.1)",
                      borderRadius: "2px",
                      fontSize: "12px",
                      lineHeight: "1.7",
                    }}
                  >
                    {result}
                  </div>
                  <p className="text-xs text-foreground/35">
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
