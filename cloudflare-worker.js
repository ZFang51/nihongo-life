// Nihongo Life personal TTS proxy. Configure Worker secrets: GOOGLE_TTS_API_KEY and APP_TOKEN.
const ALLOWED_ORIGIN = "https://zfang51.github.io";
const VOICES = { female: "ja-JP-Neural2-B", male: "ja-JP-Neural2-C" };
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": ALLOWED_ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, X-App-Token", "Vary": "Origin" };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden", { status: 403 });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
    if (!env.GOOGLE_TTS_API_KEY || !env.APP_TOKEN || request.headers.get("X-App-Token") !== env.APP_TOKEN) return new Response("Unauthorized", { status: 401, headers: cors });
    try {
      const body = await request.json();
      const text = String(body.text || "").trim();
      const voice = VOICES[body.voice] || VOICES.female;
      if (!text || text.length > 500) return new Response("Text must be 1-500 characters", { status: 400, headers: cors });
      const upstream = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${env.GOOGLE_TTS_API_KEY}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: { text }, voice: { languageCode: "ja-JP", name: voice }, audioConfig: { audioEncoding: "MP3", speakingRate: 0.88 } })
      });
      if (!upstream.ok) return new Response("TTS provider error", { status: 502, headers: cors });
      const data = await upstream.json();
      const binary = Uint8Array.from(atob(data.audioContent), c => c.charCodeAt(0));
      return new Response(binary, { status: 200, headers: { ...cors, "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
    } catch (err) {
      return new Response("Bad request", { status: 400, headers: cors });
    }
  }
};
