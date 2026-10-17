const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM = `You estimate the monthly running cost of n8n automation workflows.
Given a workflow description (or a list of node types), list every third-party service the workflow uses EXCEPT n8n itself.
For each service give a realistic cost per single workflow run in USD (e.g. LLM tokens, email sends, SMS) and any fixed monthly fee in USD (e.g. a paid SaaS plan that is strictly required). Free APIs (Slack webhooks, Gmail, Google Sheets) cost 0.
Assume typical token usage (~1-2k tokens per LLM call) unless stated. Use current public list prices.
Also give up to 3 short, practical cost-saving notes (each under 140 characters). Be concise.`;

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "services", "notes"],
  properties: {
    summary: { type: "string" },
    services: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "cost_per_run_usd", "fixed_monthly_usd"],
        properties: {
          name: { type: "string" },
          cost_per_run_usd: { type: "number" },
          fixed_monthly_usd: { type: "number" },
        },
      },
    },
    notes: { type: "array", items: { type: "string" } },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const { description } = await req.json();
    if (typeof description !== "string" || !description.trim()) return json({ error: "Description is required." }, 400);
    if (description.length > 20000) return json({ error: "Description is too long." }, 400);

    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) return json({ error: "AI is not configured." }, 500);

    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        "Lovable-API-Key": key,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        stream: true,
        store: false,
        reasoning: { effort: "low" },
        instructions: SYSTEM,
        input: [{ role: "user", content: description.trim() }],
        text: { format: { type: "json_schema", name: "estimate", strict: true, schema } },
      }),
    });

    if (!res.ok || !res.body) {
      const text = await res.text();
      console.error("gateway error", res.status, text);
      if (res.status === 429) return json({ error: "rate_limited" }, 429);
      if (res.status === 402) return json({ error: "The estimator is out of AI credits." }, 402);
      return json({ error: "The estimator couldn't process your request." }, res.status >= 500 ? 502 : res.status);
    }

    // Consume SSE stream, accumulate output text
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let out = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const evt = JSON.parse(data);
          if (evt.type === "response.output_text.delta" && typeof evt.delta === "string") out += evt.delta;
          if (evt.type === "error" || evt.type === "response.failed") {
            console.error("stream error", data);
            return json({ error: "The estimator couldn't process your request." }, 502);
          }
        } catch { /* partial */ }
      }
    }

    const parsed = JSON.parse(out);
    return json({ estimate: parsed });
  } catch (e) {
    console.error(e);
    return json({ error: "The estimator couldn't process your request." }, 500);
  }
});
