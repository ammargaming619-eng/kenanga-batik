"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowUp,
  ArrowUpRight,
  Award,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Users,
} from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import BatikScrollRibbon from "./BatikScrollRibbon";

const TRUST_ITEMS = [
  { icon: CheckCircle2, label: "Resmi Terdaftar NIB" },
  { icon: Award, label: "Motif Terlindungi HKI" },
  { icon: Users, label: "100% Pengrajin Lokal Bantul" },
];

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Bakulan+Wetan+Patalan+Jetis+Bantul+Yogyakarta";
const MAPS_EMBED_URL =
  "https://maps.google.com/maps?q=Bakulan+Wetan,+Patalan,+Jetis,+Bantul,+Yogyakarta&t=&z=15&ie=UTF8&iwloc=&output=embed";

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const prefersReduced = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ["start 98%", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 75,
    damping: 20,
    mass: 0.7,
  });

  const wordmarkY = useTransform(smoothProgress, [0, 1], [46, 0]);
  const wordmarkOpacity = useTransform(smoothProgress, [0, 1], [0.15, 1]);
  const wordmarkScale = useTransform(smoothProgress, [0, 1], [0.96, 1]);

  const waHref = buildWhatsAppUrl(
    "Halo Kenanga Batik, saya ingin memesan atau berkonsultasi mengenai kain batik."
  );
  const waPartnerHref = buildWhatsAppUrl(
    "Halo Kenanga Batik, saya tertarik untuk informasi pemesanan jumlah banyak atau kemitraan."
  );

  return (
    <>
      {/* Symmetrical Closing Chevron Transition (<<<<<< ◆ >>>>>>) */}
      <BatikScrollRibbon
        direction="split"
        batikImage="/images/produk/merak-kenanga.jpg"
        ariaLabel="Penutup transisi batik menuju footer"
      />

      <footer
        ref={footerRef}
        className="relative overflow-hidden bg-[var(--bg-dark-section)] text-[var(--text-on-dark)]"
      >
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 pb-0 pt-12 sm:px-8 lg:px-10 xl:px-12">
          {/* 4-Column Refined Espresso Grid */}
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {/* Column 1: Brand Emblem + Story + Trust Badges */}
            <div className="lg:col-span-4">
              <Link href="/" className="group inline-flex items-center gap-3.5">
                <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-full bg-[#fffbf4] px-1 py-0.5 shadow-sm ring-1 ring-white/25 transition-transform duration-200 group-hover:scale-105">
                  <Image
                    src="/images/icon-canting-nav.png"
                    alt="Logo Canting Kenanga Batik"
                    width={112}
                    height={80}
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="font-serif text-xl font-bold uppercase tracking-[0.14em] text-[#fffbf4]">
                  Kenanga Batik
                </span>
              </Link>

              <p className="mt-4 max-w-sm text-xs leading-relaxed text-[var(--text-on-dark)]/75 sm:text-[13px]">
                Kain batik tulis, cap, dan kombinasi karya ibu-ibu pengrajin RT
                07 Bakulan Wetan, Bantul, Yogyakarta. Melestarikan tradisi
                canting dan cap dalam setiap helai kain bermotif filosofis.
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {TRUST_ITEMS.map(({ icon: Icon, label }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[10px] font-semibold text-[#f6efe4]"
                  >
                    <Icon
                      className="h-3 w-3 text-[#d4a563]"
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Column 2: Jelajahi */}
            <div className="lg:col-span-2">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#d4a563]">
                Jelajahi
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-[13px] text-[var(--text-on-dark)]/80">
                <li>
                  <Link
                    href="/koleksi"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Koleksi 26 Motif
                  </Link>
                </li>
                <li>
                  <Link
                    href="/pameran-3d"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Pameran 3D Undagi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/jejak"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Akar &amp; Jejak Tradisi
                  </Link>
                </li>
                <li>
                  <Link
                    href="/pengrajin"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Cerita Pengrajin
                  </Link>
                </li>
                <li>
                  <Link
                    href="/custom"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Kalkulator Kain Custom
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Layanan & Informasi */}
            <div className="lg:col-span-3">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#d4a563]">
                Layanan &amp; Informasi
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-[13px] text-[var(--text-on-dark)]/80">
                <li>
                  <Link
                    href="/custom"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Konsultasi Kain Custom
                  </Link>
                </li>
                <li>
                  <Link
                    href="/koleksi"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Katalog Ready Stock
                  </Link>
                </li>
                <li>
                  <a
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Kunjungan Sanggar
                  </a>
                </li>
                <li>
                  <a
                    href={waPartnerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#d4a563]"
                  >
                    Pemesanan &amp; Kemitraan
                  </a>
                </li>
              </ul>

              <p className="mt-4 border-t border-white/12 pt-3 text-xs leading-relaxed text-[var(--text-on-dark)]/60">
                Ukuran Kain: 2 m &middot; 2,25 m &middot; 2,5 m &amp; Custom
              </p>
            </div>

            {/* Column 4: Sanggar & Lokasi Produksi + WA Pill + Rounded Map Card */}
            <div className="lg:col-span-3">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#d4a563]">
                Sanggar &amp; Lokasi Produksi
              </h3>

              <p className="mt-3.5 flex items-start gap-2 text-xs leading-relaxed text-[var(--text-on-dark)]/85 sm:text-[13px]">
                <MapPin
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4a563]"
                  aria-hidden="true"
                />
                <span>
                  RT 07 Bakulan Wetan, Patalan, Jetis, Bantul, Daerah Istimewa
                  Yogyakarta
                </span>
              </p>

              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-[#d4a563]/45 bg-[#3a1614]/85 px-4 py-2 text-xs font-semibold text-[#fffbf4] transition-colors hover:border-[#d4a563]/80 hover:bg-[#5c1614]"
              >
                <MessageCircle
                  className="h-3.5 w-3.5 text-[#d4a563]"
                  aria-hidden="true"
                />
                <span>WhatsApp 0813-1001-8877</span>
              </a>

              {/* Rounded Live Google Maps Card with Floating Pill */}
              <div className="relative mt-3.5 h-[132px] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#1e120d]">
                <iframe
                  title="Peta Lokasi Kenanga Batik di Bakulan Wetan, Bantul"
                  src={MAPS_EMBED_URL}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-full w-full border-0"
                />
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#221410]/90 px-3 py-1 text-[11px] font-semibold text-[#fffbf4] shadow-md backdrop-blur-sm transition-colors hover:bg-[#7a0400]"
                >
                  <span>Buka Google Maps</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Compact Copyright & Back-to-Top Row */}
          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-4 text-[11px] text-[var(--text-on-dark)]/65 sm:flex-row sm:items-center">
            <p>
              &copy; 2026 Kenanga Batik &bull; Bakulan Wetan, Patalan, Jetis,
              Bantul, DIY. Peserta Pameran Undagi (25&ndash;30 November 2026).
            </p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#d4a563]/45 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-[#fffbf4] transition-colors hover:border-[#d4a563]/80 hover:bg-white/15"
            >
              <span>Kembali ke Atas</span>
              <ArrowUp className="h-3 w-3 text-[#d4a563]" aria-hidden="true" />
            </button>
          </div>

          {/* Subtle Recessed Background Display Wordmark (repeatable live scroll reveal) */}
          <div className="-mt-1 overflow-hidden pb-2 pt-3 text-center">
            <motion.p
              style={
                prefersReduced
                  ? undefined
                  : {
                      y: wordmarkY,
                      opacity: wordmarkOpacity,
                      scale: wordmarkScale,
                    }
              }
              className="select-none bg-gradient-to-b from-[#d4a563]/34 via-[#d4a563]/14 to-transparent bg-clip-text font-display text-[2.6rem] font-black uppercase leading-[0.88] tracking-[0.04em] text-transparent transition-colors duration-500 hover:from-[#e6bc7a]/55 hover:via-[#d4a563]/24 will-change-transform sm:text-6xl md:text-7xl lg:text-[6.25rem] xl:text-[7.5rem]"
            >
              Kenanga Batik
            </motion.p>
          </div>
        </div>
      </footer>
    </>
  );
}
