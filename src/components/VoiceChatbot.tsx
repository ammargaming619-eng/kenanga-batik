"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Compass,
  Loader2,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { buildWhatsAppUrl, WHATSAPP_DISPLAY } from "@/lib/whatsapp";
import type { AssistantAction } from "@/app/api/gemini/route";
import { useLanguage } from "./LanguageProvider";
import SiCantingMascot, { type MascotMood } from "./SiCantingMascot";

export type PanelMode = "voice" | "chat";

type ChatRole = "assistant" | "user";
type ReplySource = "gemini" | "fallback";

interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  source?: ReplySource;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

const QUICK_PROMPTS = [
  "Tur Otomatis Web",
  "Daftar harga kain",
  "Motif andalan",
  "Buka Pameran 3D",
  "Cara pesan WA",
] as const;

const VOICE_TOPICS = [
  "Tur Otomatis Web",
  "Daftar harga kain",
  "Motif andalan",
  "Buka Pameran 3D",
] as const;

interface TourStop {
  path: string;
  label: string;
  hash?: string;
  scrollY?: number;
  narration: string;
}

const TOUR_STOPS_ID: readonly TourStop[] = [
  {
    path: "/",
    label: "Beranda",
    scrollY: 0,
    narration:
      "Perhentian satu, Beranda Kenanga Batik. Di sini Anda melihat enam motif andalan pada carousel utama, Meja Inspeksi zoom dua koma lima kali, serta Lookbook Joglo bertirai kain asli dari Bakulan Wetan, Bantul.",
  },
  {
    path: "/koleksi",
    label: "Katalog 26 Motif",
    scrollY: 340,
    narration:
      "Perhentian dua, Katalog dua puluh enam motif asli. Anda bisa memfilter teknik Tulis, Kombinasi, dan Cap — menggunakan cap tembaga dan cap kertas buatan sendiri — lalu membuka zoom optik untuk melihat serat kain.",
  },
  {
    path: "/pameran-3d",
    label: "Pameran Undagi 3D",
    scrollY: 0,
    narration:
      "Perhentian tiga, Pameran Virtual Undagi. Ini replika tiga dimensi booth Kenanga Batik dari pameran November dua ribu dua puluh enam, lengkap dengan tombol Mode Galeri dua dimensi yang ringan.",
  },
  {
    path: "/pengrajin",
    hash: "galeri-dokumentasi",
    label: "Jurnal Pengrajin",
    narration:
      "Perhentian empat, Jurnal Pengrajin dan Galeri Dokumentasi. Lihat kisah ibu-ibu Bakulan Wetan, dua puluh foto kegiatan termasuk cap kertas buatan sendiri, serta empat video dokumenter termasuk proses ngelorot.",
  },
  {
    path: "/custom",
    label: "Studio Custom & WA",
    scrollY: 0,
    narration:
      "Perhentian terakhir, Studio Desain Motif Custom. Anda bisa menggambar atau mengecap motif sendiri, mengunduh PNG atau JPG, menghitung estimasi harga kain per meter, lalu langsung memesan ke WhatsApp nol delapan satu tiga, satu nol nol satu, delapan delapan tujuh tujuh.",
  },
];

const TOUR_STOPS_EN: readonly TourStop[] = [
  {
    path: "/",
    label: "Home",
    scrollY: 0,
    narration:
      "Stop one, Kenanga Batik Home. Here you see six signature motifs on the turntable, our two point five times inspection loupe, and the Joglo Lookbook draped in authentic cloth from Bakulan Wetan, Bantul.",
  },
  {
    path: "/koleksi",
    label: "26 Motif Catalog",
    scrollY: 340,
    narration:
      "Stop two, our catalog of twenty-six original motifs. Filter by batik tulis, combination, and batik cap — crafted with copper stamps and handmade paper stamps — then zoom in to inspect the weave.",
  },
  {
    path: "/pameran-3d",
    label: "Undagi 3D Exhibit",
    scrollY: 0,
    narration:
      "Stop three, the Undagi Virtual Exhibition. Explore a three-dimensional replica of our real booth from November twenty twenty-six, complete with a lightweight two-dimensional gallery mode.",
  },
  {
    path: "/pengrajin",
    hash: "galeri-dokumentasi",
    label: "Artisan Journal",
    narration:
      "Stop four, the Artisan Journal and Documentary Gallery. Meet the women artisans of Bakulan Wetan, browse twenty documentary photos including handmade paper stamps, and watch four archive videos including ngelorot wax boiling.",
  },
  {
    path: "/custom",
    label: "Custom Studio & WA",
    scrollY: 0,
    narration:
      "Final stop, our Custom Motif Studio. Sketch or stamp your own motif, export PNG or JPG, estimate your fabric sheet cost by length, and order directly on WhatsApp zero eight one three, one zero zero one, eight eight seven seven.",
  },
];

type VoicePersonaId = "Sulafat" | "Vindemiatrix" | "Achird";

const VOICE_PERSONA_IDS: ReadonlyArray<VoicePersonaId> = [
  "Sulafat",
  "Vindemiatrix",
  "Achird",
];

function getContextualAction(
  text: string,
  lang: "id" | "en"
): ContextualAction | null {
  const q = text.toLowerCase();
  if (q.includes("pameran") || q.includes("undagi") || q.includes("3d") || q.includes("exhibit")) {
    return {
      href: "/pameran-3d",
      label: lang === "en" ? "Enter 3D Exhibition" : "Masuk Pameran 3D",
    };
  }
  if (q.includes("kalkulator") || q.includes("custom") || q.includes("ukuran") || q.includes("calculator") || q.includes("studio")) {
    return {
      href: "/custom",
      label: lang === "en" ? "Custom Fabric Quote" : "Hitung Kain Custom",
    };
  }
  if (q.includes("sejarah") || q.includes("pengrajin") || q.includes("pisn") || q.includes("artisan") || q.includes("ngelorot")) {
    return {
      href: "/pengrajin",
      label: lang === "en" ? "Artisan Stories" : "Cerita Pengrajin",
    };
  }
  if (
    q.includes("motif") ||
    q.includes("katalog") ||
    q.includes("catalog") ||
    q.includes("collection") ||
    q.includes("merak") ||
    q.includes("parang") ||
    q.includes("sekar")
  ) {
    return {
      href: "/koleksi",
      label: lang === "en" ? "Explore 26 Motifs" : "Jelajahi 26 Motif",
    };
  }
  return null;
}

