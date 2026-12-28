"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import VoiceChatbot, { type PanelMode } from "./VoiceChatbot";

interface SiteShellProps {
  children: ReactNode;
}

export default function SiteShell({ children }: SiteShellProps) {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMode, setAssistantMode] = useState<PanelMode>("voice");

  const handleOpenAssistant = useCallback((mode: PanelMode = "voice") => {
    setAssistantMode(mode);
    setAssistantOpen(true);
  }, []);

  const handleCloseAssistant = useCallback(() => {
    setAssistantOpen(false);
  }, []);

  // Optional custom event so any page section can open Si Canting directly
  useEffect(() => {
    const onOpenEvent = (event: Event) => {
      const custom = event as CustomEvent<{ mode?: PanelMode }>;
      handleOpenAssistant(custom.detail?.mode ?? "voice");
    };
    window.addEventListener("kenanga:open-canting", onOpenEvent);
    return () => window.removeEventListener("kenanga:open-canting", onOpenEvent);
  }, [handleOpenAssistant]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        onOpenAssistant={handleOpenAssistant}
        assistantOpen={assistantOpen}
      />
      <main className="flex-1">{children}</main>
      <Footer />
      <VoiceChatbot
        open={assistantOpen}
        mode={assistantMode}
        onChangeMode={setAssistantMode}
        onClose={handleCloseAssistant}
      />
    </div>
  );
}
