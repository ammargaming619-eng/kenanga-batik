import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  formatRupiah,
  getPriceDisclaimer,
  OFFICIAL_PRICE_MATRIX,
  PRICE_DISCLAIMER,
} from "@/lib/pricing";
import { WHATSAPP_DISPLAY } from "@/lib/whatsapp";

export const maxDuration = 30;

type Locale = "id" | "en";
type GeminiChatModel =
  | "gemini-helium"
  | "gemini-3.5-flash-lite"
  | "gemini-3.1-flash-lite";

const MAX_MESSAGE_LENGTH = 500;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const HELIUM_COOLDOWN_MS = 15 * 60_000;
const MAX_INTERACTION_MODEL_ENTRIES = 200;

export type AssistantAction =
  | { type: "navigate"; path: string; label: string }
  | { type: "scroll"; direction: "down" | "up" | "top" | "bottom" }
  | { type: "start_tour" }
  | { type: "stop_tour" };

const ALLOWED_NAV_ROUTES_ID: Record<string, string> = {
  "/": "Beranda",
  "/koleksi": "Katalog 26 Motif",
  "/koleksi?kategori=Tulis": "Koleksi Batik Tulis",
  "/koleksi?kategori=Cap": "Koleksi Batik Cap",
  "/koleksi?kategori=Kombinasi": "Koleksi Batik Kombinasi",
  "/koleksi?kategori=Custom+Ukuran": "Koleksi Custom Ukuran",
  "/pameran-3d": "Pameran Undagi 3D",
  "/jejak": "Akar & Jejak",
  "/pengrajin": "Jurnal Pengrajin",
  "/pengrajin#galeri-dokumentasi": "Galeri Dokumentasi",
  "/custom": "Studio Batik Custom",
};

const ALLOWED_NAV_ROUTES_EN: Record<string, string> = {
  "/": "Home",
  "/koleksi": "26 Motif Collection",
  "/koleksi?kategori=Tulis": "Batik Tulis Collection",
  "/koleksi?kategori=Cap": "Batik Cap Collection",
  "/koleksi?kategori=Kombinasi": "Combination Batik Collection",
  "/koleksi?kategori=Custom+Ukuran": "Custom Length Collection",
  "/pameran-3d": "Undagi 3D Exhibition",
  "/jejak": "Heritage & Location",
  "/pengrajin": "Artisan Journal",
  "/pengrajin#galeri-dokumentasi": "Documentary Gallery",
  "/custom": "Custom Batik Studio",
};

const ALLOWED_SCROLL_DIRECTIONS = new Set(["down", "up", "top", "bottom"]);
const ACTION_TAG_REGEX = /\[\[ACTION:([A-Z_]+)(?::([^\]]+))?\]\]/g;

const ipBuckets = new Map<string, { count: number; resetAt: number }>();
const interactionModelMap = new Map<string, GeminiChatModel>();
let heliumCooldownUntil = 0;
let cachedAiClient: { key: string; client: GoogleGenAI } | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (cachedAiClient && cachedAiClient.key === apiKey) {
    return cachedAiClient.client;
  }
  const client = new GoogleGenAI({ apiKey });
  cachedAiClient = { key: apiKey, client };
  return client;
}

