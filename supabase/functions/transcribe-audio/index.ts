import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const MAX_BYTES = 20 * 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const len = Number(req.headers.get("content-length") || 0);
    if (len > MAX_BYTES) return json({ error: "Recording is too long." }, 413);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > MAX_BYTES) return json({ error: "No audio received." }, 400);
    if (!file.type.startsWith("audio/") && !file.type.startsWith("video/")) return json({ error: "Unexpected audio format." }, 400);

    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) return json({ error: "Transcription is not configured." }, 500);

    const up = new FormData();
    up.append("model", "openai/gpt-transcribe");
    up.append("file", file, file.name || "audio.webm");
    up.append("response_format", "json");
    up.append("stream", "true");
    up.append("languages", "es");
    up.append("languages", "en");
    up.append("keywords", "n8n, webhook, Gmail, Slack, OpenAI, Notion, Airtable, Google Sheets, HubSpot");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: up,
    });
    if (!res.ok || !res.body) {
      const t = await res.text();
      console.error("gateway error", res.status, t);
      if (res.status === 429) return json({ error: "rate_limited" }, 429);
      if (res.status === 402) return json({ error: "Out of AI credits." }, 402);
      return json({ error: "Couldn't transcribe the recording." }, res.status >= 500 ? 502 : res.status);
    }

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "", deltas = "", final: string | null = null;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        const d = line.slice(5).trim();
        if (!d || d === "[DONE]") continue;
        try {
          const e = JSON.parse(d);
          if (e.type === "transcript.text.delta" && typeof e.delta === "string") deltas += e.delta;
          else if (e.type === "transcript.text.done" && typeof e.text === "string") final = e.text;
          else if (e.type === "error") {
            console.error("stream error", d);
            return json({ error: "Couldn't transcribe the recording." }, 502);
          }
        } catch { /* partial */ }
      }
    }
    return json({ text: (final ?? deltas).trim() });
  } catch (e) {
    console.error(e);
    return json({ error: "Couldn't transcribe the recording." }, 500);
  }
});
