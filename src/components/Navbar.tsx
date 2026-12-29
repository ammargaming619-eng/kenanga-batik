"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Menu, MessageCircle, Mic, X } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { useLanguage } from "./LanguageProvider";
import SiCantingMascot from "./SiCantingMascot";

export type CollectionFilter =
  | "Semua"
  | "Tulis"
  | "Cap"
  | "Kombinasi"
  | "Custom Ukuran";

const COLLECTION_OPTIONS: Array<{
  label: string;
  subtitle: string;
  value: CollectionFilter;
  href: string;
}> = [
  {
    label: "Semua Motif",
    subtitle: "Katalog Lengkap & Filosofi",
    value: "Semua",
    href: "/koleksi",
  },
  {
    label: "Batik Tulis",
    subtitle: "Canting Malam Klasik",
    value: "Tulis",
    href: "/koleksi?kategori=Tulis",
  },
  {
    label: "Batik Cap",
    subtitle: "Cap Tembaga & Cap Kertas Buatan Sendiri",
    value: "Cap",
    href: "/koleksi?kategori=Cap",
  },
  {
    label: "Batik Kombinasi",
    subtitle: "Paduan Tulis & Cap",
    value: "Kombinasi",
    href: "/koleksi?kategori=Kombinasi",
  },
  {
    label: "Custom Ukuran",
    subtitle: "Pesanan By-Order / Custom",
    value: "Custom Ukuran",
    href: "/koleksi?kategori=Custom+Ukuran",
  },
];

const NAV_LINKS = [
  { label: "Pameran 3D", href: "/pameran-3d" },
  { label: "Jejak", href: "/jejak" },
  { label: "Pengrajin", href: "/pengrajin" },
  { label: "Custom", href: "/custom" },
];

interface NavbarProps {
  onOpenAssistant?: (mode?: "voice" | "chat") => void;
  assistantOpen?: boolean;
}

