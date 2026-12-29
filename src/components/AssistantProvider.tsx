"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import VoiceChatbot, { type PanelMode } from "./VoiceChatbot";

interface AssistantContextValue {
  open: boolean;
  mode: PanelMode;
  openAssistant: (mode?: PanelMode) => void;
  closeAssistant: () => void;
  setMode: (mode: PanelMode) => void;
}

const AssistantContext = createContext<AssistantContextValue | null>(null);

export function useAssistant(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error("useAssistant must be used within AssistantProvider");
  }
  return ctx;
}

export default function AssistantProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<PanelMode>("voice");

  const openAssistant = useCallback((nextMode: PanelMode = "voice") => {
    setMode(nextMode);
    setOpen(true);
  }, []);

  const closeAssistant = useCallback(() => {
    setOpen(false);
  }, []);

  // Backward-compatible event trigger so any section can summon Si Canting
  useEffect(() => {
    const onOpenEvent = (event: Event) => {
      const custom = event as CustomEvent<{ mode?: PanelMode }>;
      openAssistant(custom.detail?.mode ?? "voice");
    };
    window.addEventListener("kenanga:open-canting", onOpenEvent);
    return () => window.removeEventListener("kenanga:open-canting", onOpenEvent);
  }, [openAssistant]);

  return (
    <AssistantContext.Provider
      value={{ open, mode, openAssistant, closeAssistant, setMode }}
    >
      {children}
      <VoiceChatbot
        open={open}
        mode={mode}
        onChangeMode={setMode}
        onClose={closeAssistant}
        onReopen={openAssistant}
      />
    </AssistantContext.Provider>
  );
}
