"use client";

import type { ReactNode } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useAssistant } from "./AssistantProvider";

interface SiteShellProps {
  children: ReactNode;
}

export default function SiteShell({ children }: SiteShellProps) {
  const { open, openAssistant } = useAssistant();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        onOpenAssistant={openAssistant}
        assistantOpen={open}
      />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