export default function Navbar({
  onOpenAssistant,
  assistantOpen = false,
}: NavbarProps) {
  const pathname = usePathname();
  const { lang, setLang, dict } = useLanguage();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileKoleksiOpen, setMobileKoleksiOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<CollectionFilter>("Semua");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const collectionOptions: Array<{
    label: string;
    subtitle: string;
    value: CollectionFilter;
    href: string;
  }> = [
    {
      label: dict.nav.options.semua.label,
      subtitle: dict.nav.options.semua.subtitle,
      value: "Semua",
      href: "/koleksi",
    },
    {
      label: dict.nav.options.tulis.label,
      subtitle: dict.nav.options.tulis.subtitle,
      value: "Tulis",
      href: "/koleksi?kategori=Tulis",
    },
    {
      label: dict.nav.options.cap.label,
      subtitle: dict.nav.options.cap.subtitle,
      value: "Cap",
      href: "/koleksi?kategori=Cap",
    },
    {
      label: dict.nav.options.kombinasi.label,
      subtitle: dict.nav.options.kombinasi.subtitle,
      value: "Kombinasi",
      href: "/koleksi?kategori=Kombinasi",
    },
    {
      label: dict.nav.options.custom.label,
      subtitle: dict.nav.options.custom.subtitle,
      value: "Custom Ukuran",
      href: "/koleksi?kategori=Custom+Ukuran",
    },
  ];

  const navLinks = [
    { label: dict.nav.pameran, href: "/pameran-3d" },
    { label: dict.nav.jejak, href: "/jejak" },
    { label: dict.nav.pengrajin, href: "/pengrajin" },
    { label: dict.nav.custom, href: "/custom" },
  ];

  const waHref = buildWhatsAppUrl(dict.nav.waMessage);

  const isKoleksiActive = pathname === "/koleksi";

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
    setMobileOpen(false);
    setMobileKoleksiOpen(false);
  }, [pathname]);

  function closeMenus() {
    setDropdownOpen(false);
    setMobileOpen(false);
    setMobileKoleksiOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/15 bg-[var(--bg-nav)] text-[var(--text-on-dark)] shadow-sm">
      <div className="mx-auto flex h-16 max-w-[1720px] items-center justify-between gap-1.5 px-2.5 sm:gap-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-14">
        {/* Brand → Beranda */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] sm:gap-2.5 lg:gap-3"
          aria-label={dict.nav.brandAria}
        >
          <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-full bg-[#fffbf4] px-1 py-0.5 shadow-sm ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-12 lg:h-10 lg:w-14">
            <Image
              src="/images/icon-canting-nav.png"
              alt="Logo Canting Kenanga Batik"
              width={112}
              height={80}
              priority
              className="h-full w-full object-contain"
            />
          </span>
          <span className="shrink-0 font-serif text-[12px] font-semibold uppercase tracking-[0.02em] text-[var(--text-on-dark)] sm:text-[17px] sm:tracking-[0.05em] lg:text-xl lg:tracking-[0.08em]">
            Kenanga Batik
          </span>
        </Link>

        {/* Center Desktop Navigation (5 core items → dedicated pages) */}
        <nav
          aria-label={lang === "en" ? "Primary navigation" : "Navigasi utama"}
          className="hidden shrink-0 items-center gap-0.5 whitespace-nowrap md:flex lg:gap-1.5 xl:gap-2"
        >
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition-colors lg:gap-1.5 lg:px-4 lg:text-sm ${
                dropdownOpen || isKoleksiActive
                  ? "bg-[#fffbf4] text-[#221410] shadow-sm"
                  : "text-[var(--text-on-dark)]/90 hover:bg-white/10 hover:text-[var(--text-on-dark)]"
              }`}
            >
              <span>{dict.nav.koleksi}</span>
              {dropdownOpen ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                aria-label={dict.nav.dropdownAria}
                className="absolute left-0 top-[calc(100%+12px)] w-[256px] rounded-xl border border-[#c8b89e] bg-[#fffbf4] p-2 text-[#221410] shadow-[0_14px_34px_rgba(42,24,18,0.18)]"
              >
                {collectionOptions.map((option, idx) => {
                  const isHighlighted = highlighted === option.value;
                  return (
                    <div key={option.value}>
                      {idx === 4 && (
                        <div
                          className="my-1.5 border-t border-[#e5d8c5]"
                          aria-hidden="true"
                        />
                      )}
                      <Link
                        href={option.href}
                        role="menuitem"
                        onMouseEnter={() => setHighlighted(option.value)}
                        onClick={closeMenus}
                        className={`flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors ${
                          isHighlighted
                            ? "bg-[#f3e9d8]"
                            : "hover:bg-[#f3e9d8]/75"
                        }`}
                      >
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7a0400]"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold leading-tight text-[#221410]">
                            {option.label}
                          </span>
                          <span className="mt-0.5 block text-[11px] font-medium text-[#6c5749]">
                            {option.subtitle}
                          </span>
                        </span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] transition-colors lg:px-3.5 lg:text-sm ${
                  active
                    ? "bg-white/15 font-semibold text-[#fffbf4] ring-1 ring-white/30"
                    : "font-medium text-[var(--text-on-dark)]/90 hover:bg-white/10 hover:text-[var(--text-on-dark)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions — ID/EN Switcher + Si Canting AI + Deep Kenanga Maroon WA CTA */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Minimalist Editorial ID | EN Switcher */}
          <div
            role="group"
            aria-label={dict.nav.langAria}
            className="inline-flex shrink-0 items-center rounded-full border border-[#d4a563]/45 bg-[#260d0b] p-0.5 text-[10px] font-bold tracking-wider sm:text-[11px]"
          >
            <button
              type="button"
              onClick={() => setLang("id")}
              aria-pressed={lang === "id"}
              className={`cursor-pointer rounded-full px-1.5 py-1 transition-colors sm:px-2 ${
                lang === "id"
                  ? "bg-[#fffbf4] text-[#221410] shadow-xs"
                  : "text-[#f6efe4]/75 hover:text-[#fffbf4]"
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`cursor-pointer rounded-full px-1.5 py-1 transition-colors sm:px-2 ${
                lang === "en"
                  ? "bg-[#fffbf4] text-[#221410] shadow-xs"
                  : "text-[#f6efe4]/75 hover:text-[#fffbf4]"
              }`}
            >
              EN
            </button>
          </div>

          {onOpenAssistant && (
            <button
              type="button"
              onClick={() => onOpenAssistant("voice")}
              aria-expanded={assistantOpen}
              aria-label={dict.nav.siCantingMobile}
              className={`group inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#d4a563]/60 bg-[#351a14] py-1 pl-2 pr-2.5 text-[#fbf4ea] shadow-sm transition-all hover:border-[#e3bc7d] hover:bg-[#462119] active:scale-95 sm:pl-3 sm:pr-3.5 lg:gap-2 ${
                assistantOpen ? "ring-2 ring-[#e2ba7c]/75" : ""
              }`}
            >
              <SiCantingMascot
                mood="idle"
                variant="avatar"
                size={52}
                className="h-[26px] w-auto shrink-0 transition-transform duration-200 group-hover:scale-110 sm:h-[34px]"
              />
              <span className="hidden text-xs font-bold tracking-wide text-[#fbf4ea] sm:inline lg:hidden">
                AI
              </span>
              <span className="hidden text-[13px] font-bold tracking-wide text-[#fbf4ea] lg:inline">
                {dict.nav.siCanting}
              </span>
              <Mic className="h-3.5 w-3.5 shrink-0 text-[#e2ba7c]" aria-hidden="true" />
            </button>
          )}

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-[var(--brand-primary)] px-3.5 py-2 text-sm font-bold text-[#fffbf4] shadow-sm transition-all hover:brightness-110 sm:inline-flex lg:px-4"
          >
            <MessageCircle className="h-4 w-4 text-[#fffbf4]" aria-hidden="true" />
            <span className="lg:hidden">{dict.nav.whatsapp}</span>
            <span className="hidden lg:inline">{dict.nav.whatsappFull}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--text-on-dark)]/25 text-[var(--text-on-dark)] transition-colors hover:bg-white/10 sm:h-10 sm:w-10 md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/15 bg-[#3a1412] px-4 pb-5 pt-3 shadow-xl md:hidden">
          <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={closeMenus}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${
                pathname === "/"
                  ? "bg-white/15 text-[#fffbf4]"
                  : "text-[var(--text-on-dark)]/90 hover:bg-white/10"
              }`}
            >
              {dict.nav.home}
            </Link>

            <button
              type="button"
              onClick={() => setMobileKoleksiOpen((prev) => !prev)}
              aria-expanded={mobileKoleksiOpen}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--text-on-dark)] hover:bg-white/10"
            >
              <span>{dict.nav.koleksi}</span>
              {mobileKoleksiOpen ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {mobileKoleksiOpen && (
              <div className="ml-2 flex flex-col gap-1 border-l border-white/25 pb-2 pl-3">
                {collectionOptions.map((option) => (
                  <Link
                    key={option.value}
                    href={option.href}
                    onClick={closeMenus}
                    className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 text-left text-sm text-[var(--text-on-dark)]/90 hover:bg-white/10"
                  >
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e5d8c8]"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block font-semibold">{option.label}</span>
                      <span className="block text-[11px] text-[var(--text-on-dark)]/65">
                        {option.subtitle}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}

            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMenus}
                  className={`rounded-lg px-3 py-2.5 text-sm ${
                    active
                      ? "bg-white/15 font-semibold text-[#fffbf4]"
                      : "font-medium text-[var(--text-on-dark)]/90 hover:bg-white/10"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            {onOpenAssistant && (
              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  onOpenAssistant("voice");
                }}
                className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#d4a563]/55 bg-[#2a1410] px-4 py-2.5 text-sm font-bold text-[#fbf4ea] shadow-sm transition-colors hover:border-[#e3bc7d] hover:bg-[#462119]"
              >
                <Mic className="h-4 w-4 text-[#e2ba7c]" aria-hidden="true" />
                <span>{dict.nav.siCantingMobile}</span>
              </button>
            )}

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-[#fffbf4] hover:brightness-110"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{dict.nav.whatsappFull}</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