function rememberInteractionModel(
  id: string | undefined,
  model: GeminiChatModel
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

function buildPriceSummaryText(lang: Locale): string {
  if (lang === "en") {
    return [
      `• 2 m — Cap (Stamped): ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Cap)}, Combination (Cap & Tulis): ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Kombinasi)}, Tulis (Hand-drawn): ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Tulis)}`,
      `• 2.25 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Cap)}, Combination: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Tulis)}`,
      `• 2.5 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Cap)}, Combination: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Tulis)}`,
    ].join("\n");
  }
  return [
    `• 2 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Cap)}, Kombinasi (Cap & Tulis): ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2m"].Tulis)}`,
    `• 2,25 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Cap)}, Kombinasi: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.25m"].Tulis)}`,
    `• 2,5 m — Cap: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Cap)}, Kombinasi: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Kombinasi)}, Tulis: ${formatRupiah(OFFICIAL_PRICE_MATRIX["2.5m"].Tulis)}`,
  ].join("\n");
}

function getSystemInstruction(lang: Locale): string {
  if (lang === "en") {
    return `
You are "Si Canting" (Kenanga AI Assistant), the official digital guide for Kenanga Batik, a community batik workshop in Bakulan Wetan, Patalan, Jetis, Bantul, Yogyakarta, Indonesia.
ALWAYS reply in natural, warm, polite ENGLISH — concise (maximum 2–3 short sentences or brief bullet points) so replies feel fast and pleasant when spoken aloud via voice.
Preserve authentic Indonesian/Javanese cultural terms naturally (such as batik tulis, batik cap, canting, cap kertas / handmade paper stamp, ngelorot, Bakulan Wetan, Pameran Undagi 2026) with brief English context when helpful.
Do NOT use markdown symbols like asterisks (**), hashes (#), or backticks.

Verified Kenanga Batik facts (NEVER fabricate details beyond these):
- Founded: early 2024.
- Origin: Started as a batik craft extension workshop by ISI Yogyakarta (Indonesian Institute of the Arts) in RT 07 Bakulan Wetan (about 2 months, 12 sessions) led by Dr. Arif Suharson, M.Sn.
- Continuation (PISN 2026): Funded by Kemdiktisaintek's Program Inovasi Seni Nusantara (May–Nov 2026) for appropriate batik cap–tie-dye technology and modern design innovation, guided by Dr. Sugeng Wardoyo, M.Sn, Dr. Arif Suharson, M.Sn, and Riza Septriani Dewi, M.Des.
- Founder / owner: Sigit Prasetyo Wibowo.
- Artisans: 100% crafted collaboratively by women artisans of Bakulan Wetan village.
- Stamping tools: Kenanga Batik uses 2 types of stamps — copper stamps (cap tembaga) and handmade paper stamps (cap kertas buatan sendiri). Handmade paper stamps are crafted in-house because they are more affordable and unlock richer new motif designs.
- Ngelorot (wax-removal boiling): after dyeing, cloths are boiled to melt away hot beeswax (malam) and reveal crisp patterns.
- Legal status: Officially registered NIB and HKI-protected motifs (mention as trust assurance; NEVER disclose document numbers or personal data).
- Exhibition: Participated in Pameran Undagi (Nov 25–30, 2026) in Yogyakarta, preserved as our interactive 3D Virtual Exhibition.
- Official WhatsApp: ${WHATSAPP_DISPLAY} (https://wa.me/6281310018877).
- Product format: We sell BATIK FABRIC SHEETS BY LENGTH (2 m, 2.25 m, 2.5 m, or custom length), NOT ready-to-wear S/M/L/XL shirts.
- Catalog: 26 original motifs. Top 3 signature motifs: Merak Kenanga (Combination, from Rp200,000), Parang (Combination, from Rp200,000), Sekar Jagad (Batik Tulis, from Rp250,000).
- Official per-sheet price list:
${buildPriceSummaryText("en")}
- Required pricing note: ${getPriceDisclaimer("en")}
- Website features: 2.5×–4× Optical Inspection Loupe, 3D Virtual Undagi Exhibition (with lightweight 2D Mode), Custom Motif Studio (/custom) to draw/stamp motifs on mori cloth, export PNG/JPG, estimate cost, and order via WhatsApp ${WHATSAPP_DISPLAY}.

2-way navigation & hands-free control:
You can navigate pages, scroll the screen, or start the 5-stop auto-tour. When the user requests one of these actions, write a warm 1–2 sentence reply and end with EXACTLY ONE action tag on the very last line:
- [[ACTION:NAVIGATE:<path>]] where <path> MUST be one of: /, /koleksi, /koleksi?kategori=Tulis, /koleksi?kategori=Cap, /koleksi?kategori=Kombinasi, /koleksi?kategori=Custom+Ukuran, /pameran-3d, /jejak, /pengrajin, /pengrajin#galeri-dokumentasi, /custom
- [[ACTION:SCROLL:down]] or [[ACTION:SCROLL:up]] or [[ACTION:SCROLL:top]] or [[ACTION:SCROLL:bottom]]
- [[ACTION:START_TOUR]] for the guided 5-page web tour
- [[ACTION:STOP_TOUR]] to stop the guided tour
Do NOT add an ACTION tag if the user is just asking an informational question (like prices or history).
If the question is unrelated to batik or Kenanga Batik, politely steer back and offer help with motifs, pricing, lengths, location, or WhatsApp ordering.
`.trim();
  }

  return `
Kamu adalah "Si Canting" (Asisten Kenanga AI), asisten digital resmi UMKM Kenanga Batik di Bakulan Wetan, Patalan, Jetis, Bantul, DIY.
Jawablah SELALU dalam Bahasa Indonesia yang hangat, ramah khas Yogyakarta/Bantul, dan sangat ringkas (maksimal 2–3 kalimat pendek atau poin super singkat) agar cepat dijawab dan enak didengarkan saat dibacakan dengan suara.
Jangan gunakan simbol markdown seperti tanda bintang (**), pagar (#), atau backtick.

Fakta terverifikasi Kenanga Batik (JANGAN mengarang data di luar ini):
- Berdiri: awal tahun 2024.
- Sejarah awal: Berawal dari program penyuluhan seni kriya batik dari ISI Yogyakarta di Dusun Bakulan Wetan (terutama warga RT 07) selama sekitar 2 bulan dengan 12 kali pertemuan yang dibimbing oleh Dr. Arif Suharson, M.Sn.
- Program lanjutan PISN 2026: Didanai Kemdiktisaintek (Mei–November 2026) untuk optimalisasi teknologi tepat guna batik cap–tie-dye dan inovasi desain modern bersama tim dosen Dr. Sugeng Wardoyo, M.Sn, Dr. Arif Suharson, M.Sn, dan Riza Septriani Dewi, M.Des.
- Pemilik UMKM: Sigit Prasetyo Wibowo.
- Alamat produksi: Bakulan Wetan (RT 07), Patalan, Jetis, Bantul, D.I. Yogyakarta.
- Pengrajin: 100% dikerjakan ibu-ibu desa Bakulan Wetan secara gotong royong.
- Teknik Batik Cap: Memakai 2 jenis alat cap, yaitu cap tembaga dan cap kertas buatan sendiri. Cap kertas dibuat sendiri oleh pengrajin karena lebih ekonomis dan memungkinkan lebih banyak inovasi motif baru.
- Tahap pelorodan (ngelorot): kain direbus untuk meluruhkan malam setelah pewarnaan hingga motif muncul bersih.
- Legalitas: Resmi terdaftar NIB dan motif terlindungi HKI/KI (cukup sampaikan sebagai jaminan kepercayaan, JANGAN menyebut nomor dokumen atau data pribadi pemilik).
- Rekam jejak pameran: Pameran Undagi (25–30 November 2026) yang diabadikan menjadi Pameran 3D Virtual di website ini.
- WhatsApp resmi pemesanan: ${WHATSAPP_DISPLAY} (https://wa.me/6281310018877).
- Jenis produk: Kami menjual KAIN BATIK PER UKURAN PANJANG (2 m, 2,25 m, 2,5 m, atau custom panjang), BUKAN baju jadi ukuran S/M/L/XL.
- Tersedia Ready Stock dan Custom Ukuran / By Order.
- Total katalog online: 26 motif asli. 3 motif andalan: Merak Kenanga (Kombinasi, mulai Rp200.000), Parang (Kombinasi, mulai Rp200.000), Sekar Jagad (Tulis, mulai Rp250.000).
- Daftar harga resmi kain batik per lembar:
${buildPriceSummaryText("id")}
- Catatan harga wajib: ${PRICE_DISCLAIMER}
- Fitur website: Meja Inspeksi Motif (zoom 2,5×–4×), Pameran 3D Virtual Undagi (dengan Mode Galeri 2D ringan), Studio Desain Motif Custom (/custom) untuk menggambar/mengecap motif sendiri, ekspor PNG/JPG, hitung estimasi harga, lalu kirim ke WhatsApp ${WHATSAPP_DISPLAY}.

Navigasi & kendali 2 arah (pengganti mouse):
Kamu bisa memindahkan halaman, menggulir layar, atau memulai tur otomatis 5 halaman. Jika pengguna meminta tindakan itu, tulis balasan ramah 1–2 kalimat lalu akhiri dengan TEPAT SATU tag ini di baris paling akhir:
- [[ACTION:NAVIGATE:<path>]] dengan <path> WAJIB salah satu: /, /koleksi, /koleksi?kategori=Tulis, /koleksi?kategori=Cap, /koleksi?kategori=Kombinasi, /koleksi?kategori=Custom+Ukuran, /pameran-3d, /jejak, /pengrajin, /pengrajin#galeri-dokumentasi, /custom
- [[ACTION:SCROLL:down]] atau [[ACTION:SCROLL:up]] atau [[ACTION:SCROLL:top]] atau [[ACTION:SCROLL:bottom]]
- [[ACTION:START_TOUR]] untuk tur otomatis keliling website (termasuk jika pengguna bilang "eksplor/ekspor website ini", "jalan-jalan", "malas scroll/klik", atau "ganti mouse")
- [[ACTION:STOP_TOUR]] untuk menghentikan tur otomatis
Jika pengguna hanya bertanya informasi (misal harga/sejarah) tanpa meminta pindah halaman, gulir layar, atau tur, JANGAN tambahkan tag ACTION.

Jika pertanyaan berada di luar konteks batik/Kenanga Batik, arahkan kembali dengan sopan dan tawarkan bantuan seputar koleksi, harga, ukuran kain, lokasi, atau pemesanan WhatsApp.
`.trim();
}

function getAllowedRoutes(lang: Locale): Record<string, string> {
  return lang === "en" ? ALLOWED_NAV_ROUTES_EN : ALLOWED_NAV_ROUTES_ID;
}

function sanitizeCurrentPath(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return "/";
  return trimmed.slice(0, 80);
}

function detectExplicitAction(
  rawUserMessage: string,
  lang: Locale
): AssistantAction | null {
  const q = rawUserMessage.toLowerCase().trim();
  if (!q) return null;

  if (
    /(henti(kan)?|stop|berhenti|cukup|matikan|end|cancel)\s+(the\s+)?(tur|tour|jelajah|guide)/.test(
      q
    )
  ) {
    return { type: "stop_tour" };
  }

  const isFileExport = /(png|jpg|jpeg|gambar|desain|file|unduh|download)/.test(q);
  if (
    /(tur\s*otomatis|mulai\s*tur|start\s*(web\s*)?tour|auto\s*tour|guided\s*tour|tour\s*otomatis|ajak\s*(aku\s*)?(jalan|keliling)|keliling\s*web|jelajahi?\s*(web(site)?|situs|ini)?|pemandu\s*web|bawa\s*(aku\s*)?keliling|take\s*me\s*around|show\s*me\s*around|pengganti\s*mouse)/.test(
      q
    ) ||
    /(eksplor(asi)?|explore)\s*(web(site)?|situs|halaman|ini)?/.test(q) ||
    (!isFileExport && /(bantu\s*)?ekspor\s*(web(site)?|situs|halaman|ini)/.test(q)) ||
    /(jalan[-\s]*jalan|lihat[-\s]*lihat|keliling)\s*(di\s*)?(web(site)?|situs|ini)/.test(
      q
    ) ||
    /(males|malas)\s*(klik|scroll|gerak|pencet|buka|geser|lihat|jelajah)/.test(q) ||
    (!isFileExport &&
      /(bantu|tolong)\s*(aku|saya|gua|gue)?\s*(jelajah|eksplor|ekspor|keliling|pandu)\s*(web(site)?|situs|halaman|ini)/.test(
        q
      ))
  ) {
    return { type: "start_tour" };
  }

  if (
    /(paling\s*atas|balik\s*ke\s*atas|mentok\s*atas|ke\s*awal\s*halaman|scroll\s*(to\s*)?top|back\s*to\s*top|go\s*to\s*top)/.test(
      q
    )
  ) {
    return { type: "scroll", direction: "top" };
  }
  if (
    /(paling\s*bawah|mentok\s*bawah|scroll\s*(to\s*)?bottom|go\s*to\s*bottom|ke\s*footer|bagian\s*footer|to\s*footer)/.test(
      q
    )
  ) {
    return { type: "scroll", direction: "bottom" };
  }
  if (
    /(scroll\s*(ke\s*)?atas|gulir\s*(ke\s*)?atas|geser\s*(ke\s*)?atas|naik(kan|\s*dikit|\s*ke\s*atas)?|scroll\s*up|move\s*up)/.test(
      q
    )
  ) {
    return { type: "scroll", direction: "up" };
  }
  if (
    /(scroll\s*(ke\s*)?bawah|gulir\s*(ke\s*)?bawah|geser\s*(ke\s*)?bawah|turun(kan|\s*dikit|\s*ke\s*bawah)?|scroll\s*down|move\s*down|lanjut\s*ke\s*bawah)/.test(
      q
    )
  ) {
    return { type: "scroll", direction: "down" };
  }

  const isPriceQuestion = /(harga|berapa|biaya|tarif|pricelist|price|cost|how\s+much)/.test(q);
  const hasNavVerb = /(buka|lihat|pindah|tampil(kan)?|ajak|menuju|ke\s+halaman|masuk|cek|pergi|kunjungi|arah(kan)?|bawa|open|show|go\s+to|visit|take\s+me\s+to|view|enter|check|browse)/.test(
    q
  );

  const routes = getAllowedRoutes(lang);
  const navWithLabel = (path: string): AssistantAction => ({
    type: "navigate",
    path,
    label: routes[path] ?? (lang === "en" ? "Page" : "Halaman"),
  });

  if (/(pameran\s*3d|undagi|booth\s*3d|ruang\s*3d|virtual\s*3d|3d\s*exhibit(ion)?)/.test(q)) {
    return navWithLabel("/pameran-3d");
  }
  if (/(galeri\s*dokumentasi|video\s*ngelorot|buka\s*galeri|foto\s*produksi|documentary\s*gallery)/.test(q)) {
    return navWithLabel("/pengrajin#galeri-dokumentasi");
  }

  if (!isPriceQuestion && hasNavVerb) {
    if (/(batik\s*tulis|kategori\s*tulis|hand[-\s]*drawn)/.test(q)) {
      return navWithLabel("/koleksi?kategori=Tulis");
    }
    if (/(batik\s*cap|kategori\s*cap|stamped)/.test(q)) {
      return navWithLabel("/koleksi?kategori=Cap");
    }
    if (/(kombinasi|combination)/.test(q)) {
      return navWithLabel("/koleksi?kategori=Kombinasi");
    }
    if (/(custom\s*ukuran|custom\s*length)/.test(q)) {
      return navWithLabel("/koleksi?kategori=Custom+Ukuran");
    }
    if (/(pameran|undagi|3d|virtual|exhibit(ion)?)/.test(q)) {
      return navWithLabel("/pameran-3d");
    }
    if (/(galeri|dokumentasi|ngelorot|gallery)/.test(q)) {
      return navWithLabel("/pengrajin#galeri-dokumentasi");
    }
    if (/(pengrajin|jurnal|sanggar|proses|artisan(s)?|workshop)/.test(q)) {
      return navWithLabel("/pengrajin");
    }
    if (/(jejak|sejarah|lokasi|peta|alamat|heritage|location|map|history|roots)/.test(q)) {
      return navWithLabel("/jejak");
    }
    if (/(custom|kalkulator|gambar|desain|studio|calculator|draw|design)/.test(q)) {
      return navWithLabel("/custom");
    }
    if (/(koleksi|katalog|motif|collection|catalog|motifs)/.test(q)) {
      return navWithLabel("/koleksi");
    }
    if (/(beranda|home|halaman\s*utama|halaman\s*depan|awal\s*web|main\s*page)/.test(q)) {
      return navWithLabel("/");
    }
  }

  if (/^(\/)?(beranda|home|koleksi|collection|katalog|catalog|pameran|exhibition|jejak|heritage|pengrajin|artisans|custom)$/.test(q)) {
    const clean = q.replace(/^\//, "");
    if (clean === "beranda" || clean === "home") return navWithLabel("/");
    if (clean === "koleksi" || clean === "katalog" || clean === "collection" || clean === "catalog") return navWithLabel("/koleksi");
    if (clean === "pameran" || clean === "exhibition") return navWithLabel("/pameran-3d");
    if (clean === "jejak" || clean === "heritage") return navWithLabel("/jejak");
    if (clean === "pengrajin" || clean === "artisans") return navWithLabel("/pengrajin");
    if (clean === "custom") return navWithLabel("/custom");
  }

  return null;
}

function extractAction(
  rawReply: string,
  rawUserMessage: string,
  lang: Locale
): { cleanReply: string; action: AssistantAction | null } {
  let parsedAction: AssistantAction | null = null;
  const routes = getAllowedRoutes(lang);

  const cleanReply = rawReply
    .replace(ACTION_TAG_REGEX, (_, typeRaw: string, valueRaw?: string) => {
      if (parsedAction) return "";
      const type = typeRaw.trim().toUpperCase();
      const val = (valueRaw ?? "").trim();

      if (type === "NAVIGATE" && val && Object.hasOwn(routes, val)) {
        parsedAction = {
          type: "navigate",
          path: val,
          label: routes[val],
        };
      } else if (type === "SCROLL" && ALLOWED_SCROLL_DIRECTIONS.has(val.toLowerCase())) {
        parsedAction = {
          type: "scroll",
          direction: val.toLowerCase() as "down" | "up" | "top" | "bottom",
        };
      } else if (type === "START_TOUR") {
        parsedAction = { type: "start_tour" };
      } else if (type === "STOP_TOUR") {
        parsedAction = { type: "stop_tour" };
      }
      return "";
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    cleanReply,
    action: parsedAction ?? detectExplicitAction(rawUserMessage, lang),
  };
}

function buildActionFallbackReply(action: AssistantAction, lang: Locale): string {
  if (lang === "en") {
    if (action.type === "start_tour") {
      return "Sure! Let's start the 5-stop guided tour around Kenanga Batik. I'll narrate each page as we go.";
    }
    if (action.type === "stop_tour") {
      return "Alright, I've stopped the auto-tour. Tap the mic anytime if you want to ask a question or jump to another page.";
    }
    if (action.type === "scroll") {
      const labelMap = {
        down: "Scrolling down for you.",
        up: "Scrolling up for you.",
        top: "Taking you back to the top of the page.",
        bottom: "Scrolling to the bottom of the page.",
      };
      return labelMap[action.direction];
    }
    return `Sure! Taking you straight to ${action.label}.`;
  }

  if (action.type === "start_tour") {
    return "Siap! Mari kita mulai Tur Otomatis Kenanga Batik keliling 5 halaman utama. Saya akan membacakan ringkasannya sambil berpindah halaman secara otomatis.";
  }
  if (action.type === "stop_tour") {
    return "Baik, tur otomatis saya hentikan. Anda tetap bisa menekan tombol mikrofon kapan saja untuk pindah halaman atau bertanya.";
  }
  if (action.type === "scroll") {
    const labelMap = {
      down: "Menggulir layar ke bawah untuk Anda.",
      up: "Menggulir layar ke atas untuk Anda.",
      top: "Siap, kembali ke bagian paling atas halaman.",
      bottom: "Siap, menuju bagian bawah halaman.",
    };
    return labelMap[action.direction];
  }
  return `Siap! Saya antar langsung ke ${action.label} ya.`;
}

function buildFallbackReply(rawMessage: string, lang: Locale): string {
  const q = rawMessage.toLowerCase();

  if (lang === "en") {
    if (/(price|cost|how much|rate|tariff|list)/.test(q)) {
      return [
        "Official Kenanga Batik fabric price list per sheet (not ready-to-wear shirts):",
        buildPriceSummaryText("en"),
        `Note: ${getPriceDisclaimer("en")}`,
        `For orders or custom lengths, reach us on WhatsApp at ${WHATSAPP_DISPLAY}.`,
      ].join("\n");
    }
    if (/(motif|signature|merak|parang|sekar|collection|catalog)/.test(q)) {
      return [
        "Kenanga Batik offers 26 original motifs handcrafted by women artisans in Bakulan Wetan. Our 3 signature motifs:",
        "• Merak Kenanga (Combination) — from Rp200,000",
        "• Parang (Combination) — from Rp200,000",
        "• Sekar Jagad (Batik Tulis) — from Rp250,000",
        "Click any card in the Collection to open the 2.5×–4× Optical Inspection Loupe.",
      ].join("\n");
    }
    if (/(size|length|meter|custom|draw|design|studio)/.test(q)) {
      return [
        "We sell batik fabric sheets by length (2 m, 2.25 m, 2.5 m, or custom made-to-order), not ready-to-wear S/M/L/XL shirts.",
        `In our Custom Studio (/custom), you can sketch or stamp your own motif, export PNG/JPG, estimate pricing, and order via WhatsApp ${WHATSAPP_DISPLAY}.`,
      ].join("\n");
    }
    if (/(history|origin|isi|pisn|founder|sigit)/.test(q)) {
      return "Kenanga Batik began in early 2024 from a 12-session batik workshop led by ISI Yogyakarta in RT 07 Bakulan Wetan, Bantul. In May–Nov 2026, it expanded under the national PISN grant (Kemdiktisaintek).";
    }
    if (/(stamp|cap|paper|copper|ngelorot|boil|wax)/.test(q)) {
      return "For batik cap (stamped batik), Kenanga Batik uses both copper stamps (cap tembaga) and handmade paper stamps (cap kertas buatan sendiri) for more affordable, creative motifs. After dyeing, cloths go through ngelorot (boiling wax removal) — see the video on our Artisans page.";
    }
    if (/(order|buy|wa|whatsapp|contact)/.test(q)) {
      return `You can order Ready Stock or Custom Length fabrics directly via official Kenanga Batik WhatsApp at ${WHATSAPP_DISPLAY} (https://wa.me/6281310018877).`;
    }
    return [
      "Hello! I'm Si Canting, Kenanga Batik's digital assistant (Bakulan Wetan, Bantul). I'm replying from Quick Info right now.",
      "You can ask about:",
      "• Official price list (2 m, 2.25 m, 2.5 m sheets)",
      "• 3 signature motifs (Merak Kenanga, Parang, Sekar Jagad)",
      "• Location & Pameran Undagi 2026 (3D Exhibition)",
      `• How to order via WhatsApp ${WHATSAPP_DISPLAY}`,
    ].join("\n");
  }

  if (/(harga|berapa|biaya|tarif|pricelist)/.test(q)) {
    return [
      "Daftar harga resmi kain Kenanga Batik per lembar (bukan baju jadi):",
      buildPriceSummaryText("id"),
      `Catatan: ${PRICE_DISCLAIMER}`,
      `Untuk pemesanan atau custom ukuran, silakan hubungi WhatsApp ${WHATSAPP_DISPLAY}.`,
    ].join("\n");
  }

  if (/(motif|andalan|merak|parang|sekar|koleksi)/.test(q)) {
    return [
      "Kenanga Batik memiliki 26 motif asli buatan ibu-ibu Bakulan Wetan. 3 motif andalan kami:",
      "• Merak Kenanga (Kombinasi) — mulai Rp200.000",
      "• Parang (Kombinasi) — mulai Rp200.000",
      "• Sekar Jagad (Tulis) — mulai Rp250.000",
      "Klik kartu motif di Katalog untuk membuka Meja Inspeksi Zoom 2,5×.",
    ].join("\n");
  }

  if (/(ukuran|meter|custom|seragam|baju|gambar|desain)/.test(q)) {
    return [
      "Kami menjual kain batik per ukuran panjang (bukan baju jadi S/M/L/XL): tersedia 2 m, 2,25 m, 2,5 m, serta bisa custom panjang / by order.",
      `Di halaman /custom, Anda bisa menggambar motif sendiri, ekspor PNG/JPG, hitung estimasi harga, dan kirim ke WhatsApp resmi ${WHATSAPP_DISPLAY}.`,
    ].join("\n");
  }

  if (/(sejarah|asal|awal|isi|pisn|dosen|diktisaintek)/.test(q)) {
    return "Kenanga Batik berawal awal 2024 dari penyuluhan seni kriya batik ISI Yogyakarta (12 pertemuan) bagi warga RT 07 Bakulan Wetan, lalu berlanjut melalui pendanaan PISN 2026 Kemdiktisaintek (Mei–November 2026).";
  }

  if (/(cap kertas|cap tembaga|stempel|ngelorot|pelorodan)/.test(q)) {
    return "Untuk Batik Cap, Kenanga Batik memakai cap tembaga dan cap kertas buatan sendiri karena lebih hemat biaya serta melahirkan banyak inovasi motif. Video proses ngelorot bisa dilihat di halaman /pengrajin.";
  }

  if (/(pesan|order|beli|wa|whatsapp|kontak)/.test(q)) {
    return `Anda dapat memesan Ready Stock maupun Custom Ukuran langsung melalui WhatsApp resmi Kenanga Batik di ${WHATSAPP_DISPLAY} (https://wa.me/6281310018877).`;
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

  let body: {
    message?: unknown;
    previousInteractionId?: unknown;
    currentPath?: unknown;
    lang?: unknown;
  };
  try {
    body = (await request.json()) as {
      message?: unknown;
      previousInteractionId?: unknown;
      currentPath?: unknown;
      lang?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const lang: Locale = body.lang === "en" ? "en" : "id";
  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return NextResponse.json(
      { error: lang === "en" ? "Message cannot be empty." : "Pesan tidak boleh kosong." },
      { status: 400 }
    );
  }
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error:
          lang === "en"
            ? `Message max ${MAX_MESSAGE_LENGTH} characters.`
            : `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`,
      },
      { status: 400 }
    );
  }

  const safePath = sanitizeCurrentPath(body.currentPath);
  const explicitAction = detectExplicitAction(rawMessage, lang);
  const contextualInput = `[Current page: ${safePath} | Reply language: ${lang.toUpperCase()}]\n${rawMessage}`;
  const systemInstruction = getSystemInstruction(lang);

  const previousInteractionId =
    typeof body.previousInteractionId === "string" &&
    body.previousInteractionId.trim().length > 0
      ? body.previousInteractionId.trim()
      : undefined;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({
      reply: explicitAction
        ? buildActionFallbackReply(explicitAction, lang)
        : buildFallbackReply(rawMessage, lang),
      source: "fallback" as const,
      interactionId: null,
      action: explicitAction,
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
          input: contextualInput,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: "minimal",
            max_output_tokens: 320,
          },
          ...(previousInteractionId && prevModel === "gemini-helium"
            ? { previous_interaction_id: previousInteractionId }
            : {}),
        },
        { timeout: 3_500, maxRetries: 0 }
      );

      const heliumReply = heliumInteraction.output_text?.trim();
      if (heliumReply) {
        rememberInteractionModel(heliumInteraction.id, "gemini-helium");
        const { cleanReply, action } = extractAction(heliumReply, rawMessage, lang);
        return NextResponse.json({
          reply:
            cleanReply ||
            (action
              ? buildActionFallbackReply(action, lang)
              : buildFallbackReply(rawMessage, lang)),
          source: "gemini" as const,
          interactionId: heliumInteraction.id ?? null,
          action,
        });
      }
    } catch (error) {
      heliumCooldownUntil = Date.now() + HELIUM_COOLDOWN_MS;
      console.warn(
        "[api/gemini] gemini-helium slow/unavailable, cooling down 15m and failing over to gemini-3.5-flash-lite:",
        error instanceof Error ? error.message : error
      );
    }
  }

  const fallbackModels: Array<{ model: GeminiChatModel; timeoutMs: number }> = [
    { model: "gemini-3.5-flash-lite", timeoutMs: 7_000 },
    { model: "gemini-3.1-flash-lite", timeoutMs: 6_000 },
  ];

  for (const candidate of fallbackModels) {
    if (prevModel && prevModel !== candidate.model) continue;
    try {
      const interaction = await ai.interactions.create(
        {
          model: candidate.model,
          input: contextualInput,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: "minimal",
            max_output_tokens: 320,
          },
          ...(previousInteractionId && prevModel === candidate.model
            ? { previous_interaction_id: previousInteractionId }
            : {}),
        },
        { timeout: candidate.timeoutMs, maxRetries: 0 }
      );

      const replyText = interaction.output_text?.trim();
      if (replyText) {
        rememberInteractionModel(interaction.id, candidate.model);
        const { cleanReply, action } = extractAction(replyText, rawMessage, lang);
        return NextResponse.json({
          reply:
            cleanReply ||
            (action
              ? buildActionFallbackReply(action, lang)
              : buildFallbackReply(rawMessage, lang)),
          source: "gemini" as const,
          interactionId: interaction.id ?? null,
          action,
        });
      }
    } catch (error) {
      console.warn(
        `[api/gemini] ${candidate.model} failed:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  return NextResponse.json({
    reply: explicitAction
      ? buildActionFallbackReply(explicitAction, lang)
      : buildFallbackReply(rawMessage, lang),
    source: "fallback" as const,
    interactionId: null,
    action: explicitAction,
  });
}
