import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 30;

type Locale = "id" | "en";
type VoicePersonaId = "Sulafat" | "Vindemiatrix" | "Achird";

const MAX_TEXT_LENGTH = 420;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const MAX_CACHE_ENTRIES = 60;

const VOICE_CONFIGS: Record<Locale, Record<VoicePersonaId, { style: string }>> = {
  id: {
    Sulafat: {
      style:
        "warm, natural, friendly Indonesian conversational voice with gentle Yogyakarta hospitality, crisp pronunciation, brisk natural pace",
    },
    Vindemiatrix: {
      style:
        "gentle, calm, refined Indonesian female museum curator voice, clear natural Indonesian pronunciation, soothing intonation",
    },
    Achird: {
      style:
        "friendly, upbeat, lively Indonesian conversational voice, clear and approachable, brisk natural pace",
    },
  },
  en: {
    Sulafat: {
      style:
        "warm, natural, friendly English conversational museum guide voice, crisp clear English pronunciation with welcoming Indonesian heritage warmth, brisk natural pace",
    },
    Vindemiatrix: {
      style:
        "gentle, calm, refined English female art curator voice, clear articulate English pronunciation, soothing intonation",
    },
    Achird: {
      style:
        "friendly, upbeat, lively English conversational guide voice, clear and approachable, brisk natural pace",
    },
  },
};

const ipBuckets = new Map<string, { count: number; resetAt: number }>();
const audioCache = new Map<string, { bytes: Uint8Array; mimeType: string }>();
let cachedAiBetaClient: { key: string; client: GoogleGenAI } | null = null;

function getAiBetaClient(apiKey: string): GoogleGenAI {
  if (cachedAiBetaClient && cachedAiBetaClient.key === apiKey) {
    return cachedAiBetaClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta", timeout: 20_000 },
  });
  cachedAiBetaClient = { key: apiKey, client };
  return client;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (ipBuckets.size > 500) {
    for (const [key, entry] of ipBuckets.entries()) {
      if (entry.resetAt <= now) {
        ipBuckets.delete(key);
      }
    }
  }
  const existing = ipBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  existing.count += 1;
  return true;
}

function sanitizeForSpeech(raw: string, lang: Locale): string {
  if (lang === "en") {
    return raw
      .replace(/https?:\/\/wa\.me\/\S+/gi, "Kenanga Batik's official WhatsApp")
      .replace(/https?:\/\/\S+/gi, "our official link")
      .replace(/\/(koleksi|custom|pameran-3d|pengrajin|jejak)\b/gi, "the $1 page")
      .replace(/[•*#`_]/g, " ")
      .replace(/Rp\s?(\d+)[.,]000/gi, "$1 thousand rupiah")
      .replace(/2[.,]25\s?m\b/gi, "2.25 meters")
      .replace(/2[.,]5\s?m\b/gi, "2.5 meters")
      .replace(/(\d+)\s?m\b/gi, "$1 meters")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_TEXT_LENGTH);
  }

  return raw
    .replace(/https?:\/\/wa\.me\/\S+/gi, "WhatsApp resmi Kenanga Batik")
    .replace(/https?:\/\/\S+/gi, "tautan resmi kami")
    .replace(/\/(koleksi|custom|pameran-3d|pengrajin|jejak)\b/gi, "halaman $1")
    .replace(/[•*#`_]/g, " ")
    .replace(/Rp\s?(\d+)\.000/gi, "$1 ribu rupiah")
    .replace(/2,25\s?m\b/gi, "2 koma 25 meter")
    .replace(/2,5\s?m\b/gi, "2 koma 5 meter")
    .replace(/(\d+)\s?m\b/gi, "$1 meter")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "local";
}

function setCachedAudio(
  key: string,
  entry: { bytes: Uint8Array; mimeType: string }
) {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, entry);
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { fallback: true, error: "rate_limited" },
      { status: 200 }
    );
  }

  let body: { text?: unknown; voice?: unknown; lang?: unknown };
  try {
    body = (await request.json()) as {
      text?: unknown;
      voice?: unknown;
      lang?: unknown;
    };
  } catch {
    return NextResponse.json(
      { fallback: true, error: "invalid_json" },
      { status: 400 }
    );
  }

  const lang: Locale = body.lang === "en" ? "en" : "id";
  const rawText = typeof body.text === "string" ? body.text : "";
  const cleanText = sanitizeForSpeech(rawText, lang);
  if (!cleanText) {
    return NextResponse.json(
      { fallback: true, error: "empty_text" },
      { status: 400 }
    );
  }

  const requestedVoice = typeof body.voice === "string" ? body.voice : "Sulafat";
  const voiceKey: VoicePersonaId =
    requestedVoice === "Vindemiatrix" || requestedVoice === "Achird"
      ? requestedVoice
      : "Sulafat";
  const voiceMeta = VOICE_CONFIGS[lang][voiceKey];

  const cacheKey = `${lang}:${voiceKey}:${cleanText}`;
  const cached = audioCache.get(cacheKey);
  if (cached) {
    audioCache.delete(cacheKey);
    audioCache.set(cacheKey, cached);
    return new NextResponse(new Uint8Array(cached.bytes), {
      status: 200,
      headers: {
        "Content-Type": cached.mimeType,
        "Cache-Control": "private, max-age=3600",
        "X-TTS-Cache": "HIT",
      },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }

  try {
    const ai = getAiBetaClient(apiKey);
    const interaction = await ai.interactions.create(
      {
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "user_input",
            content: [
              {
                type: "text",
                text: cleanText,
                annotations: [
                  {
                    type: "speech_metadata",
                    style: voiceMeta.style,
                  },
                ],
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [{ voice: voiceKey }],
        },
      },
      { timeout: 15_000, maxRetries: 0 }
    );

    const base64Audio = interaction.output_audio?.data;
    if (!base64Audio) {
      return NextResponse.json({ fallback: true }, { status: 200 });
    }

    const mimeType = interaction.output_audio?.mime_type || "audio/wav";
    const buffer = Buffer.from(base64Audio, "base64");
    const bytes = new Uint8Array(buffer);

    setCachedAudio(cacheKey, { bytes, mimeType });

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "private, max-age=3600",
        "X-TTS-Cache": "MISS",
      },
    });
  } catch (error) {
    console.error("[api/tts] Studio TTS unavailable, using client fallback:", error);
    return NextResponse.json({ fallback: true }, { status: 200 });
  }
}
