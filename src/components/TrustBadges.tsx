const MARQUEE_ITEMS = [
  "BATIK TULIS",
  "BATIK CAP",
  "KOMBINASI",
  "BAKULAN WETAN BANTUL",
  "PAMERAN UNDAGI 2026",
  "NIB & HKI RESMI",
  "CUSTOM 2M • 2,25M • 2,5M",
];

function MarqueeSequence({ suffix }: { suffix: string }) {
  return (
    <div className="flex shrink-0 items-center gap-7 pr-7">
      {MARQUEE_ITEMS.map((item) => (
        <div
          key={`${item}-${suffix}`}
          className="flex items-center gap-7"
        >
          <span className="whitespace-nowrap text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-on-dark)] sm:text-[13px]">
            {item}
          </span>
          <span
            aria-hidden="true"
            className="text-[11px] text-[#d9cbb8]/75"
          >
            &#9733;
          </span>
        </div>
      ))}
    </div>
  );
}

export default function TrustBadges() {
  return (
    <div
      role="region"
      aria-label="Keunggulan dan legalitas Kenanga Batik"
      className="w-full overflow-hidden border-y border-white/15 bg-[var(--bg-dark-section)] py-3 text-[var(--text-on-dark)]"
    >
      {/* Two identical 3× halves (~3750px each) ensure zero blank gap on any viewport including ultrawide/4K */}
      <div className="animate-marquee">
        <div className="flex shrink-0 items-center">
          <MarqueeSequence suffix="a1" />
          <MarqueeSequence suffix="a2" />
          <MarqueeSequence suffix="a3" />
        </div>
        <div aria-hidden="true" className="flex shrink-0 items-center">
          <MarqueeSequence suffix="b1" />
          <MarqueeSequence suffix="b2" />
          <MarqueeSequence suffix="b3" />
        </div>
      </div>
    </div>
  );
}
