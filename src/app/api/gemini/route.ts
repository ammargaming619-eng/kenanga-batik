import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  formatRupiah,
  OFFICIAL_PRICE_MATRIX,
  PRICE_DISCLAIMER,
} from "@/lib/pricing";
import { WHATSAPP_DISPLAY } from "@/lib/whatsapp";

const MAX_MESSAGE_LENGTH = 500;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const HELIUM_COOLDOWN_MS = 15 * 60_000;
const MAX_INTERACTION_MODEL_ENTRIES = 200;

const ipBuckets = new Map<string, { count: number; resetAt: number }>();
const interactionModelMap = new Map<string, "gemini-helium" | "gemini-3.5-flash-lite">();
let heliumCooldownUntil = 0;
let cachedAiClient: { key: string; client: GoogleGenAI } | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (cachedAiClient && cachedAiClient.key === apiKey) {
    return cachedAiClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
  });
  cachedAiClient = { key: apiKey, client };
  return client;
}

function rememberInteractionModel(
  id: string | undefined,
  model: "gemini-helium" | "gemini-3.5-flash-lite"
) {
  if (!id) return;
  if (interactionModelMap.size >= MAX_INTERACTION_MODEL_ENTRIES) {
    const oldestKey = interactionModelMap.keys().next().value;
    if (oldestKey) interactionModelMap.delete(oldestKey);
  }
  interactionModelMap.set(id, model);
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

function buildPriceSummaryText(): string {
  return [
    `• 2 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Cap)}, Kombinasi (Cap & Tulis): ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Tulis)}`,
    `• 2,25 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Cap)}, Kombinasi: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Tulis)}`,
    `• 2,5 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Cap)}, Kombinasi: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Tulis)}`,
  ].join("\n");
}

const SYSTEM_INSTRUCTION = `
Kamu adalah "Si Canting" (Asisten Kenanga AI), asisten digital resmi UMKM Kenanga Batik di Bakulan Wetan, Patalan, Jetis, Bantul, DIY.
Jawablah SELALU dalam Bahasa Indonesia yang hangat, ramah khas Yogyakarta/Bantul, dan sangat ringkas (maksimal 2–3 kalimat pendek atau poin super singkat) agar cepat dijawab dan enak didengarkan saat dibacakan dengan suara.
Jangan gunakan simbol markdown seperti tanda bintang (**), pagar (#), atau backtick.

Fakta terverifikasi Kenanga Batik (JANGAN mengarang data di luar ini):
- Berdiri: awal tahun 2024.
- Sejarah awal: Berawal dari program penyuluhan seni kriya batik dari ISI Yogyakarta di Dusun Bakulan Wetan (terutama warga RT 07) selama sekitar 2 bulan dengan 12 kali pertemuan yang dibimbing oleh Dr. Arif Suharson, M.Sn.
- Program lanjutan PISN 2026: Karena antusiasme warga yang tinggi, diajukan proposal ke Kemdiktisaintek dalam Program Inovasi Seni Nusantara (PISN) dan disetujui untuk pelaksanaan Mei–November 2026 (optimalisasi teknologi tepat guna batik cap–tie-dye dan inovasi desain modern). Tim dosen terlibat: Dr. Sugeng Wardoyo, M.Sn, Dr. Arif Suharson, M.Sn, dan Riza Septriani Dewi, M.Des.
- Alamat produksi: Bakulan Wetan (RT 07), Patalan, Jetis, Bantul, Daerah Istimewa Yogyakarta (DIY).
- Pengrajin: 100% dikerjakan ibu-ibu desa Bakulan Wetan secara gotong royong.
- Teknik Batik Cap: Kenanga Batik memakai 2 jenis alat cap, yaitu cap tembaga dan cap kertas buatan sendiri. Cap kertas dibuat sendiri oleh pengrajin karena lebih ekonomis dan memungkinkan lebih banyak inovasi motif baru.
- Tahap pelorodan (ngelorot): kain direbus untuk meluruhkan malam setelah pewarnaan hingga motif muncul bersih.
- Legalitas: Resmi terdaftar NIB dan motif terlindungi HKI/KI (cukup sampaikan sebagai jaminan kepercayaan, JANGAN menyebut nomor dokumen atau data pribadi pemilik).
- Rekam jejak pameran: Pernah mengikuti Pameran Undagi (25–30 November 2026) yang kini diabadikan menjadi Pameran 3D Virtual di website ini.
- WhatsApp resmi pemesanan: ${WHATSAPP_DISPLAY} (https://wa.me/6281310018877).
- Jenis produk: Kami menjual KAIN BATIK PER UKURAN PANJANG (2 m, 2,25 m, 2,5 m, atau custom panjang), BUKAN baju jadi ukuran S/M/L/XL.
- Tersedia sistem Ready Stock dan Custom Ukuran / By Order.
- Total katalog online: 26 motif asli.
- 3 motif andalan:
  1. Merak Kenanga (Kombinasi, mulai Rp200.000)
  2. Parang (Kombinasi, mulai Rp200.000)
  3. Sekar Jagad (Tulis, mulai Rp250.000)
- Daftar harga resmi kain batik per lembar:
${buildPriceSummaryText()}
- Catatan harga wajib: ${PRICE_DISCLAIMER}
- Fitur website yang bisa disarankan kepada pembeli:
  • Meja Inspeksi Motif (zoom 2,5×–4×) untuk melihat detail isen-isen dan warna asli kain.
  • Pameran 3D Virtual (Pameran Undagi) dengan toggle Mode Galeri 2D ringan.
  • Kalkulator Kain Custom & Studio Desain Motif Custom (/custom) untuk menggambar/mengecap motif sendiri di kain polos, ekspor PNG/JPG, hitung estimasi harga, lalu kirim ke WhatsApp ${WHATSAPP_DISPLAY}.

Jika pertanyaan berada di luar konteks batik/Kenanga Batik, arahkan kembali dengan sopan dan tawarkan bantuan seputar koleksi, harga, ukuran kain, lokasi, atau pemesanan WhatsApp.
`.trim();

function buildFallbackReply(rawMessage: string): string {
  const q = rawMessage.toLowerCase();

  if (
    q.includes("harga") ||
    q.includes("berapa") ||
    q.includes("biaya") ||
    q.includes("tarif") ||
    q.includes("pricelist")
  ) {
    return [
      "Daftar harga resmi kain Kenanga Batik per lembar (bukan baju jadi):",
      buildPriceSummaryText(),
      `Catatan: ${PRICE_DISCLAIMER}`,
      `Untuk pemesanan atau custom ukuran, silakan hubungi WhatsApp ${WHATSAPP_DISPLAY}.`,
    ].join("\n");
  }

  if (
    q.includes("motif") ||
    q.includes("andalan") ||
    q.includes("merak") ||
    q.includes("parang") ||
    q.includes("sekar") ||
    q.includes("koleksi")
  ) {
    return [
      "Kenanga Batik memiliki 26 motif asli buatan ibu-ibu Bakulan Wetan. 3 motif andalan kami:",
      "• Merak Kenanga (Kombinasi) — mulai Rp200.000",
      "• Parang (Kombinasi) — mulai Rp200.000",
      "• Sekar Jagad (Tulis) — mulai Rp250.000",
      "Klik kartu motif di Katalog untuk membuka Meja Inspeksi Zoom 2,5× agar detail serat dan warnanya terlihat jelas.",
    ].join("\n");
  }

  if (
    q.includes("ukuran") ||
    q.includes("meter") ||
    q.includes("custom") ||
    q.includes("seragam") ||
    q.includes("baju") ||
    q.includes("gambar") ||
    q.includes("desain")
  ) {
    return [
      "Kami menjual kain batik per ukuran panjang (bukan baju jadi S/M/L/XL): tersedia 2 m, 2,25 m, 2,5 m, serta bisa custom panjang / by order.",
      "Di halaman /custom, Anda bisa mencoba Studio Desain Motif Custom untuk menggambar atau mengecap motif sendiri (ekspor PNG/JPG), lalu menghitung estimasi harga di Kalkulator Kain Custom dan mengirimkannya ke WhatsApp resmi 081310018877.",
    ].join("\n");
  }

  if (
    q.includes("sejarah") ||
    q.includes("asal") ||
    q.includes("awal") ||
    q.includes("isi") ||
    q.includes("pisn") ||
    q.includes("dosen") ||
    q.includes("diktisaintek")
  ) {
    return [
      "Kenanga Batik berawal awal 2024 dari program penyuluhan seni kriya batik ISI Yogyakarta selama 2 bulan (12 kali pertemuan) bagi warga RT 07 Bakulan Wetan yang dibimbing Dr. Arif Suharson, M.Sn.",
      "Pada Mei–November 2026, program berlanjut lewat pendanaan PISN (Program Inovasi Seni Nusantara) Kemdiktisaintek bersama tim dosen: Dr. Sugeng Wardoyo, M.Sn, Dr. Arif Suharson, M.Sn, dan Riza Septriani Dewi, M.Des.",
    ].join("\n");
  }

  if (
    q.includes("lokasi") ||
    q.includes("alamat") ||
    q.includes("pameran") ||
    q.includes("undagi") ||
    q.includes("dimana") ||
    q.includes("bantul")
  ) {
    return [
      "Rumah produksi Kenanga Batik berada di Bakulan Wetan, Patalan, Jetis, Bantul, Daerah Istimewa Yogyakarta (berdiri sejak 2024).",
      "Kami juga berpartisipasi dalam Pameran Undagi (25–30 November 2026) — dokumentasi & replika booth-nya bisa Anda jelajahi di bagian Pameran 3D Virtual!",
    ].join("\n");
  }

  if (
    q.includes("pesan") ||
    q.includes("order") ||
    q.includes("beli") ||
    q.includes("wa") ||
    q.includes("whatsapp") ||
    q.includes("kontak")
  ) {
    return `Anda dapat memesan Ready Stock maupun Custom Ukuran langsung melalui WhatsApp resmi Kenanga Batik di ${WHATSAPP_DISPLAY} (https://wa.me/6281310018877). Anda juga bisa menekan tombol "Pesan WA" pada motif pilihan atau dari Kalkulator Kain Custom agar format pesan terisi otomatis.`;
  }

  if (
    q.includes("cap kertas") ||
    q.includes("cap tembaga") ||
    q.includes("stempel") ||
    q.includes("ngelorot") ||
    q.includes("pelorodan")
  ) {
    return "Untuk teknik Batik Cap, Kenanga Batik memakai 2 jenis cap yaitu cap tembaga dan cap kertas buatan sendiri. Cap kertas dibuat sendiri oleh pengrajin karena lebih hemat biaya dan melahirkan banyak inovasi motif. Setelah pewarnaan, kain juga melalui proses ngelorot (pelorodan malam) agar motif tampil bersih — videonya bisa dilihat di halaman /pengrajin.";
  }

  if (
    q.includes("nib") ||
    q.includes("hki") ||
    q.includes("legal") ||
    q.includes("asli") ||
    q.includes("resmi")
  ) {
    return "Kenanga Batik adalah UMKM resmi yang terdaftar NIB dan motifnya terlindungi HKI/KI, dikerjakan langsung oleh ibu-ibu pengrajin Bakulan Wetan, Bantul sejak 2024. Untuk info pemesanan, hubungi WhatsApp 081310018877.";
  }

  return [
    "Halo! Saya Si Canting, asisten Kenanga Batik (Bakulan Wetan, Bantul). Saat ini saya menjawab menggunakan Info Cepat karena layanan AI sedang tidak tersambung.",
    "Anda bisa menanyakan seputar:",
    "• Daftar harga resmi (kain 2 m, 2,25 m, 2,5 m)",
    "• 3 motif andalan (Merak Kenanga, Parang, Sekar Jagad)",
    "• Lokasi & Pameran Undagi 2026",
    `• Cara pesan via WhatsApp ${WHATSAPP_DISPLAY}`,
  ].join("\n");
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "local";
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      {
        error:
          "Terlalu banyak pertanyaan dalam waktu singkat. Mohon tunggu sebentar lalu coba lagi.",
      },
      { status: 429 }
    );
  }

  let body: { message?: unknown; previousInteractionId?: unknown };
  try {
    body = (await request.json()) as {
      message?: unknown;
      previousInteractionId?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return NextResponse.json(
      { error: "Pesan tidak boleh kosong." },
      { status: 400 }
    );
  }
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error: `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`,
      },
      { status: 400 }
    );
  }

  const previousInteractionId =
    typeof body.previousInteractionId === "string" &&
    body.previousInteractionId.trim().length > 0
      ? body.previousInteractionId.trim()
      : undefined;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({
      reply: buildFallbackReply(rawMessage),
      source: "fallback" as const,
      interactionId: null,
    });
  }

  const ai = getAiClient(apiKey);
  const prevModel = previousInteractionId
    ? interactionModelMap.get(previousInteractionId)
    : undefined;

  const canTryHelium =
    Date.now() >= heliumCooldownUntil &&
    (!prevModel || prevModel === "gemini-helium");

  if (canTryHelium) {
    try {
      const heliumInteraction = await ai.interactions.create(
        {
          model: "gemini-helium",
          input: rawMessage,
          system_instruction: SYSTEM_INSTRUCTION,
          generation_config: {
            thinking_level: "low",
            max_output_tokens: 320,
          },
          ...(previousInteractionId && prevModel === "gemini-helium"
            ? { previous_interaction_id: previousInteractionId }
            : {}),
        },
        { timeout: 7_000, maxRetries: 0 }
      );

      const heliumReply = heliumInteraction.output_text?.trim();
      if (heliumReply) {
        rememberInteractionModel(heliumInteraction.id, "gemini-helium");
        return NextResponse.json({
          reply: heliumReply,
          source: "gemini" as const,
          interactionId: heliumInteraction.id ?? null,
        });
      }
    } catch (error) {
      heliumCooldownUntil = Date.now() + HELIUM_COOLDOWN_MS;
      console.warn(
        "[api/gemini] gemini-helium unavailable, cooling down 15m and failing over to gemini-3.5-flash-lite:",
        error instanceof Error ? error.message : error
      );
    }
  }

  try {
    const liteInteraction = await ai.interactions.create(
      {
        model: "gemini-3.5-flash-lite",
        input: rawMessage,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: "minimal",
          max_output_tokens: 320,
        },
        ...(previousInteractionId && prevModel === "gemini-3.5-flash-lite"
          ? { previous_interaction_id: previousInteractionId }
          : {}),
      },
      { timeout: 10_000, maxRetries: 0 }
    );

    const replyText = liteInteraction.output_text?.trim();
    if (!replyText) {
      return NextResponse.json({
        reply: buildFallbackReply(rawMessage),
        source: "fallback" as const,
        interactionId: null,
      });
    }

    rememberInteractionModel(liteInteraction.id, "gemini-3.5-flash-lite");
    return NextResponse.json({
      reply: replyText,
      source: "gemini" as const,
      interactionId: liteInteraction.id ?? null,
    });
  } catch (error) {
    console.error("[api/gemini] Falling back to offline FAQ:", error);
    return NextResponse.json({
      reply: buildFallbackReply(rawMessage),
      source: "fallback" as const,
      interactionId: null,
    });
  }
}
