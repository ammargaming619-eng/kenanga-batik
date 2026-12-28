"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { buildWhatsAppUrl, WHATSAPP_DISPLAY } from "@/lib/whatsapp";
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
  "Daftar harga kain",
  "Motif andalan",
  "Cara pesan WA",
  "Lokasi & Pameran",
] as const;

const VOICE_TOPICS = [
  "Daftar harga kain",
  "Motif andalan",
  "Sejarah & Pameran",
] as const;

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Halo! Saya Si Canting, asisten Kenanga Batik. Tanyakan harga resmi kain per meter, motif andalan, Pameran Undagi, atau cara pesan via WhatsApp — bisa ketik maupun ngobrol langsung pakai suara Bahasa Indonesia.",
  source: "fallback",
};

interface ContextualAction {
  href: string;
  label: string;
}

function getContextualAction(text: string): ContextualAction | null {
  const q = text.toLowerCase();
  if (q.includes("pameran") || q.includes("undagi") || q.includes("3d")) {
    return { href: "/pameran-3d", label: "Masuk Pameran 3D" };
  }
  if (q.includes("kalkulator") || q.includes("custom") || q.includes("ukuran")) {
    return { href: "/custom", label: "Hitung Kain Custom" };
  }
  if (q.includes("sejarah") || q.includes("pengrajin") || q.includes("pisn")) {
    return { href: "/pengrajin", label: "Cerita Pengrajin" };
  }
  if (
    q.includes("motif") ||
    q.includes("katalog") ||
    q.includes("merak") ||
    q.includes("parang") ||
    q.includes("sekar")
  ) {
    return { href: "/koleksi", label: "Jelajahi 26 Motif" };
  }
  return null;
}

function formatTextForSpeech(raw: string): string {
  return raw
    .replace(/https?:\/\/wa\.me\/\S+/gi, "WhatsApp resmi Kenanga Batik")
    .replace(/https?:\/\/\S+/gi, "tautan resmi kami")
    .replace(/[•*#`]/g, " ")
    .replace(/Rp\s?(\d+)\.000/gi, "$1 ribu rupiah")
    .replace(/\s+/g, " ")
    .trim();
}

function pickIndonesianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === "id-id") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("id")) ??
    null
  );
}

interface VoiceChatbotProps {
  open: boolean;
  mode: PanelMode;
  onChangeMode: (mode: PanelMode) => void;
  onClose: () => void;
}