function formatTextForSpeech(raw: string, lang: "id" | "en"): string {
  if (lang === "en") {
    return raw
      .replace(/https?:\/\/wa\.me\/\S+/gi, "Kenanga Batik's official WhatsApp")
      .replace(/https?:\/\/\S+/gi, "our official link")
      .replace(/[•*#`]/g, " ")
      .replace(/Rp\s?(\d+)[.,]000/gi, "$1 thousand rupiah")
      .replace(/\s+/g, " ")
      .trim();
  }
  return raw
    .replace(/https?:\/\/wa\.me\/\S+/gi, "WhatsApp resmi Kenanga Batik")
    .replace(/https?:\/\/\S+/gi, "tautan resmi kami")
    .replace(/[•*#`]/g, " ")
    .replace(/Rp\s?(\d+)\.000/gi, "$1 ribu rupiah")
    .replace(/\s+/g, " ")
    .trim();
}

function pickVoiceForLang(lang: "id" | "en"): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  if (lang === "en") {
    const isEng = (v: SpeechSynthesisVoice) => {
      const code = v.lang.toLowerCase().replace("_", "-");
      return code === "en-us" || code === "en-gb" || code.startsWith("en-");
    };
    const engVoices = voices.filter(isEng);
    if (!engVoices.length) return null;
    return (
      engVoices.find((v) => /natural|neural|aria|jenny|samantha|google us english/i.test(v.name)) ??
      engVoices.find((v) => v.lang.toLowerCase().replace("_", "-") === "en-us") ??
      engVoices[0]
    );
  }

  const isIndo = (v: SpeechSynthesisVoice) => {
    const code = v.lang.toLowerCase().replace("_", "-");
    return code === "id-id" || /^id\b/.test(code) || /indonesian|bahasa indonesia/i.test(v.name);
  };

  const indoVoices = voices.filter(isIndo);
  if (!indoVoices.length) return null;

  return (
    indoVoices.find((v) => /gadis|ardi|natural|neural/i.test(v.name)) ??
    indoVoices.find((v) => /google bahasa indonesia/i.test(v.name)) ??
    indoVoices.find((v) => v.lang.toLowerCase().replace("_", "-") === "id-id") ??
    indoVoices[0]
  );
}

interface VoiceChatbotProps {
  open: boolean;
  mode: PanelMode;
  onChangeMode: (mode: PanelMode) => void;
  onClose: () => void;
  onReopen?: (mode?: PanelMode) => void;
}

interface ContextualAction {
  href: string;
  label: string;
}

export default function VoiceChatbot({
  open,
  mode,
  onChangeMode,
  onClose,
  onReopen,
}: VoiceChatbotProps) {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const tourStops = isEn ? TOUR_STOPS_EN : TOUR_STOPS_ID;
  const welcomeMessage: ChatMessage = {
    id: "welcome",
    role: "assistant",
    text: dict.assistant.welcome,
    source: "fallback",
  };
  const prefersReduced = Boolean(useReducedMotion());
  const router = useRouter();
  const pathname = usePathname() || "/";

  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isPreparingVoice, setIsPreparingVoice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<VoicePersonaId>("Sulafat");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [speakReplies, setSpeakReplies] = useState(true);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  // Co-Pilot Mini Dock & Auto-Tour states
  const [docked, setDocked] = useState(false);
  const [dockCaption, setDockCaption] = useState(
    "Siap memandu Anda keliling Kenanga Batik."
  );
  const [tourActive, setTourActive] = useState(false);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(min-width: 640px)");
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const ttsAbortRef = useRef<AbortController | null>(null);
  const finalVoiceTranscriptRef = useRef("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const tourAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tourScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tourGenRef = useRef(0);
  const tourActiveRef = useRef(false);
  const tourPausedRef = useRef(false);
  const tourIndexRef = useRef(0);
  const dockedRef = useRef(false);
  const speakRepliesRef = useRef(true);

  useEffect(() => {
    tourActiveRef.current = tourActive;
  }, [tourActive]);

  useEffect(() => {
    tourPausedRef.current = tourPaused;
  }, [tourPaused]);

  useEffect(() => {
    tourIndexRef.current = tourIndex;
  }, [tourIndex]);

  useEffect(() => {
    dockedRef.current = docked;
  }, [docked]);

  useEffect(() => {
    speakRepliesRef.current = speakReplies;
  }, [speakReplies]);

  const clearTourTimers = useCallback(() => {
    if (tourAdvanceTimerRef.current) {
      clearTimeout(tourAdvanceTimerRef.current);
      tourAdvanceTimerRef.current = null;
    }
    if (tourScrollTimerRef.current) {
      clearTimeout(tourScrollTimerRef.current);
      tourScrollTimerRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPreparingVoice(false);
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, []);

  const stopTour = useCallback(
    (keepDocked = true) => {
      tourGenRef.current += 1;
      clearTourTimers();
      setTourActive(false);
      setTourPaused(false);
      tourActiveRef.current = false;
      tourPausedRef.current = false;
      if (!keepDocked) {
        setDocked(false);
        dockedRef.current = false;
      }
    },
    [clearTourTimers]
  );

  const handleCloseDock = useCallback(() => {
    stopTour(false);
    stopSpeaking();
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript("");
  }, [stopSpeaking, stopTour]);

  const handleClose = useCallback(() => {
    if (!tourActiveRef.current && !dockedRef.current) {
      stopSpeaking();
    }
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript("");
    onClose();
  }, [onClose, stopSpeaking]);

  const scrollToHashWithRetry = useCallback((hash: string, attempt = 0) => {
    if (typeof document === "undefined") return;
    const el = document.getElementById(hash);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (attempt < 10) {
      tourScrollTimerRef.current = setTimeout(() => {
        scrollToHashWithRetry(hash, attempt + 1);
      }, 180);
    }
  }, []);

  const performNavigate = useCallback(
    (rawPath: string, targetScrollY?: number) => {
      const [baseAndQuery, hashPart] = rawPath.split("#");
      const targetUrl = baseAndQuery || "/";

      clearTourTimers();

      const applyPostScroll = () => {
        if (hashPart) {
          scrollToHashWithRetry(hashPart, 0);
        } else if (typeof targetScrollY === "number") {
          window.scrollTo({ top: targetScrollY, behavior: "smooth" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };

      const baseOnly = targetUrl.split("?")[0] || "/";
      const isSameRoute = pathname === baseOnly && !targetUrl.includes("?");

      if (!isSameRoute) {
        router.push(targetUrl, { scroll: !hashPart && !targetScrollY });
        tourScrollTimerRef.current = setTimeout(applyPostScroll, 550);
      } else {
        tourScrollTimerRef.current = setTimeout(applyPostScroll, 120);
      }
    },
    [clearTourTimers, pathname, router, scrollToHashWithRetry]
  );

  const performScroll = useCallback(
    (direction: "down" | "up" | "top" | "bottom") => {
      if (typeof window === "undefined") return;
      if (direction === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (direction === "bottom") {
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: "smooth",
        });
      } else {
        const delta = Math.round(window.innerHeight * 0.72);
        window.scrollBy({
          top: direction === "down" ? delta : -delta,
          behavior: "smooth",
        });
      }
    },
    []
  );

  useEffect(() => {
    const hasSpeech = Boolean(
      window.SpeechRecognition || window.webkitSpeechRecognition
    );
    setVoiceSupported(hasSpeech);
    const cache = audioCacheRef.current;

    // Warm up browser voice list in case fallback TTS is needed
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      clearTourTimers();
      ttsAbortRef.current?.abort();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, [clearTourTimers]);

  // Close drawer gracefully on Escape key & stop active TTS/mic
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [handleClose, open]);

  useEffect(() => {
    if (open && mode === "chat") {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, isLoading, mode]);

  // Auto-stop active speech/mic/tour and reset context whenever ID/EN language switches
  const prevLangRef = useRef(lang);
  useEffect(() => {
    if (prevLangRef.current === lang) return;
    prevLangRef.current = lang;
    stopTour(false);
    stopSpeaking();
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript("");
    setVoiceNotice(null);
    setInteractionId(null);
    setMessages([{ id: "welcome", role: "assistant", text: dict.assistant.welcome, source: "fallback" }]);
    setDockCaption(dict.assistant.dockIdleCaption);
  }, [dict.assistant.dockIdleCaption, dict.assistant.welcome, lang, stopSpeaking, stopTour]);

  function speakWithBrowserFallback(
    clean: string,
    messageId: string,
    onDone?: (didPlay: boolean) => void
  ) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice(
        isEn
          ? "This browser does not support speech playback."
          : "Browser ini belum mendukung pemutar suara."
      );
      onDone?.(false);
      return;
    }

    const matchedVoice = pickVoiceForLang(lang);
    if (!matchedVoice) {
      setVoiceNotice(
        isEn
          ? "Studio voice is unavailable and no English voice pack was found in this browser."
          : "Suara studio sedang tidak aktif & browser belum memiliki paket suara Bahasa Indonesia."
      );
      setIsPreparingVoice(false);
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      onDone?.(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.voice = matchedVoice;
    utterance.lang = matchedVoice.lang || (isEn ? "en-US" : "id-ID");
    utterance.rate = 1.02;
    utterance.pitch = 1.0;

    let started = false;
    utterance.onstart = () => {
      started = true;
      setIsPreparingVoice(false);
      setIsSpeaking(true);
      setSpeakingMessageId(messageId);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      onDone?.(started);
    };
    utterance.onerror = () => {
      setIsPreparingVoice(false);
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      onDone?.(false);
    };

    window.speechSynthesis.speak(utterance);
  }

  function playStudioAudioUrl(
    url: string,
    messageId: string,
    cleanFallback: string,
    onDone?: (didPlay: boolean) => void
  ) {
    const audio = new Audio(url);
    audioRef.current = audio;

    audio.onplay = () => {
      setIsPreparingVoice(false);
      setIsSpeaking(true);
      setSpeakingMessageId(messageId);
    };
    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      onDone?.(true);
    };
    audio.onerror = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      setIsPreparingVoice(false);
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      speakWithBrowserFallback(cleanFallback, messageId, onDone);
    };

    void audio.play().catch(() => {
      setIsPreparingVoice(false);
      setIsSpeaking(false);
      setSpeakingMessageId(null);
      setVoiceNotice(
        isEn
          ? "Tap Play Voice to listen to the reply."
          : "Ketuk tombol Putar Suara untuk mendengarkan jawaban."
      );
      onDone?.(false);
    });
  }

  async function speakText(
    text: string,
    messageId: string,
    forceSpeak = false,
    voiceOverride?: VoicePersonaId,
    onDone?: (didPlay: boolean) => void
  ) {
    if (!speakRepliesRef.current && !forceSpeak) {
      onDone?.(false);
      return;
    }

    const clean = formatTextForSpeech(text, lang);
    if (!clean) {
      onDone?.(false);
      return;
    }

    stopSpeaking();
    setVoiceNotice(null);

    const activeVoice = voiceOverride ?? selectedVoice;
    const cacheKey = `${lang}:${activeVoice}:${clean}`;
    const cachedUrl = audioCacheRef.current.get(cacheKey);
    if (cachedUrl) {
      playStudioAudioUrl(cachedUrl, messageId, clean, onDone);
      return;
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    setIsPreparingVoice(true);
    setSpeakingMessageId(messageId);

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, voice: activeVoice, lang }),
        signal: controller.signal,
      });

      const contentType = response.headers.get("content-type") || "";
      if (response.ok && contentType.startsWith("audio/")) {
        const blob = await response.blob();
        if (controller.signal.aborted) return;

        const objectUrl = URL.createObjectURL(blob);
        audioCacheRef.current.set(cacheKey, objectUrl);
        playStudioAudioUrl(objectUrl, messageId, clean, onDone);
        return;
      }

      if (controller.signal.aborted) return;
      setIsPreparingVoice(false);
      speakWithBrowserFallback(clean, messageId, onDone);
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      setIsPreparingVoice(false);
      speakWithBrowserFallback(clean, messageId, onDone);
    } finally {
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
      }
    }
  }

  function runTourStop(index: number) {
    if (index >= tourStops.length) {
      tourGenRef.current += 1;
      clearTourTimers();
      setTourActive(false);
      setTourPaused(false);
      tourActiveRef.current = false;
      tourPausedRef.current = false;
      const doneText = dict.assistant.tourDone;
      setDockCaption(doneText);
      const doneId = `tour-done-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: doneId, role: "assistant", text: doneText, source: "fallback" },
      ]);
      if (speakRepliesRef.current) {
        void speakText(doneText, doneId, true);
      }
      return;
    }

    const stop = tourStops[index];
    const currentGen = tourGenRef.current + 1;
    tourGenRef.current = currentGen;
    clearTourTimers();

    setTourIndex(index);
    tourIndexRef.current = index;
    setTourActive(true);
    tourActiveRef.current = true;
    setTourPaused(false);
    tourPausedRef.current = false;
    setDocked(true);
    dockedRef.current = true;
    setDockCaption(stop.narration);

    const stopPath = stop.hash ? `${stop.path}#${stop.hash}` : stop.path;
    performNavigate(stopPath, stop.scrollY);

    const msgId = `tour-${index}-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: msgId, role: "assistant", text: stop.narration, source: "fallback" },
    ]);

    const scheduleNext = (didPlayAudio = false) => {
      if (tourGenRef.current !== currentGen) return;
      if (!tourActiveRef.current || tourPausedRef.current) return;
      const delay = didPlayAudio ? 1500 : 5200;
      tourAdvanceTimerRef.current = setTimeout(() => {
        if (tourGenRef.current !== currentGen) return;
        if (!tourActiveRef.current || tourPausedRef.current) return;
        runTourStop(index + 1);
      }, delay);
    };

    if (speakRepliesRef.current) {
      void speakText(stop.narration, msgId, true, undefined, scheduleNext);
    } else {
      scheduleNext(false);
    }
  }

  function startTour() {
    onClose();
    setDocked(true);
    dockedRef.current = true;
    runTourStop(0);
  }

  function handleToggleTourPause() {
    if (!tourActiveRef.current) return;
    if (tourPausedRef.current) {
      setTourPaused(false);
      tourPausedRef.current = false;
      runTourStop(tourIndexRef.current);
    } else {
      tourGenRef.current += 1;
      clearTourTimers();
      stopSpeaking();
      setTourPaused(true);
      tourPausedRef.current = true;
    }
  }

  function handleSkipTourStop() {
    if (!tourActiveRef.current) return;
    stopSpeaking();
    runTourStop(tourIndexRef.current + 1);
  }

  function executeAction(action: AssistantAction | null | undefined, replyText: string) {
    if (!action) return false;

    if (action.type === "start_tour") {
      startTour();
      return true;
    }

    if (action.type === "stop_tour") {
      stopTour(true);
      setDockCaption(replyText);
      return false;
    }

    if (action.type === "navigate") {
      stopTour(true);
      setDocked(true);
      dockedRef.current = true;
      setDockCaption(replyText);
      onClose();
      performNavigate(action.path);
      return false;
    }

    if (action.type === "scroll") {
      setDocked(true);
      dockedRef.current = true;
      setDockCaption(replyText);
      onClose();
      performScroll(action.direction);
      return false;
    }

    return false;
  }

  async function sendMessage(
    rawText: string,
    options?: { fromVoice?: boolean; fromDock?: boolean }
  ) {
    const text = rawText.trim();
    if (!text || isLoading) return;

    stopSpeaking();

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setInterimTranscript("");
    setIsLoading(true);
    setVoiceNotice(null);

    if (options?.fromDock) {
      setDockCaption(isEn ? `Processing: "${text}"` : `Memproses: "${text}"`);
    }

    // Fast-path: instant 0ms response for Auto-Tour chip
    if (/^(tur\s+otomatis\s+web|start\s+web\s+tour)$/i.test(text)) {
      setIsLoading(false);
      startTour();
      return;
    }

    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          previousInteractionId: interactionId ?? undefined,
          currentPath: pathname,
          lang,
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        source?: ReplySource;
        interactionId?: string | null;
        action?: AssistantAction | null;
        error?: string;
      };

      const replyText =
        data.reply ??
        data.error ??
        `Maaf, terjadi kendala sementara. Silakan hubungi WhatsApp resmi kami di ${WHATSAPP_DISPLAY}.`;

      if (data.interactionId) {
        setInteractionId(data.interactionId);
      }

      const assistantId = `a-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          text: replyText,
          source: data.source ?? "fallback",
        },
      ]);

      const startedTour = executeAction(data.action, replyText);
      if (startedTour) {
        return;
      }

      setDockCaption(replyText);

      const autoSpeak =
        Boolean(options?.fromVoice) ||
        Boolean(options?.fromDock) ||
        Boolean(data.action) ||
        (mode === "voice" && speakRepliesRef.current);
      void speakText(replyText, assistantId, autoSpeak);
    } catch {
      const errText = `Koneksi sedang terganggu. Anda tetap dapat menghubungi kami langsung lewat WhatsApp ${WHATSAPP_DISPLAY}.`;
      const errId = `e-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: errId,
          role: "assistant",
          text: errText,
          source: "fallback",
        },
      ]);
      setDockCaption(errText);
      if (options?.fromVoice || options?.fromDock) {
        void speakText(errText, errId, true);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function handleToggleVoice(fromDock = false) {
    if (!voiceSupported) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return;

    if (tourActiveRef.current && !tourPausedRef.current) {
      tourGenRef.current += 1;
      clearTourTimers();
      setTourPaused(true);
      tourPausedRef.current = true;
    }

    stopSpeaking();
    finalVoiceTranscriptRef.current = "";
    setInterimTranscript("");

    try {
      const recognition = new Ctor();
      recognition.lang = isEn ? "en-US" : "id-ID";
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let interim = "";
        let finalChunk = "";
        const startIdx = event.resultIndex ?? 0;

        for (let i = startIdx; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result?.[0]?.transcript ?? "";
          if (result?.isFinal) {
            finalChunk += text;
          } else {
            interim += text;
          }
        }

        if (finalChunk.trim()) {
          finalVoiceTranscriptRef.current =
            `${finalVoiceTranscriptRef.current} ${finalChunk}`.trim();
          setInput(finalVoiceTranscriptRef.current);
          setInterimTranscript("");
        } else {
          setInterimTranscript(interim.trim());
        }
      };

      recognition.onerror = () => {
        setVoiceNotice("Izin mikrofon ditolak atau suara tidak terdengar.");
        setIsListening(false);
        setInterimTranscript("");
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript("");
        const captured = finalVoiceTranscriptRef.current.trim();
        finalVoiceTranscriptRef.current = "";
        if (captured) {
          void sendMessage(captured, { fromVoice: true, fromDock });
        }
      };

      recognitionRef.current = recognition;
      setVoiceNotice(null);
      setIsListening(true);
      recognition.start();
    } catch {
      setVoiceNotice("Input suara tidak bisa dimulai di browser ini.");
      setIsListening(false);
      setInterimTranscript("");
    }
  }

  const mascotMood: MascotMood = isListening
    ? "listening"
    : isLoading
    ? "thinking"
    : isSpeaking
    ? "speaking"
    : "idle";

  const voiceStageMood: MascotMood = isListening
    ? "listening"
    : isLoading
    ? "thinking"
    : isSpeaking
    ? "speaking"
    : "listening";

  const latestAssistant =
    [...messages].reverse().find((m) => m.role === "assistant") ?? welcomeMessage;
  const latestAction = getContextualAction(latestAssistant.text, lang);

  const statusText = isListening
    ? dict.assistant.statusListening
    : isLoading
    ? dict.assistant.statusLoading
    : isPreparingVoice
    ? dict.assistant.statusPreparing
    : isSpeaking
    ? dict.assistant.statusSpeaking
    : dict.assistant.statusIdle;

  const currentTourStop = tourStops[tourIndex] ?? tourStops[0];
  const showMiniDock = !open && (docked || tourActive);

  return (
    <>
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:items-stretch sm:justify-end sm:p-0"
            role="dialog"
            aria-modal="true"
            aria-label="Si Canting — Pemandu Suara & Chat Kenanga Batik"
          >
          {/* Soft dimmed backdrop (frosted blur on mobile modal, subtle on desktop drawer) */}
          <motion.button
            type="button"
            aria-label="Tutup panel Si Canting"
            onClick={handleClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.22 }}
            className="absolute inset-0 cursor-pointer bg-[#1a0d0a]/55 backdrop-blur-md sm:bg-[#1a0d0a]/45 sm:backdrop-blur-[2px]"
          />

          {/* Centered Floating Rounded Modal (Mobile) / Right-Side Slide-Over Drawer (Desktop) */}
          <motion.aside
            initial={
              prefersReduced
                ? { opacity: 1 }
                : isDesktop
                ? { x: "100%" }
                : { opacity: 0, scale: 0.94, y: 16 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : isDesktop
                ? { x: 0 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : isDesktop
                ? { x: "100%" }
                : { opacity: 0, scale: 0.94, y: 16 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 280, damping: 32, mass: 0.9 }
            }
            className="relative z-10 flex h-[min(82dvh,640px)] w-full max-w-[360px] flex-col overflow-hidden rounded-3xl border-[1.5px] border-[#c88a3b]/80 bg-[#fbf7f0] text-[#2b1814] shadow-[0_24px_64px_-12px_rgba(26,13,10,0.6)] sm:h-full sm:max-w-[420px] sm:rounded-none sm:border-y-0 sm:border-r-0 sm:border-l-[1.5px] sm:border-[#c88a3b]/75 sm:shadow-[-24px_0_64px_-16px_rgba(26,13,10,0.45)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#c88a3b]/40 bg-gradient-to-r from-[#2b1814] via-[#3a1914] to-[#4a1812] px-4 py-3.5 text-[#fbf7f0]">
              <div className="flex min-w-0 items-center gap-3">
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#c88a3b]/85 bg-[#4a1812] shadow-inner">
                  <SiCantingMascot mood={mascotMood} variant="avatar" size={40} />
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full border border-[#2b1814] ${
                      isListening
                        ? "animate-ping bg-[#e8b872]"
                        : isSpeaking
                        ? "animate-pulse bg-[#c88a3b]"
                        : isLoading
                        ? "animate-pulse bg-[#f5dca8]"
                        : "bg-emerald-500"
                    }`}
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold leading-tight tracking-wide text-[#fbf7f0]">
                    {dict.assistant.name}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#e8be76]">
                    {statusText}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !speakReplies;
                    setSpeakReplies(next);
                    if (!next) {
                      stopSpeaking();
                    }
                  }}
                  title={
                    speakReplies
                      ? "Matikan suara otomatis"
                      : "Aktifkan suara otomatis (id-ID)"
                  }
                  aria-label="Toggle suara otomatis"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-[10px] font-bold transition-colors ${
                    speakReplies
                      ? "bg-[#c88a3b]/25 text-[#f7dca4] ring-1 ring-[#c88a3b]/55"
                      : "text-[#fbf7f0]/70 hover:bg-white/10 hover:text-[#fbf7f0]"
                  }`}
                >
                  {speakReplies ? (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {speakReplies ? dict.assistant.soundOn : dict.assistant.soundOff}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Tutup Si Canting"
                  className="cursor-pointer rounded-full p-2 text-[#fbf7f0]/80 transition-colors hover:bg-white/10 hover:text-[#fbf7f0]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Synchronized Dual-Mode Switcher */}
            <div className="flex gap-1.5 border-b border-[#d9c7ac] bg-[#ece0cd] px-3.5 py-2.5">
              <button
                type="button"
                onClick={() => onChangeMode("voice")}
                aria-pressed={mode === "voice"}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                  mode === "voice"
                    ? "bg-[#6e1412] text-[#fffbf4] shadow-sm"
                    : "text-[#5a3f30] hover:bg-[#fbf7f0]/75 hover:text-[#2b1814]"
                }`}
              >
                <Mic
                  className={`h-3.5 w-3.5 ${
                    mode === "voice" ? "text-[#e2ba7c]" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>{dict.assistant.voiceTab}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode("chat")}
                aria-pressed={mode === "chat"}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                  mode === "chat"
                    ? "bg-[#2b1814] text-[#fffbf4] shadow-sm"
                    : "text-[#5a3f30] hover:bg-[#fbf7f0]/75 hover:text-[#2b1814]"
                }`}
              >
                <MessageSquare
                  className={`h-3.5 w-3.5 ${
                    mode === "chat" ? "text-[#e2ba7c]" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>{dict.assistant.chatTab}</span>
              </button>
            </div>

            {/* Compact Studio Voice Persona Strip */}
            <div className="flex items-center justify-between gap-2 border-b border-[#dfd0b8] bg-[#f5ede0] px-3.5 py-1.5 text-[10.5px]">
              <span className="font-semibold text-[#6b4f3d]">
                {dict.assistant.voiceLabel}
              </span>
              <div
                role="group"
                aria-label={dict.assistant.voiceLabel}
                className="flex items-center gap-1"
              >
                {VOICE_PERSONA_IDS.map((personaId) => {
                  const isActive = selectedVoice === personaId;
                  return (
                    <button
                      key={personaId}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setSelectedVoice(personaId);
                        if (isSpeaking || isPreparingVoice) {
                          stopSpeaking();
                        }
                      }}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 font-bold transition-colors ${
                        isActive
                          ? "bg-[#4a1812] text-[#fffbf4]"
                          : "bg-white/80 text-[#5a3f30] ring-1 ring-[#d8c4a6] hover:bg-[#e7d9c3]"
                      }`}
                    >
                      {dict.assistant.personas[personaId]}
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === "voice" ? (
              /* TAB 1: Centered Hero Mic Stage */
              <div className="flex min-h-0 flex-1 flex-col items-center justify-between bg-[#f2e8da] px-4 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-4">
                {/* Top Mascot Header + Status Label */}
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <div className="origin-center scale-90 drop-shadow-[0_10px_18px_rgba(43,24,20,0.18)] sm:scale-100">
                    <SiCantingMascot mood={voiceStageMood} variant="full" size={92} />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6e1412]">
                    {isListening
                      ? isEn
                        ? "You Are Speaking"
                        : "Anda Sedang Bicara"
                      : isLoading
                      ? isEn
                        ? "Si Canting Is Looking Up Info"
                        : "Si Canting Mencari Info"
                      : isPreparingVoice
                      ? isEn
                        ? "Preparing Studio Voice"
                        : "Menyiapkan Suara Studio"
                      : isSpeaking
                      ? isEn
                        ? "Si Canting Is Replying"
                        : "Si Canting Menjawab"
                      : isEn
                      ? "Ready for Voice Chat"
                      : "Siap Ngobrol Suara"}
                  </p>
                </div>

                {/* CENTER HERO MICROPHONE ORB */}
                <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-1 sm:gap-3.5 sm:py-2">
                  <div className="relative flex h-28 w-28 items-center justify-center sm:h-36 sm:w-36">
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 rounded-full border ${
                        isListening || isSpeaking || isPreparingVoice
                          ? "canting-orb-ring border-[#6e1412]/50"
                          : "border-[#c88a3b]/30"
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-3 rounded-full border ${
                        isListening || isSpeaking || isPreparingVoice
                          ? "canting-orb-ring-delay border-[#c88a3b]/55"
                          : "border-[#6e1412]/18"
                      }`}
                    />

                    {isSpeaking || isPreparingVoice ? (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        aria-label="Hentikan suara Si Canting"
                        className="relative z-10 flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-[#2b1814] text-[#fffbf4] shadow-[0_16px_32px_-8px_rgba(43,24,20,0.65)] ring-[6px] ring-[#c88a3b]/30 transition-transform hover:scale-105 active:scale-95 sm:h-24 sm:w-24"
                      >
                        {isPreparingVoice ? (
                          <Loader2 className="h-8 w-8 animate-spin sm:h-9 sm:w-9" aria-hidden="true" />
                        ) : (
                          <Square className="h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleVoice(false)}
                        disabled={!voiceSupported || isLoading}
                        aria-label={
                          isListening ? "Selesai bicara" : "Ketuk untuk bicara"
                        }
                        className={`relative z-10 flex h-20 w-20 cursor-pointer items-center justify-center rounded-full transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-24 sm:w-24 ${
                          isListening
                            ? "animate-pulse bg-[#2b1814] text-[#e2ba7c] shadow-[0_16px_32px_-8px_rgba(43,24,20,0.65)] ring-[6px] ring-[#6e1412]/40"
                            : "bg-[#6e1412] text-[#fffbf4] shadow-[0_16px_32px_-8px_rgba(110,20,18,0.55)] ring-[6px] ring-[#c88a3b]/25 hover:scale-105 hover:bg-[#7d1916]"
                        }`}
                      >
                        {voiceSupported ? (
                          <Mic className="h-8 w-8 sm:h-10 sm:w-10" aria-hidden="true" />
                        ) : (
                          <MicOff className="h-8 w-8 sm:h-9 sm:w-9" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>

                  <span className="text-xs font-bold text-[#3f251b]">
                    {voiceNotice
                      ? voiceNotice
                      : isSpeaking
                      ? dict.assistant.tapToStopVoice
                      : isListening
                      ? dict.assistant.listeningTapDone
                      : voiceSupported
                      ? dict.assistant.tapToSpeak
                      : dict.assistant.voiceFallbackHint}
                  </span>
                </div>

                {/* Compact Live Transcript / Reply Card (White Surface for Contrast) */}
                <div className="w-full max-h-[120px] overflow-y-auto rounded-2xl border border-[#decbb0] bg-[#ffffff] px-4 py-3 text-center shadow-[0_2px_10px_rgba(43,24,20,0.06)] sm:max-h-[155px]">
                  <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-[#2b1814]">
                    {isListening
                      ? interimTranscript || dict.assistant.listeningPrompt
                      : isLoading
                      ? dict.assistant.searchingPrompt
                      : latestAssistant.text}
                  </p>

                  {!isListening && !isLoading && latestAction && (
                    <Link
                      href={latestAction.href}
                      onClick={handleClose}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#d6c2a5] bg-[#f4e8d4] px-3.5 py-1 text-[11px] font-bold text-[#4a1812] transition-colors hover:bg-[#4a1812] hover:text-[#fffbf4]"
                    >
                      <span>{latestAction.label}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {/* Quick Voice Topic Chips */}
                <div className="mt-2.5 flex w-full flex-wrap justify-center gap-1.5 sm:mt-3">
                  {dict.assistant.voiceTopics.map((topic, idx) => {
                    const isTourChip = idx === 0;
                    return (
                      <button
                        key={topic}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void sendMessage(topic, { fromVoice: true })}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold shadow-xs transition-colors disabled:opacity-50 ${
                          isTourChip
                            ? "border border-[#6e1412] bg-[#6e1412] text-[#fffbf4] hover:bg-[#4a1812]"
                            : "border border-[#d6c2a5] bg-[#ffffff] text-[#3f251b] hover:border-[#6e1412] hover:bg-[#6e1412] hover:text-[#fffbf4]"
                        }`}
                      >
                        {isTourChip && (
                          <Compass className="h-3 w-3 text-[#e8be76]" aria-hidden="true" />
                        )}
                        <span>{topic}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* TAB 2: Full-Height Mode Chat with Distinct Layered Tones */
              <>
                <div className="flex gap-1.5 overflow-x-auto border-b border-[#d9c7ac] bg-[#fcf9f3] px-3.5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {dict.assistant.quickPrompts.map((prompt, idx) => {
                    const isTourChip = idx === 0;
                    return (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void sendMessage(prompt)}
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold shadow-xs transition-colors disabled:opacity-50 ${
                          isTourChip
                            ? "border border-[#6e1412] bg-[#6e1412] text-[#fffbf4] hover:bg-[#4a1812]"
                            : "border border-[#d8c4a6] bg-[#ffffff] text-[#3a1f16] hover:border-[#6e1412] hover:bg-[#6e1412] hover:text-[#fffbf4]"
                        }`}
                      >
                        {isTourChip && (
                          <Compass className="h-3 w-3 text-[#e8be76]" aria-hidden="true" />
                        )}
                        <span>{prompt}</span>
                      </button>
                    );
                  })}
                </div>

                {(isListening || isSpeaking || isPreparingVoice) && (
                  <div
                    className={`flex items-center justify-between gap-2.5 border-b px-4 py-2 text-[11px] font-semibold ${
                      isListening
                        ? "border-[#4a1812]/20 bg-[#4a1812]/8 text-[#4a1812]"
                        : "border-[#c88a3b]/35 bg-[#f5e7ca] text-[#4a2b0d]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="flex h-4 items-end gap-[2.5px]" aria-hidden="true">
                        {[0, 0.16, 0.32, 0.12].map((delay, i) => (
                          <span
                            key={i}
                            style={{ animationDelay: `${delay}s` }}
                            className={`canting-eq-bar w-[3px] rounded-full ${
                              i % 2 === 0 ? "h-4" : "h-3"
                            } ${isListening ? "bg-[#4a1812]" : "bg-[#b87a2a]"}`}
                          />
                        ))}
                      </div>
                      <span className="truncate">
                        {isListening
                          ? interimTranscript ||
                            "Mendengarkan suara Anda (id-ID)..."
                          : isPreparingVoice
                          ? "Menyiapkan suara studio..."
                          : "Si Canting sedang berbicara..."}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (isListening) {
                          recognitionRef.current?.stop();
                          setIsListening(false);
                        } else {
                          stopSpeaking();
                        }
                      }}
                      className="shrink-0 cursor-pointer rounded-full bg-[#fbf7f0] px-2.5 py-1 text-[10px] font-bold text-[#4a1812] ring-1 ring-[#4a1812]/25 hover:bg-[#4a1812] hover:text-[#fbf7f0]"
                    >
                      {isListening ? "Selesai" : "Hentikan"}
                    </button>
                  </div>
                )}

                <div className="flex-1 space-y-3.5 overflow-y-auto bg-[#efe5d6] px-4 py-4">
                  {messages.map((msg) => {
                    const isUser = msg.role === "user";
                    const isThisPreparing =
                      speakingMessageId === msg.id && isPreparingVoice;
                    const isThisSpeaking =
                      speakingMessageId === msg.id && isSpeaking;
                    const action =
                      !isUser && msg.id !== "welcome"
                        ? getContextualAction(msg.text, lang)
                        : null;

                    return (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-2 ${
                          isUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        {!isUser && (
                          <span className="mb-4 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#c88a3b]/70 bg-[#4a1812]">
                            <SiCantingMascot
                              mood={isThisSpeaking ? "speaking" : "idle"}
                              variant="avatar"
                              size={26}
                            />
                          </span>
                        )}

                        <div
                          className={`flex max-w-[82%] flex-col ${
                            isUser ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                              isUser
                                ? "rounded-br-sm bg-[#6e1412] text-[#fffbf4] shadow-[0_2px_8px_rgba(110,20,18,0.22)]"
                                : "rounded-bl-sm border border-[#dfd0b8] bg-[#ffffff] text-[#2b1814] shadow-[0_2px_8px_rgba(43,24,20,0.06)]"
                            }`}
                          >
                            {msg.text}
                            {action && (
                              <div className="mt-2.5 border-t border-[#c88a3b]/30 pt-2">
                                <Link
                                  href={action.href}
                                  onClick={handleClose}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-[#fbf7f0] px-3 py-1 text-[11px] font-bold text-[#4a1812] ring-1 ring-[#c88a3b]/60 transition-colors hover:bg-[#4a1812] hover:text-[#fbf7f0]"
                                >
                                  <span>{action.label}</span>
                                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                </Link>
                              </div>
                            )}
                          </div>

                          {!isUser && (
                            <div className="mt-1 flex items-center gap-2 px-1">
                              <span className="text-[10px] font-medium text-[#7c6150]">
                                {msg.source === "gemini"
                                  ? dict.assistant.sourceGemini
                                  : dict.assistant.sourceFallback}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isThisSpeaking || isThisPreparing) {
                                    stopSpeaking();
                                  } else {
                                    void speakText(msg.text, msg.id, true);
                                  }
                                }}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                  isThisSpeaking || isThisPreparing
                                    ? "bg-[#4a1812] text-[#fbf7f0]"
                                    : "bg-[#f4e8d4] text-[#4a1812] ring-1 ring-[#d8c4a6] hover:bg-[#4a1812] hover:text-[#fffbf4]"
                                }`}
                              >
                                {isThisPreparing ? (
                                  <>
                                    <Loader2
                                      className="h-2.5 w-2.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                    <span>{dict.assistant.preparingVoice}</span>
                                  </>
                                ) : isThisSpeaking ? (
                                  <>
                                    <Square
                                      className="h-2.5 w-2.5 fill-current"
                                      aria-hidden="true"
                                    />
                                    <span>{dict.assistant.stopVoice}</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2
                                      className="h-2.5 w-2.5"
                                      aria-hidden="true"
                                    />
                                    <span>{dict.assistant.playVoice}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {isLoading && (
                    <div className="flex items-end gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#c88a3b]/70 bg-[#4a1812]">
                        <SiCantingMascot
                          mood="thinking"
                          variant="avatar"
                          size={26}
                        />
                      </span>
                      <div className="rounded-2xl rounded-bl-sm border border-[#dfd0b8] bg-[#ffffff] px-3.5 py-2.5 text-xs text-[#6b4f3d] shadow-xs">
                        {dict.assistant.thinkingBubble}
                      </div>
                    </div>
                  )}
                  <div ref={scrollEndRef} />
                </div>

                {/* WA Shortcut */}
                <div className="flex items-center justify-between border-t border-[#d8c4a6] bg-[#e7d9c3]/85 px-4 py-2 text-[11px] text-[#583e2f]">
                  <span className="truncate">
                    {voiceNotice ? voiceNotice : dict.assistant.waHint}
                  </span>
                  <a
                    href={buildWhatsAppUrl(
                      "Halo Kenanga Batik, saya ingin berkonsultasi mengenai motif & pemesanan kain batik."
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 inline-flex shrink-0 items-center gap-1 font-bold text-[#4a1812] hover:underline"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WA {WHATSAPP_DISPLAY}</span>
                  </a>
                </div>

                {/* Composer */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage(input);
                  }}
                  className="flex items-center gap-2 border-t border-[#dfd0b8] bg-[#ffffff] px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleVoice(false)}
                    disabled={!voiceSupported || isLoading}
                    title={
                      voiceSupported
                        ? isListening
                          ? "Hentikan input suara"
                          : "Bicara dalam Bahasa Indonesia"
                        : "Input suara tersedia di Chrome/Edge"
                    }
                    aria-label={
                      isListening ? "Hentikan mikrofon" : "Gunakan suara"
                    }
                    className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all ${
                      isListening
                        ? "animate-pulse border-[#6e1412] bg-[#6e1412] text-[#fffbf4]"
                        : voiceSupported
                        ? "border-[#d5bfa0] bg-[#f5efe6] text-[#4a1812] hover:border-[#6e1412] hover:bg-[#6e1412] hover:text-[#fffbf4]"
                        : "cursor-not-allowed border-[#e2d1b3] bg-[#f5efe6]/60 text-[#9c8474]"
                    }`}
                  >
                    {voiceSupported ? (
                      <Mic className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <MicOff className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <input
                    type="text"
                    value={input}
                    maxLength={500}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={dict.assistant.inputPlaceholder}
                    aria-label="Pertanyaan untuk Si Canting"
                    className="h-10 min-w-0 flex-1 rounded-full border border-[#dfd0b8] bg-[#f5efe6] px-4 text-xs text-[#2b1814] placeholder:text-[#7c6150] focus:border-[#6e1412] focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    aria-label="Kirim pesan"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#4a1812] text-[#fffbf4] shadow-sm transition-all hover:bg-[#6e1412] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>

      {/* Persistent Floating Mini Co-Pilot Dock (Hands-Free Navigation & Auto-Tour) */}
      <AnimatePresence>
        {showMiniDock && (
          <motion.section
            key="canting-mini-dock"
            aria-label="Dock Pemandu Suara Si Canting"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: prefersReduced ? 0 : 0.24 }}
            className="fixed bottom-3 left-3 right-3 z-[70] isolate overflow-hidden rounded-2xl border-[1.5px] border-[#c88a3b]/80 bg-[#fbf7f0] text-[#2b1814] shadow-[0_18px_48px_-12px_rgba(26,13,10,0.48)] sm:bottom-5 sm:left-auto sm:right-5 sm:w-[360px]"
          >
            {/* Compact Espresso Header */}
            <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#2b1814] via-[#3a1914] to-[#4a1812] px-3 py-2 text-[#fbf7f0]">
              <div className="flex min-w-0 items-center gap-2">
                <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#c88a3b]/85 bg-[#4a1812]">
                  <SiCantingMascot mood={mascotMood} variant="avatar" size={28} />
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#2b1814] ${
                      isListening
                        ? "animate-ping bg-[#e8b872]"
                        : isSpeaking
                        ? "animate-pulse bg-[#c88a3b]"
                        : isLoading
                        ? "animate-pulse bg-[#f5dca8]"
                        : "bg-emerald-500"
                    }`}
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-extrabold leading-tight tracking-wide text-[#f7dca4]">
                    {tourActive
                      ? `${isEn ? "Tour" : "Tur"} ${tourIndex + 1}/${tourStops.length} • ${currentTourStop.label}`
                      : dict.assistant.dockModeTitle}
                  </p>
                  <p className="truncate text-[10px] text-[#fbf7f0]/80">
                    {isListening
                      ? dict.assistant.dockListening
                      : isLoading
                      ? dict.assistant.dockLoading
                      : isPreparingVoice
                      ? dict.assistant.dockPreparing
                      : isSpeaking
                      ? dict.assistant.dockSpeaking
                      : tourActive && tourPaused
                      ? dict.assistant.dockPaused
                      : dict.assistant.dockReady}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onReopen?.("voice")}
                  aria-label="Buka panel Si Canting penuh"
                  title="Buka Panel"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2.5 py-2 text-[10px] font-bold text-[#fbf7f0] transition-colors hover:bg-white/20 sm:py-1.5"
                >
                  <Maximize2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">{dict.assistant.dockOpen}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCloseDock}
                  aria-label="Tutup dock pemandu"
                  title="Tutup"
                  className="cursor-pointer rounded-full p-2 text-[#fbf7f0]/80 transition-colors hover:bg-white/15 hover:text-[#fbf7f0]"
                >
                  <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Caption + Route Pill */}
            <div className="px-3 pt-2.5 pb-2">
              <div className="flex items-start justify-between gap-2">
                <p className="line-clamp-2 text-[11.5px] leading-snug text-[#2b1814]">
                  {isListening
                    ? interimTranscript || dict.assistant.dockListenHint
                    : dockCaption}
                </p>
                <span className="shrink-0 rounded-full border border-[#d6c2a5] bg-[#f2e8da] px-2 py-0.5 text-[9.5px] font-bold text-[#4a1812]">
                  {pathname}
                </span>
              </div>
            </div>

            {/* Controls Row */}
            <div className="flex items-center gap-1.5 border-t border-[#e2d3bc] bg-[#f5ede0] px-3 py-2">
              <button
                type="button"
                onClick={() => handleToggleVoice(true)}
                disabled={!voiceSupported || isLoading}
                aria-label={isListening ? "Selesai bicara" : "Bicara perintah ke Si Canting"}
                title={voiceSupported ? "Bicara (id-ID)" : "Gunakan Chrome/Edge untuk suara"}
                className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                  isListening
                    ? "animate-pulse bg-[#2b1814] text-[#e8be76] ring-2 ring-[#6e1412]/40"
                    : "bg-[#6e1412] text-[#fffbf4] shadow-xs hover:bg-[#4a1812]"
                }`}
              >
                {voiceSupported ? (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {tourActive ? (
                <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    type="button"
                    onClick={handleToggleTourPause}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#d6c2a5] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#2b1814] transition-colors hover:bg-[#e7d9c3]"
                  >
                    {tourPaused ? (
                      <>
                        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>{dict.assistant.dockResume}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3 w-3" aria-hidden="true" />
                        <span>{dict.assistant.dockPause}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipTourStop}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#4a1812] px-2.5 py-1.5 text-[11px] font-bold text-[#fffbf4] transition-colors hover:bg-[#6e1412]"
                  >
                    <span>{dict.assistant.dockSkip}</span>
                    <SkipForward className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopTour(true);
                      stopSpeaking();
                    }}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#d6c2a5] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#6e1412] transition-colors hover:bg-[#6e1412] hover:text-white"
                  >
                    <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                    <span>{dict.assistant.dockStop}</span>
                  </button>
                </div>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    type="button"
                    onClick={() => performScroll("down")}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#d6c2a5] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#3f251b] transition-colors hover:border-[#6e1412] hover:bg-[#6e1412] hover:text-white"
                  >
                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    <span>{dict.assistant.dockDown}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => performScroll("up")}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#d6c2a5] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#3f251b] transition-colors hover:border-[#6e1412] hover:bg-[#6e1412] hover:text-white"
                  >
                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    <span>{dict.assistant.dockUp}</span>
                  </button>
                  <button
                    type="button"
                    onClick={startTour}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#4a1812] px-2.5 py-1.5 text-[11px] font-bold text-[#fffbf4] transition-colors hover:bg-[#6e1412]"
                  >
                    <Compass className="h-3 w-3 text-[#e8be76]" aria-hidden="true" />
                    <span>{dict.assistant.dockTour}</span>
                  </button>
                  {(isSpeaking || isPreparingVoice) && (
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#6e1412]/40 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#6e1412] hover:bg-[#6e1412] hover:text-white"
                    >
                      <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      <span>Stop</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