export default function VoiceChatbot({
  open,
  mode,
  onChangeMode,
  onClose,
}: VoiceChatbotProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [speakReplies, setSpeakReplies] = useState(true);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const indonesianVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const finalVoiceTranscriptRef = useRef("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, []);

  const handleClose = useCallback(() => {
    stopSpeaking();
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimTranscript("");
    onClose();
  }, [onClose, stopSpeaking]);

  useEffect(() => {
    const hasSpeech = Boolean(
      window.SpeechRecognition || window.webkitSpeechRecognition
    );
    const hasTts = "speechSynthesis" in window;
    setVoiceSupported(hasSpeech);
    setTtsSupported(hasTts);

    if (hasTts) {
      const updateVoice = () => {
        indonesianVoiceRef.current = pickIndonesianVoice();
      };
      updateVoice();
      window.speechSynthesis.addEventListener("voiceschanged", updateVoice);

      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", updateVoice);
        recognitionRef.current?.stop();
        window.speechSynthesis.cancel();
      };
    }

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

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

  function speakText(text: string, messageId: string, forceSpeak = false) {
    if ((!speakReplies && !forceSpeak) || !("speechSynthesis" in window)) return;

    const clean = formatTextForSpeech(text);
    if (!clean) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "id-ID";
    utterance.rate = 1.0;
    utterance.pitch = 1.04;
    if (indonesianVoiceRef.current) {
      utterance.voice = indonesianVoiceRef.current;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setSpeakingMessageId(messageId);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeakingMessageId(null);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeakingMessageId(null);
    };

    window.speechSynthesis.speak(utterance);
  }

  async function sendMessage(
    rawText: string,
    options?: { fromVoice?: boolean }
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

    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          previousInteractionId: interactionId ?? undefined,
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        source?: ReplySource;
        interactionId?: string | null;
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

      const autoSpeak =
        Boolean(options?.fromVoice) || (mode === "voice" && speakReplies);
      speakText(replyText, assistantId, autoSpeak);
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
      if (options?.fromVoice) {
        speakText(errText, errId, true);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function handleToggleVoice() {
    if (!voiceSupported) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return;

    stopSpeaking();
    finalVoiceTranscriptRef.current = "";
    setInterimTranscript("");

    try {
      const recognition = new Ctor();
      recognition.lang = "id-ID";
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
          void sendMessage(captured, { fromVoice: true });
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
    [...messages].reverse().find((m) => m.role === "assistant") ?? INITIAL_MESSAGE;
  const latestAction = getContextualAction(latestAssistant.text);

  const statusText = isListening
    ? "Mendengarkan suara..."
    : isLoading
    ? "Membuka catatan batik..."
    : isSpeaking
    ? "Sedang berbicara (id-ID)"
    : "Siap Memandu • id-ID";

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Si Canting — Pemandu Suara & Chat Kenanga Batik"
        >
          {/* Soft dimmed backdrop (click to close) */}
          <motion.button
            type="button"
            aria-label="Tutup panel Si Canting"
            onClick={handleClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.22 }}
            className="absolute inset-0 cursor-pointer bg-[#1a0d0a]/45 backdrop-blur-[2px]"
          />

          {/* Full-Height Right-Side Slide-Over Atelier Drawer */}
          <motion.aside
            initial={prefersReduced ? { x: 0 } : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: "100%" }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 280, damping: 32, mass: 0.9 }
            }
            className="relative z-10 flex h-full w-full max-w-[420px] flex-col border-l-[1.5px] border-[#c88a3b]/75 bg-[#fbf7f0] text-[#2b1814] shadow-[-24px_0_64px_-16px_rgba(26,13,10,0.45)]"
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
                    Si Canting &bull; Kenanga AI
                  </p>
                  <p className="truncate text-[11px] font-medium text-[#e8be76]">
                    {statusText}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {ttsSupported && (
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
                      {speakReplies ? "Suara" : "Sunyi"}
                    </span>
                  </button>
                )}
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
                <span>Mode Suara</span>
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
                <span>Mode Chat</span>
              </button>
            </div>

            {mode === "voice" ? (
              /* TAB 1: Centered Hero Mic Stage */
              <div className="flex min-h-0 flex-1 flex-col items-center justify-between bg-[#f2e8da] px-5 pb-5 pt-4">
                {/* Top Mascot Header + Status Label */}
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <div className="drop-shadow-[0_10px_18px_rgba(43,24,20,0.18)]">
                    <SiCantingMascot mood={voiceStageMood} variant="full" size={92} />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6e1412]">
                    {isListening
                      ? "Anda Sedang Bicara"
                      : isLoading
                      ? "Si Canting Mencari Info"
                      : isSpeaking
                      ? "Si Canting Menjawab"
                      : "Siap Ngobrol Suara"}
                  </p>
                </div>

                {/* CENTER HERO MICROPHONE ORB */}
                <div className="flex flex-1 flex-col items-center justify-center gap-3.5 py-2">
                  <div className="relative flex h-36 w-36 items-center justify-center">
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 rounded-full border ${
                        isListening || isSpeaking
                          ? "canting-orb-ring border-[#6e1412]/50"
                          : "border-[#c88a3b]/30"
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-3 rounded-full border ${
                        isListening || isSpeaking
                          ? "canting-orb-ring-delay border-[#c88a3b]/55"
                          : "border-[#6e1412]/18"
                      }`}
                    />

                    {isSpeaking ? (
                      <button
                        type="button"
                        onClick={stopSpeaking}
                        aria-label="Hentikan suara Si Canting"
                        className="relative z-10 flex h-24 w-24 cursor-pointer items-center justify-center rounded-full bg-[#2b1814] text-[#fffbf4] shadow-[0_16px_32px_-8px_rgba(43,24,20,0.65)] ring-[6px] ring-[#c88a3b]/30 transition-transform hover:scale-105 active:scale-95"
                      >
                        <Square className="h-8 w-8 fill-current" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleVoice}
                        disabled={!voiceSupported || isLoading}
                        aria-label={
                          isListening ? "Selesai bicara" : "Ketuk untuk bicara"
                        }
                        className={`relative z-10 flex h-24 w-24 cursor-pointer items-center justify-center rounded-full transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
                          isListening
                            ? "animate-pulse bg-[#2b1814] text-[#e2ba7c] shadow-[0_16px_32px_-8px_rgba(43,24,20,0.65)] ring-[6px] ring-[#6e1412]/40"
                            : "bg-[#6e1412] text-[#fffbf4] shadow-[0_16px_32px_-8px_rgba(110,20,18,0.55)] ring-[6px] ring-[#c88a3b]/25 hover:scale-105 hover:bg-[#7d1916]"
                        }`}
                      >
                        {voiceSupported ? (
                          <Mic className="h-10 w-10" aria-hidden="true" />
                        ) : (
                          <MicOff className="h-9 w-9" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>

                  <span className="text-xs font-bold text-[#3f251b]">
                    {voiceNotice
                      ? voiceNotice
                      : isSpeaking
                      ? "Ketuk untuk hentikan suara"
                      : isListening
                      ? "Mendengarkan... Ketuk untuk selesai"
                      : voiceSupported
                      ? "Ketuk untuk Bicara (id-ID)"
                      : "Gunakan topik cepat atau Mode Chat"}
                  </span>
                </div>

                {/* Compact Live Transcript / Reply Card (White Surface for Contrast) */}
                <div className="w-full max-h-[155px] overflow-y-auto rounded-2xl border border-[#decbb0] bg-[#ffffff] px-4 py-3 text-center shadow-[0_2px_10px_rgba(43,24,20,0.06)]">
                  <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-[#2b1814]">
                    {isListening
                      ? interimTranscript ||
                        "Silakan ucapkan pertanyaan Anda dalam Bahasa Indonesia..."
                      : isLoading
                      ? "Membuka catatan motif & harga resmi Kenanga Batik..."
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

                {/* 3 Quick Voice Topic Chips */}
                <div className="mt-3 flex w-full flex-wrap justify-center gap-1.5">
                  {VOICE_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendMessage(topic, { fromVoice: true })}
                      className="cursor-pointer rounded-full border border-[#d6c2a5] bg-[#ffffff] px-3 py-1.5 text-[11px] font-bold text-[#3f251b] shadow-xs transition-colors hover:border-[#6e1412] hover:bg-[#6e1412] hover:text-[#fffbf4] disabled:opacity-50"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* TAB 2: Full-Height Mode Chat with Distinct Layered Tones */
              <>
                <div className="flex gap-1.5 overflow-x-auto border-b border-[#d9c7ac] bg-[#fcf9f3] px-3.5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendMessage(prompt)}
                      className="shrink-0 cursor-pointer rounded-full border border-[#d8c4a6] bg-[#ffffff] px-3 py-1.5 text-[11px] font-semibold text-[#3a1f16] shadow-xs transition-colors hover:border-[#6e1412] hover:bg-[#6e1412] hover:text-[#fffbf4] disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {(isListening || isSpeaking) && (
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
                    const isThisSpeaking =
                      speakingMessageId === msg.id && isSpeaking;
                    const action =
                      !isUser && msg.id !== "welcome"
                        ? getContextualAction(msg.text)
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
                                  ? "Gemini AI"
                                  : "Info Cepat"}
                              </span>
                              {ttsSupported && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isThisSpeaking) {
                                      stopSpeaking();
                                    } else {
                                      speakText(msg.text, msg.id, true);
                                    }
                                  }}
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                    isThisSpeaking
                                      ? "bg-[#4a1812] text-[#fbf7f0]"
                                      : "bg-[#f4e8d4] text-[#4a1812] ring-1 ring-[#d8c4a6] hover:bg-[#4a1812] hover:text-[#fffbf4]"
                                  }`}
                                >
                                  {isThisSpeaking ? (
                                    <>
                                      <Square
                                        className="h-2.5 w-2.5 fill-current"
                                        aria-hidden="true"
                                      />
                                      <span>Hentikan</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2
                                        className="h-2.5 w-2.5"
                                        aria-hidden="true"
                                      />
                                      <span>Putar Suara</span>
                                    </>
                                  )}
                                </button>
                              )}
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
                        Si Canting sedang membaca katalog&hellip;
                      </div>
                    </div>
                  )}
                  <div ref={scrollEndRef} />
                </div>

                {/* WA Shortcut */}
                <div className="flex items-center justify-between border-t border-[#d8c4a6] bg-[#e7d9c3]/85 px-4 py-2 text-[11px] text-[#583e2f]">
                  <span className="truncate">
                    {voiceNotice ? voiceNotice : "Butuh konfirmasi stok cepat?"}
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
                    onClick={handleToggleVoice}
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
                    placeholder="Ketik pertanyaan seputar batik..."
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
  );
}
