"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GraduationCap,
  MapPin,
  MessageCircle,
  Play,
  ShieldCheck,
  X,
  ZoomIn,
} from "lucide-react";
import { WHATSAPP_DISPLAY, buildWhatsAppUrl } from "@/lib/whatsapp";
import { useLanguage } from "./LanguageProvider";

gsap.registerPlugin(ScrollTrigger);

type PhotoCategory = "semua" | "nyanting" | "pewarnaan" | "pameran";

interface DocumentationPhoto {
  id: string;
  number: string;
  category: Exclude<PhotoCategory, "semua">;
  categoryLabel: string;
  categoryLabelEn: string;
  title: string;
  titleEn: string;
  caption: string;
  captionEn: string;
  imageUrl: string;
  location: string;
  locationEn: string;
  focalPoint?: string;
}

const DOCUMENTATION_PHOTOS: readonly DocumentationPhoto[] = [
  // Nyanting & Cap (6 foto)
  {
    id: "nyanting-01",
    number: "01",
    category: "nyanting",
    categoryLabel: "Nyanting & Cap",
    categoryLabelEn: "Nyanting & Stamp",
    title: "Menorehkan Malam Motif Gunungan & Bambu",
    titleEn: "Tracing Wax for Gunungan & Bamboo Motif",
    caption:
      "Garis-garis motif gunungan dan bambu dilukis perlahan menggunakan canting tembaga berisi malam panas langsung di atas bentangan kain putih.",
    captionEn:
      "Gunungan and bamboo motif lines are slowly hand-drawn with a copper canting filled with hot beeswax directly on stretched white cloth.",
    imageUrl: "/images/produksi/nyanting-gunungan-bambu.jpg",
    location: "Sanggar RT 07 Bakulan Wetan",
    locationEn: "RT 07 Workshop, Bakulan Wetan",
    focalPoint: "object-[center_20%]",
  },
  {
    id: "nyanting-02",
    number: "02",
    category: "nyanting",
    categoryLabel: "Nyanting & Cap",
    categoryLabelEn: "Nyanting & Stamp",
    title: "Ketelatenan Nyanting di Atas Gawangan",
    titleEn: "Patient Nyanting Over the Wooden Gawangan",
    caption:
      "Kain dibentangkan di gawangan kayu agar tarikan garis malam tetap presisi, halus, dan tidak menetes di luar pola.",
    captionEn:
      "The fabric is draped across a wooden gawangan rack so every hot wax line stays crisp, delicate, and neatly within the drawn pattern.",
    imageUrl: "/images/produksi/membatik-gawangan.jpg",
    location: "Sanggar RT 07 Bakulan Wetan",
    locationEn: "RT 07 Workshop, Bakulan Wetan",
    focalPoint: "object-[center_20%]",
  },
  {
    id: "nyanting-03",
    number: "03",
    category: "nyanting",
    categoryLabel: "Nyanting & Cap",
    categoryLabelEn: "Nyanting & Stamp",
    title: "Membatik di Teras Asri Bakulan Wetan",
    titleEn: "Waxing on the Shaded Bakulan Wetan Porch",
    caption:
      "Suasana teduh di halaman rumah pengrajin menjadi ruang kerja sekaligus silaturahmi hangat antarwarga saat menyelesaikan pesanan kain.",
    captionEn:
      "The shaded village terrace doubles as a peaceful workspace and warm gathering spot as neighbors finish fabric orders together.",
    imageUrl: "/images/produksi/membatik-teras-desa.jpg",
    location: "Bakulan Wetan, Patalan",
    locationEn: "Bakulan Wetan, Patalan",
    focalPoint: "object-[center_55%]",
  },
  {
    id: "nyanting-04",
    number: "04",
    category: "nyanting",
    categoryLabel: "Nyanting & Cap",
    categoryLabelEn: "Nyanting & Stamp",
    title: "Ragam Motif Kontemporer di Ruang Sanggar",
    titleEn: "Contemporary Motifs Inside the Workshop",
    caption:
      "Selain motif klasik Yogyakarta, pengrajin juga mengerjakan motif edukasi dan kontemporer sesuai permintaan seragam sekolah maupun komunitas.",
    captionEn:
      "Beyond classic Yogyakarta patterns, artisans craft educational and contemporary motifs commissioned for school and community uniforms.",
    imageUrl: "/images/produksi/nyanting-motif-edukasi.jpg",
    location: "Sanggar RT 07 Bakulan Wetan",
    locationEn: "RT 07 Workshop, Bakulan Wetan",
  },
  {
    id: "nyanting-05",
    number: "05",
    category: "nyanting",
    categoryLabel: "Nyanting & Cap",
    categoryLabelEn: "Nyanting & Stamp",
    title: "Tahap Mbironi pada Kain Dasar Marun",
    titleEn: "Mbironi Wax-Sealing on Maroon Cloth",
    caption:
      "Bagian motif tertentu ditutup kembali dengan malam pada tahap mbironi supaya warna marun soga tetap terjaga tajam saat pencelupan berikutnya.",
    captionEn:
      "Selected pattern areas are sealed again with wax during the mbironi stage so the rich soga maroon dye stays crisp through the next dye bath.",
    imageUrl: "/images/produksi/mbironi-kain-marun.jpg",
    location: "Sanggar RT 07 Bakulan Wetan",
    locationEn: "RT 07 Workshop, Bakulan Wetan",
  },
  {
    id: "nyanting-06",
    number: "06",
    category: "nyanting",
    categoryLabel: "Nyanting & Cap",
    categoryLabelEn: "Nyanting & Stamp",
    title: "Persiapan Wajan Malam, Cap Tembaga & Cap Kertas",
    titleEn: "Wax Pan, Copper Stamp & Paper Stamp Prep",
    caption:
      "Kenanga Batik menggunakan dua jenis stempel: cap tembaga dan cap kertas buatan sendiri yang lebih ekonomis serta membuka ruang inovasi motif beragam untuk seri Cap & Kombinasi.",
    captionEn:
      "Kenanga Batik uses two stamp types: copper stamps and handmade paper stamps (cap kertas), lowering cost and unlocking diverse new motifs for our Cap and Combination series.",
    imageUrl: "/images/produksi/proses-batik-cap.jpg",
    location: "Area Cap, Bakulan Wetan",
    locationEn: "Stamping Area, Bakulan Wetan",
  },

  // Pewarnaan & Sanggar (5 foto)
  {
    id: "pewarnaan-07",
    number: "07",
    category: "pewarnaan",
    categoryLabel: "Pewarnaan & Sanggar",
    categoryLabelEn: "Dyeing & Workshop",
    title: "Gotong Royong Ibu-Ibu RT 07 Bakulan Wetan",
    titleEn: "Community Craft by RT 07 Bakulan Wetan Women",
    caption:
      "Tiga pengrajin mengerjakan satu bentangan kain lebar bersama-sama—cerminan semangat pemberdayaan ekonomi warga desa sejak 2024.",
    captionEn:
      "Three artisans collaborate on a single wide sheet of cloth—reflecting the spirit of village economic empowerment since 2024.",
    imageUrl: "/images/produksi/gotong-royong-bakulan.jpg",
    location: "Pelataran Sanggar Bakulan Wetan",
    locationEn: "Bakulan Wetan Workshop Yard",
    focalPoint: "object-[center_25%]",
  },
  {
    id: "pewarnaan-08",
    number: "08",
    category: "pewarnaan",
    categoryLabel: "Pewarnaan & Sanggar",
    categoryLabelEn: "Dyeing & Workshop",
    title: "Pewarnaan Colet Motif Sekar Jagad",
    titleEn: "Colet Hand-Dyeing on Sekar Jagad Motif",
    caption:
      "Setiap bidang motif Sekar Jagad diisi warna satu per satu menggunakan kuas tangan agar gradasi tampak hidup dan berlapis.",
    captionEn:
      "Each section of the Sekar Jagad motif is brush-dyed one by one by hand (colet) so the color gradients appear vivid and layered.",
    imageUrl: "/images/produksi/pewarnaan-sekar-jagad.jpg",
    location: "Pelataran Sanggar Bakulan Wetan",
    locationEn: "Bakulan Wetan Workshop Yard",
  },
  {
    id: "pewarnaan-09",
    number: "09",
    category: "pewarnaan",
    categoryLabel: "Pewarnaan & Sanggar",
    categoryLabelEn: "Dyeing & Workshop",
    title: "Detail Kuas Colet di Bentangan Pamedangan",
    titleEn: "Fine Colet Brushwork on Stretched Fabric",
    caption:
      "Ketelitian sapuan warna di setiap sudut garis malam memastikan batas antarwarna bersih sebelum masuk proses fiksasi dan pelorodan.",
    captionEn:
      "Careful brushstrokes inside every wax outline keep color borders crisp before color fixation and wax boiling (pelorodan).",
    imageUrl: "/images/produksi/colet-halus-sekar-jagad.jpg",
    location: "Pelataran Sanggar Bakulan Wetan",
    locationEn: "Bakulan Wetan Workshop Yard",
  },
  {
    id: "pewarnaan-10",
    number: "10",
    category: "pewarnaan",
    categoryLabel: "Pewarnaan & Sanggar",
    categoryLabelEn: "Dyeing & Workshop",
    title: "Kebersamaan Lintas Warga di Pelataran Sanggar",
    titleEn: "Neighbors Gathering in the Workshop Courtyard",
    caption:
      "Bukan hanya ibu-ibu, bapak-bapak dan warga sekitar turut mendampingi kegiatan sanggar agar tradisi membatik tumbuh menjadi milik bersama.",
    captionEn:
      "Both women and men from the neighborhood support workshop sessions, helping the batik tradition grow as a shared community heritage.",
    imageUrl: "/images/produksi/kebersamaan-warga-nyanting.jpg",
    location: "RT 07 Bakulan Wetan",
    locationEn: "RT 07 Bakulan Wetan",
    focalPoint: "object-[center_25%]",
  },
  {
    id: "pewarnaan-11",
    number: "11",
    category: "pewarnaan",
    categoryLabel: "Pewarnaan & Sanggar",
    categoryLabelEn: "Dyeing & Workshop",
    title: "Hasil Eksplorasi Warna Batik Cap & Tie-Dye",
    titleEn: "Batik Cap & Tie-Dye Color Exploration",
    caption:
      "Buah inovasi teknik cap dan tie-dye yang dikembangkan bersama tim PISN 2026 ISI Yogyakarta untuk menghasilkan spektrum warna segar.",
    captionEn:
      "Results of stamping and tie-dye innovation developed with the PISN 2026 ISI Yogyakarta team to produce vibrant, modern palettes.",
    imageUrl: "/images/produksi/hasil-pewarnaan-kain.jpg",
    location: "Meja Produksi, Bakulan Wetan",
    locationEn: "Production Table, Bakulan Wetan",
  },

  // Pameran Undagi 2026 (9 foto)
  {
    id: "pameran-12",
    number: "12",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Booth Utama Kenanga Batik di Pameran Undagi",
    titleEn: "Kenanga Batik Main Booth at Pameran Undagi",
    caption:
      "Penampilan resmi Kenanga Batik pada Pameran Undagi (25–30 November 2026), menampilkan kain lembaran, busana display, serta kerajinan pendukung.",
    captionEn:
      "Kenanga Batik's official showcase at Pameran Undagi (Nov 25–30, 2026), presenting batik fabric sheets, styled apparel, and complementary crafts.",
    imageUrl: "/images/pameran/booth-utama-undagi.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
  },
  {
    id: "pameran-13",
    number: "13",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Deretan Kain Unggulan Merak, Naga & Parang",
    titleEn: "Featured Merak, Dragon & Parang Fabric Rack",
    caption:
      "Koleksi andalan berderet di rak pajang agar pengunjung dapat membandingkan kekayaan tekstur malam dan detail warna secara langsung.",
    captionEn:
      "Signature fabrics line the display rack so visitors can compare beeswax textures and layered dyeing up close.",
    imageUrl: "/images/pameran/display-motif-merak.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
  },
  {
    id: "pameran-14",
    number: "14",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Persiapan & Penataan Etalase oleh Pengrajin",
    titleEn: "Booth Setup & Display Styling by Artisans",
    caption:
      "Ibu-ibu pengrajin menata sendiri lipatan kain dan rak display sejak pagi untuk menyambut pengunjung pameran.",
    captionEn:
      "Artisans personally folded fabrics and arranged the display racks from early morning to welcome exhibition guests.",
    imageUrl: "/images/pameran/suasana-booth-undagi.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
  },
  {
    id: "pameran-15",
    number: "15",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Menyambut Pengunjung dengan Hangat di Meja Kain",
    titleEn: "Warmly Welcoming Guests at the Fabric Table",
    caption:
      "Interaksi langsung antara pembuat dan pencinta batik menjadi momen berharga untuk memperkenalkan karakter kain Bakulan Wetan.",
    captionEn:
      "Direct conversation between makers and batik lovers created meaningful moments to share the character of Bakulan Wetan cloth.",
    imageUrl: "/images/pameran/interaksi-pengrajin.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
    focalPoint: "object-[center_20%]",
  },
  {
    id: "pameran-16",
    number: "16",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Berbagi Cerita Filosofi Motif kepada Pengunjung",
    titleEn: "Sharing Motif Philosophy with Visitors",
    caption:
      "Setiap pengunjung yang singgah mendapatkan cerita langsung mengenai teknik pengerjaan, pilihan ukuran kain, hingga perawatan batik.",
    captionEn:
      "Every guest stopping by learned firsthand about crafting techniques, fabric length options, and proper batik care.",
    imageUrl: "/images/pameran/penjelasan-motif-undagi.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
    focalPoint: "object-[center_20%]",
  },
  {
    id: "pameran-17",
    number: "17",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Kurasi Lembaran Kain Siap Pamer di Booth",
    titleEn: "Curated Fabric Sheets Ready for Display",
    caption:
      "Lembaran kain ukuran 2 m hingga 2,5 m ditata rapi berdasarkan teknik dan palet warna agar mudah dipilih oleh calon pembeli.",
    captionEn:
      "Fabric sheets sized 2 m to 2.5 m were neatly organized by technique and color palette for effortless browsing.",
    imageUrl: "/images/pameran/kurasi-kain-undagi.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
  },
  {
    id: "pameran-18",
    number: "18",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Antusiasme Generasi Muda di Booth Kenanga Batik",
    titleEn: "Young Visitors Exploring Kenanga Batik",
    caption:
      "Kehadiran pengunjung muda menunjukkan bahwa batik tulis dan kombinasi lokal Bantul tetap relevan dan diminati lintas generasi.",
    captionEn:
      "Strong turnout from younger visitors showed that Bantul's hand-drawn and combination batik remains vibrant across generations.",
    imageUrl: "/images/pameran/pengunjung-pameran.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
    focalPoint: "object-[center_22%]",
  },
  {
    id: "pameran-19",
    number: "19",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Apresiasi Langsung terhadap Kualitas Batik Tulis",
    titleEn: "Admiring Hand-Drawn Batik Craftsmanship",
    caption:
      "Para tamu mengamati kehalusan garis canting dan kestabilan warna pada koleksi lembaran kain Kenanga Batik di meja pamer.",
    captionEn:
      "Guests closely examined the fine canting wax lines and color consistency across Kenanga Batik's exhibited cloth sheets.",
    imageUrl: "/images/pameran/tamu-booth-undagi.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
    focalPoint: "object-[center_22%]",
  },
  {
    id: "pameran-20",
    number: "20",
    category: "pameran",
    categoryLabel: "Pameran Undagi 2026",
    categoryLabelEn: "Pameran Undagi 2026",
    title: "Liputan & Dokumentasi Karya UMKM Bantul",
    titleEn: "Media Coverage of Bantul MSME Works",
    caption:
      "Momen dokumentasi media terhadap booth Kenanga Batik bersama ibu-ibu pengrajin yang bangga memperkenalkan karya desa.",
    captionEn:
      "Press documentation capturing the Kenanga Batik booth alongside village artisans proudly introducing their handmade works.",
    imageUrl: "/images/pameran/etalase-kain-undagi.jpg",
    location: "Pameran Undagi 2026, Yogyakarta",
    locationEn: "Pameran Undagi 2026, Yogyakarta",
    focalPoint: "object-[center_22%]",
  },
];

// Curated opening 7 highlights for the default "Semua" tab, matched to Bento aspect ratios
const CURATED_ALL_IDS: readonly string[] = [
  "pameran-12", // Lead wide (1600x958 landscape)
  "nyanting-01", // Tall portrait center (1200x1600 portrait)
  "nyanting-04", // Stack top-right (1600x1200 landscape)
  "pewarnaan-11", // Stack bottom-right (1600x1200 landscape)
  "pewarnaan-08", // Row 2 col 1
  "pameran-13", // Row 2 col 2 (1600x1200 landscape)
  "pameran-18", // Row 2 col 3 (1600x1200 landscape)
];

const CRAFT_STAGES: readonly {
  step: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  batikEdgeUrl: string;
  targetCategory: Exclude<PhotoCategory, "semua">;
}[] = [
  {
    step: "01",
    title: "Pola & Nyanting",
    subtitle: "Goresan malam panas",
    imageUrl: "/images/produksi/nyanting-gunungan-bambu.jpg",
    batikEdgeUrl: "/images/produk/parang-klasik.jpg",
    targetCategory: "nyanting",
  },
  {
    step: "02",
    title: "Pewarnaan Colet",
    subtitle: "Gradasi kuas tangan",
    imageUrl: "/images/produksi/pewarnaan-sekar-jagad.jpg",
    batikEdgeUrl: "/images/produk/sekar-jagad.jpg",
    targetCategory: "pewarnaan",
  },
  {
    step: "03",
    title: "Cap Tembaga, Kertas & Mbironi",
    subtitle: "Inovasi cap buatan sendiri",
    imageUrl: "/images/produksi/mbironi-kain-marun.jpg",
    batikEdgeUrl: "/images/produk/merak-kenanga.jpg",
    targetCategory: "nyanting",
  },
  {
    step: "04",
    title: "Kurasi & Pameran",
    subtitle: "Siap tampil di Undagi",
    imageUrl: "/images/produksi/hasil-pewarnaan-kain.jpg",
    batikEdgeUrl: "/images/produk/kawung-emas-bantul.jpg",
    targetCategory: "pameran",
  },
];

const VIDEO_CLIPS = [
  {
    id: "vid-proses",
    src: "/videos/proses-membatik.mp4",
    poster: "/images/produksi/nyanting-gunungan-bambu.jpg",
    duration: "0:10",
    title: "Proses Nyanting di Sanggar RT 07",
    titleEn: "Nyanting Process at RT 07 Workshop",
  },
  {
    id: "vid-aktivitas",
    src: "/videos/aktivitas-sanggar.mp4",
    poster: "/images/produksi/gotong-royong-bakulan.jpg",
    duration: "0:22",
    title: "Aktivitas Gotong Royong Pengrajin",
    titleEn: "Artisans Working Together",
  },
  {
    id: "vid-ngelorot",
    src: "/videos/proses-ngelorot.mp4",
    poster: "/images/produksi/proses-ngelorot-poster.jpg",
    duration: "1:02",
    title: "Proses Ngelorot (Pelorodan Malam)",
    titleEn: "Ngelorot (Hot Wax Removal) Process",
  },
  {
    id: "vid-pameran",
    src: "/videos/suasana-pameran-undagi.mp4",
    poster: "/images/pameran/booth-utama-undagi.jpg",
    duration: "0:09",
    title: "Suasana Pameran Undagi 2026",
    titleEn: "Pameran Undagi 2026 Atmosphere",
  },
] as const;

const MENTORING_LECTURERS = [
  "Dr. Sugeng Wardoyo, M.Sn",
  "Dr. Arif Suharson, M.Sn",
  "Riza Septriani Dewi, M.Des",
] as const;

const FILTER_TABS: readonly { id: PhotoCategory; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "nyanting", label: "Nyanting & Cap" },
  { id: "pewarnaan", label: "Pewarnaan" },
  { id: "pameran", label: "Pameran Undagi" },
];

// Repeating zigzag tumpal edge polygon on the left side of the right-hand batik strip
const TUMPAL_CLIP_PATH =
  "polygon(32% 0%, 100% 0%, 100% 100%, 32% 100%, 0% 95%, 32% 90%, 0% 85%, 32% 80%, 0% 75%, 32% 70%, 0% 65%, 32% 60%, 0% 55%, 32% 50%, 0% 45%, 32% 40%, 0% 35%, 32% 30%, 0% 25%, 32% 20%, 0% 15%, 32% 10%, 0% 5%)";

function BatikTumpalEdge({
  src,
  wide = false,
}: {
  src: string;
  wide?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 right-0 z-10 overflow-hidden transition-all duration-300 ${
        wide
          ? "w-7 group-hover:w-8 sm:w-9 sm:group-hover:w-10"
          : "w-6 group-hover:w-7 sm:w-7 sm:group-hover:w-8"
      }`}
      style={{ clipPath: TUMPAL_CLIP_PATH }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover object-center"
      />
    </div>
  );
}

const SPROCKET_COUNT = 7;

function FilmstripSprockets() {
  return (
    <div
      aria-hidden="true"
      className="flex w-3.5 shrink-0 flex-col justify-between bg-[#1b110d] px-[3px] py-2 sm:w-4"
    >
      {Array.from({ length: SPROCKET_COUNT }).map((_, i) => (
        <span
          key={i}
          className="block h-2.5 w-full rounded-[2px] bg-[#ebe2d3]/85"
        />
      ))}
    </div>
  );
}

function GalleryBentoCard({
  photo,
  displayIndex,
  onClick,
  variant = "standard",
  className = "",
  prefersReduced,
  eager = false,
  isEn = false,
}: {
  photo: DocumentationPhoto;
  displayIndex: number;
  onClick: () => void;
  variant?: "lead" | "tall" | "stacked" | "standard";
  className?: string;
  prefersReduced: boolean;
  eager?: boolean;
  isEn?: boolean;
}) {
  const displayNumber = String(displayIndex + 1).padStart(2, "0");
  const isLead = variant === "lead";
  const isCompact = variant === "stacked";
  const title = isEn ? photo.titleEn : photo.title;
  const caption = isEn ? photo.captionEn : photo.caption;
  const categoryLabel = isEn ? photo.categoryLabelEn : photo.categoryLabel;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.4,
        delay: Math.min(displayIndex, 6) * 0.04,
        ease: "easeOut",
      }}
      className={`group relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-[#e7dccb] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a3b] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] ${className}`}
      aria-label={
        isEn
          ? `Enlarge photo ${displayNumber}: ${title}`
          : `Perbesar foto ${displayNumber}: ${title}`
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.imageUrl}
        alt={title}
        loading={eager ? "eager" : "lazy"}
        className={`block h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
          photo.focalPoint ?? "object-center"
        }`}
      />

      {/* Subtle bottom scrim strictly for crisp label legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#190d09]/82 via-[#190d09]/22 to-transparent"
      />

      {/* Top-right Zoom pill (revealed cleanly on hover) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#221410]/80 px-2.5 py-1 text-[11px] font-semibold text-[#fffbf4] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      >
        <ZoomIn className="h-3 w-3 text-[#d4a563]" />
        <span className={isCompact ? "hidden xl:inline" : ""}>
          {isEn ? "Zoom" : "Perbesar"}
        </span>
      </span>

      {/* Minimal Bottom-Left Editorial Label */}
      <div
        className={`absolute inset-x-0 bottom-0 ${
          isLead ? "p-4 sm:p-5" : isCompact ? "p-3 sm:p-3.5" : "p-3.5 sm:p-4"
        }`}
      >
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#e7d4b7]">
          <span className="font-display text-[#f3cfa0]">{displayNumber}</span>
          <span aria-hidden="true">&middot;</span>
          <span className="truncate">{categoryLabel}</span>
        </p>
        <h3
          className={`mt-0.5 line-clamp-1 font-serif font-bold leading-snug text-[#fffbf4] transition-colors group-hover:text-[#f3cfa0] ${
            isLead
              ? "text-base sm:text-xl"
              : isCompact
              ? "text-[13px] sm:text-[15px]"
              : "text-sm sm:text-[16px]"
          }`}
        >
          {title}
        </h3>
        {isLead && (
          <p className="mt-1 hidden line-clamp-1 text-xs leading-relaxed text-[#efe5d7]/85 sm:block">
            {caption}
          </p>
        )}
      </div>
    </motion.button>
  );
}

export default function StorySection() {
  const { lang, dict } = useLanguage();
  const isEn = lang === "en";
  const sectionRef = useRef<HTMLElement>(null);
  const [activeCategory, setActiveCategory] = useState<PhotoCategory>("semua");
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [playingVideos, setPlayingVideos] = useState<Record<string, boolean>>(
    {}
  );
  const prefersReduced = Boolean(useReducedMotion());

  // Reading progress bar "Benang Malam"
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const smoothReadingProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  const filteredPhotos = useMemo(() => {
    if (activeCategory === "semua") {
      const curated = CURATED_ALL_IDS.map((id) =>
        DOCUMENTATION_PHOTOS.find((item) => item.id === id)
      ).filter((item): item is DocumentationPhoto => Boolean(item));
      const curatedSet = new Set(CURATED_ALL_IDS);
      const rest = DOCUMENTATION_PHOTOS.filter(
        (item) => !curatedSet.has(item.id)
      );
      return [...curated, ...rest];
    }
    return DOCUMENTATION_PHOTOS.filter(
      (item) => item.category === activeCategory
    );
  }, [activeCategory]);

  const initialLimit =
    activeCategory === "semua" || activeCategory === "pameran"
      ? 7
      : filteredPhotos.length;
  const visiblePhotos = showAllPhotos
    ? filteredPhotos
    : filteredPhotos.slice(0, initialLimit);
  const remainingCount = Math.max(
    0,
    filteredPhotos.length - visiblePhotos.length
  );
  const canExpand = filteredPhotos.length > initialLimit;

  const categoryCounts = useMemo(
    () => ({
      semua: DOCUMENTATION_PHOTOS.length,
      nyanting: DOCUMENTATION_PHOTOS.filter((p) => p.category === "nyanting")
        .length,
      pewarnaan: DOCUMENTATION_PHOTOS.filter((p) => p.category === "pewarnaan")
        .length,
      pameran: DOCUMENTATION_PHOTOS.filter((p) => p.category === "pameran")
        .length,
    }),
    []
  );

  const handleStageClick = useCallback(
    (category: Exclude<PhotoCategory, "semua">) => {
      setActiveCategory(category);
      setShowAllPhotos(false);
      setLightboxIndex(null);
      const target = document.getElementById("galeri-dokumentasi");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    []
  );

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const showPrevPhoto = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredPhotos.length === 0) return prev;
      return (prev - 1 + filteredPhotos.length) % filteredPhotos.length;
    });
  }, [filteredPhotos.length]);

  const showNextPhoto = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredPhotos.length === 0) return prev;
      return (prev + 1) % filteredPhotos.length;
    });
  }, [filteredPhotos.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") showPrevPhoto();
      if (event.key === "ArrowRight") showNextPhoto();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, closeLightbox, showPrevPhoto, showNextPhoto]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const heroImg = section.querySelector<HTMLElement>(
          "[data-story-parallax]"
        );
        if (heroImg) {
          gsap.fromTo(
            heroImg,
            { yPercent: -5, scale: 1.08 },
            {
              yPercent: 5,
              scale: 1.01,
              ease: "none",
              scrollTrigger: {
                trigger: heroImg.parentElement ?? heroImg,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.7,
              },
            }
          );
        }
      });
    }, sectionRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  const activePhoto =
    lightboxIndex !== null ? filteredPhotos[lightboxIndex] ?? null : null;

  const visitWhatsAppUrl = buildWhatsAppUrl(
    isEn
      ? "Hello Kenanga Batik, I would like to visit the RT 07 Bakulan Wetan workshop to see the batik-making process in person. Please share available visit times. Thank you!"
      : "Halo Kenanga Batik, saya tertarik untuk berkunjung ke sanggar RT 07 Bakulan Wetan dan melihat proses membatik langsung. Mohon informasi jadwal kunjungan. Terima kasih!"
  );

  // Duplicate 2 sets per half (8 cards × 2 halves = 16 cards) so wide 1440px–2560px screens
  // have zero right-side whitespace at every frame of the seamless -50% → 0% loop.
  const singleHalfItems = prefersReduced
    ? CRAFT_STAGES.map((item) => ({ ...item, dupKey: `${item.step}-r` }))
    : [
        ...CRAFT_STAGES.map((item) => ({ ...item, dupKey: `${item.step}-1` })),
        ...CRAFT_STAGES.map((item) => ({ ...item, dupKey: `${item.step}-2` })),
      ];
  const marqueeHalves = prefersReduced ? [0] : [0, 1];

  return (
    <section
      ref={sectionRef}
      id="pengrajin"
      className="relative bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      aria-labelledby="pengrajin-heading"
    >
      {/* Reading Progress Bar "Benang Malam" */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothReadingProgress }}
        className="sticky top-[64px] z-30 h-[2.5px] w-full origin-left bg-gradient-to-r from-[#7a0400] via-[#c88a3b] to-[#d4a563]"
      />

      {/* 1. Centered Editorial Masthead (Image 1 Rhythm) */}
      <header className="mx-auto max-w-4xl px-5 pb-10 pt-10 text-center sm:px-8 sm:pb-12 sm:pt-14">
        <p className="inline-flex items-center justify-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8a6035] sm:text-[11px]">
          <span className="h-px w-6 bg-[#c88a3b]" aria-hidden="true" />
          <span>{dict.pengrajin.eyebrow}</span>
          <span className="h-px w-6 bg-[#c88a3b]" aria-hidden="true" />
        </p>
        <h1
          id="pengrajin-heading"
          className="mt-3.5 font-serif text-4xl font-bold leading-[1.08] tracking-tight text-[#221410] sm:text-5xl lg:text-[3.75rem]"
        >
          {dict.pengrajin.title}
        </h1>
        <p className="mt-3 font-serif text-base italic text-[#6d4e3b] sm:text-lg">
          {isEn
            ? "Traces, dedication, and warmth of Bakulan Wetan village artisans."
            : "Rekam jejak, keringat, dan tawa ibu-ibu pengrajin desa."}
        </p>
      </header>

      {/* 2. Split Documentary Hero (Image 1 + Right Batik Tumpal Edge Opsi A) */}
      <div className="border-y border-[#dfd2c0] bg-[#fbf6ee]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12">
          {/* Left: Full-Bleed Authentic Photo with Parallax & Tumpal Batik Strip */}
          <div className="group relative aspect-[16/11] w-full overflow-hidden bg-[#221410] lg:col-span-6 lg:aspect-auto lg:min-h-[380px]">
            <Image
              data-story-parallax
              src="/images/produksi/gotong-royong-bakulan.jpg"
              alt="Ibu-ibu pengrajin RT 07 Bakulan Wetan membentangkan dan mewarnai kain batik bersama"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center will-change-transform"
            />
            <BatikTumpalEdge src="/images/produk/merak-kenanga.jpg" wide />
          </div>

          {/* Right: Editorial Prose + Minimal Dot-Separated Metrics */}
          <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:col-span-6 lg:px-14">
            <p className="max-w-lg text-sm leading-[1.75] text-[#4c382c] sm:text-[15.5px]">
              {isEn ? (
                <>
                  More than fabric — this is a living craft space. From the 2024{" "}
                  <strong>ISI Yogyakarta</strong> workshop to the{" "}
                  <strong>Pameran Undagi 2026</strong> stage, here is the real
                  journey of Bakulan Wetan women artisans in Bantul, Yogyakarta.
                </>
              ) : (
                <>
                  Ini bukan sekadar kain, melainkan ruang hidup. Dari pelatihan seni
                  kriya batik <strong>ISI Yogyakarta</strong> tahun 2024 hingga
                  panggung <strong>Pameran Undagi 2026</strong>, inilah rekam nyata
                  ketekunan ibu-ibu pengrajin Bakulan Wetan, Patalan, Jetis, Bantul.
                </>
              )}
            </p>

            <div className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-4 border-t border-[#dfd2c0] pt-6 sm:gap-x-7">
              {(isEn
                ? [
                    { value: "2024", label: "Founded" },
                    { value: "12×", label: "ISI Sessions" },
                    { value: "20+", label: "Photo Archive" },
                    { value: "100%", label: "Village Made" },
                  ]
                : [
                    { value: "2024", label: "Tahun Berdiri" },
                    { value: "12×", label: "Sesi Kriya ISI" },
                    { value: "20+", label: "Arsip Dokumenter" },
                    { value: "100%", label: "Swadaya Desa" },
                  ]
              ).map((stat, idx) => (
                <div key={stat.label} className="flex items-baseline gap-5 sm:gap-7">
                  <div>
                    <p className="font-serif text-2xl font-bold leading-none text-[#221410] sm:text-[1.9rem]">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-[#7b6250]">
                      {stat.label}
                    </p>
                  </div>
                  {idx < 3 && (
                    <span
                      aria-hidden="true"
                      className="hidden h-1 w-1 rounded-full bg-[#c88a3b] sm:inline-block"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Compact Editorial Strip: PISN 2026 + Penggerak UMKM (#sejarah-pisn anchor) */}
      <div
        id="sejarah-pisn"
        className="scroll-mt-24 border-b border-[#dfd2c0] bg-[var(--bg-canvas)]"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-[#dfd2c0] px-5 sm:px-8 lg:grid-cols-12 lg:divide-x lg:divide-y-0 lg:px-10 xl:px-12">
          {/* Left: PISN 2026 & ISI Yogyakarta */}
          <div className="flex flex-col gap-4 py-7 sm:flex-row sm:items-center lg:col-span-7 lg:pr-8">
            <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden rounded-lg border border-[#dfd2c0] bg-[#17212b] sm:w-44">
              <Image
                src="/images/produksi/pisn-2026-banner.jpg"
                alt="Spanduk Program Inovasi Seni Nusantara (PISN) Tahun 2026 UMKM Kenanga Batik"
                fill
                sizes="(max-width: 640px) 92vw, 180px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7a0400]">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn
                  ? "PISN 2026 • Kemdiktisaintek • May–Nov 2026"
                  : "PISN 2026 • Kemdiktisaintek • Mei–Nov 2026"}
              </p>
              <h2 className="mt-1 font-serif text-lg font-bold leading-snug text-[#221410] sm:text-xl">
                {isEn
                  ? "ISI Yogyakarta Collaboration & Village Development"
                  : "Kolaborasi ISI Yogyakarta & Pengembangan Desa"}
              </h2>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#6d4e3b]">
                <GraduationCap
                  className="h-3.5 w-3.5 shrink-0 text-[#9a6523]"
                  aria-hidden="true"
                />
                {MENTORING_LECTURERS.map((lecturer, i) => (
                  <span key={lecturer} className="font-medium">
                    {lecturer}
                    {i < MENTORING_LECTURERS.length - 1 ? " ·" : ""}
                  </span>
                ))}
              </p>
            </div>
          </div>

          {/* Right: Owner Profile */}
          <div className="flex items-center gap-4 py-7 lg:col-span-5 lg:pl-8">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[#c88a3b]/60 bg-[#e6dac8]">
              <Image
                src="/images/produksi/pemilik-kenanga-batik.jpg"
                alt="Sigit Prasetyo Wibowo — Pemilik UMKM Kenanga Batik"
                fill
                sizes="64px"
                className="object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#9a6523]">
                  {isEn ? "MSME Founder" : "Penggerak UMKM"}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#efe4d2] px-2 py-0.5 text-[10px] font-bold text-[#221410]">
                  <ShieldCheck className="h-2.5 w-2.5 text-[#7a0400]" aria-hidden="true" />
                  NIB &amp; HKI
                </span>
              </div>
              <p className="mt-0.5 font-serif text-lg font-bold leading-tight text-[#221410]">
                Sigit Prasetyo Wibowo
              </p>
              <p className="mt-0.5 text-xs italic text-[#6d4e3b]">
                {isEn
                  ? "“A space to learn and create, grown by the hands of our own villagers.”"
                  : "“Ruang belajar dan karya tumbuh dari tangan warga sendiri.”"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Empat Langkah Lahirnya Sehelai Kain — Smooth Left-to-Right Marquee + Batik Tumpal Edge (Images 2 & 3) */}
      <div className="overflow-hidden py-14 sm:py-16">
        <div className="mx-auto mb-6 flex max-w-[1440px] flex-col gap-1.5 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8 lg:px-10 xl:px-12">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#221410] sm:text-[2rem]">
              {dict.pengrajin.stagesTitle}
            </h2>
            <p className="mt-1 text-xs text-[#7b6250] sm:text-sm">
              {dict.pengrajin.stagesDesc}
            </p>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9a6523]">
            {dict.pengrajin.stagesAuto}
          </span>
        </div>

        <div className="craft-marquee-wrapper relative overflow-hidden">
          {/* Soft warm-paper side fade masks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-20 w-6 bg-gradient-to-r from-[var(--bg-canvas)] to-transparent sm:w-14"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 w-6 bg-gradient-to-l from-[var(--bg-canvas)] to-transparent sm:w-14"
          />

          <div className="craft-marquee-track py-2">
            {marqueeHalves.map((halfIdx) => (
              <div
                key={`half-${halfIdx}`}
                aria-hidden={halfIdx === 1 ? true : undefined}
                className={
                  prefersReduced
                    ? "flex w-full flex-wrap justify-center gap-4 px-5 sm:gap-5"
                    : "flex shrink-0 gap-4 pr-4 sm:gap-5 sm:pr-5"
                }
              >
                {singleHalfItems.map((stage) => (
                  <button
                    key={`${halfIdx}-${stage.dupKey}`}
                    type="button"
                    tabIndex={halfIdx === 1 ? -1 : undefined}
                    onClick={() => handleStageClick(stage.targetCategory)}
                    className="group relative aspect-[16/10] w-[270px] shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-[#221410] text-left shadow-[0_10px_24px_-12px_rgba(34,20,16,0.32)] transition-transform duration-300 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c88a3b] sm:w-[300px] lg:w-[330px]"
                    aria-label={`Lihat dokumentasi ${stage.title}`}
                  >
                    <Image
                      src={stage.imageUrl}
                      alt={stage.title}
                      fill
                      sizes="(max-width: 640px) 270px, 330px"
                      className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                    />

                    {/* Bottom contrast scrim only for crisp white label legibility */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#160b07]/88 via-[#160b07]/22 to-transparent"
                    />

                    {/* Authentic Batik Tumpal Right Edge Strip (Image 3) */}
                    <BatikTumpalEdge src={stage.batikEdgeUrl} />

                    {/* Number & Title */}
                    <div className="relative z-10 flex h-full flex-col justify-end p-4 pr-10 sm:p-5 sm:pr-11">
                      <span className="font-serif text-3xl font-light leading-none text-[#f4eadb] sm:text-[2.2rem]">
                        {stage.step}
                      </span>
                      <span className="mt-1 font-serif text-sm font-bold leading-snug text-[#fffbf4] sm:text-base">
                        {isEn
                          ? stage.step === "01"
                            ? "Sketch & Nyanting"
                            : stage.step === "02"
                              ? "Colet Hand-Dyeing"
                              : stage.step === "03"
                                ? "Copper, Paper Stamp & Mbironi"
                                : "Curation & Exhibition"
                          : stage.title}
                      </span>
                      <span className="text-[11px] font-medium text-[#e7d4b7]">
                        {isEn
                          ? stage.step === "01"
                            ? "Hot wax lines by hand"
                            : stage.step === "02"
                              ? "Hand-brushed gradients"
                              : stage.step === "03"
                                ? "Self-made stamp innovation"
                                : "Ready for Pameran Undagi"
                          : stage.subtitle}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Galeri Sanggar & Pameran Undagi 2026 (20 Clean Borderless Photos + Minimal Tabs) */}
      <div
        id="galeri-dokumentasi"
        className="mx-auto max-w-[1440px] scroll-mt-24 px-5 pb-14 pt-4 sm:px-8 sm:pb-16 lg:px-10 xl:px-12"
      >
        <div className="flex flex-col gap-4 border-b border-[#dfd2c0] pb-5 md:flex-row md:items-end md:justify-between">
          <h2 className="font-serif text-2xl font-bold text-[#221410] sm:text-[2rem]">
            {dict.pengrajin.galleryTitle}
          </h2>

          {/* Minimalist Underlined Tabs (Image 1 Style) */}
          <div
            role="tablist"
            aria-label="Filter kategori dokumentasi"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:gap-x-3 sm:text-[13px]"
          >
            {FILTER_TABS.map((tab, idx) => {
              const isActive = activeCategory === tab.id;
              const count = categoryCounts[tab.id];
              return (
                <div key={tab.id} className="flex items-center gap-3">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveCategory(tab.id);
                      setShowAllPhotos(false);
                      setLightboxIndex(null);
                    }}
                    className={`cursor-pointer border-b-2 pb-1 transition-colors ${
                      isActive
                        ? "border-[#221410] font-bold text-[#221410]"
                        : "border-transparent font-medium text-[#7b6250] hover:text-[#221410]"
                    }`}
                  >
                    {tab.id === "semua"
                      ? dict.pengrajin.tabAll
                      : tab.id === "nyanting"
                        ? dict.pengrajin.tabNyanting
                        : tab.id === "pewarnaan"
                          ? dict.pengrajin.tabDyeing
                          : dict.pengrajin.tabExhibition}{" "}
                    <span className="text-[11px] opacity-70">({count})</span>
                  </button>
                  {idx < FILTER_TABS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="hidden h-1 w-1 rounded-full bg-[#c8b8a2] sm:inline-block"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Curated Editorial Bento Magazine Gallery */}
        <div className="mt-7 space-y-3 sm:space-y-4">
          {visiblePhotos.length === 5 ? (
            /* Symmetrical 5-photo block (Pewarnaan): 1 tall feature + 2x2 sub-grid */
            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
              <GalleryBentoCard
                photo={visiblePhotos[0]}
                displayIndex={0}
                onClick={() => setLightboxIndex(0)}
                variant="lead"
                prefersReduced={prefersReduced}
                eager
                isEn={isEn}
                className="aspect-[16/10] lg:col-span-6 lg:aspect-auto lg:h-[430px]"
              />
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6 lg:h-[430px] lg:grid-rows-2">
                {visiblePhotos.slice(1, 5).map((photo, offset) => (
                  <GalleryBentoCard
                    key={photo.id}
                    photo={photo}
                    displayIndex={offset + 1}
                    onClick={() => setLightboxIndex(offset + 1)}
                    variant="stacked"
                    prefersReduced={prefersReduced}
                    isEn={isEn}
                    className="aspect-[4/3] lg:aspect-auto lg:h-full"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Row 1: 4-Photo Editorial Bento (equal 430px height on desktop) */}
              {visiblePhotos.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
                  <GalleryBentoCard
                    photo={visiblePhotos[0]}
                    displayIndex={0}
                    onClick={() => setLightboxIndex(0)}
                    variant="lead"
                    prefersReduced={prefersReduced}
                    eager
                    isEn={isEn}
                    className="col-span-2 aspect-[16/10] lg:col-span-6 lg:aspect-auto lg:h-[430px]"
                  />

                  {visiblePhotos[1] && (
                    <GalleryBentoCard
                      photo={visiblePhotos[1]}
                      displayIndex={1}
                      onClick={() => setLightboxIndex(1)}
                      variant="tall"
                      prefersReduced={prefersReduced}
                      eager
                      isEn={isEn}
                      className="col-span-2 aspect-[4/3] sm:col-span-1 sm:aspect-[4/5] lg:col-span-3 lg:aspect-auto lg:h-[430px]"
                    />
                  )}

                  {(visiblePhotos[2] || visiblePhotos[3]) && (
                    <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 sm:grid-cols-1 sm:grid-rows-2 sm:gap-4 lg:col-span-3 lg:h-[430px]">
                      {visiblePhotos[2] && (
                        <GalleryBentoCard
                          photo={visiblePhotos[2]}
                          displayIndex={2}
                          onClick={() => setLightboxIndex(2)}
                          variant="stacked"
                          prefersReduced={prefersReduced}
                          eager
                          isEn={isEn}
                          className="aspect-[4/3] sm:aspect-auto sm:h-full"
                        />
                      )}
                      {visiblePhotos[3] && (
                        <GalleryBentoCard
                          photo={visiblePhotos[3]}
                          displayIndex={3}
                          onClick={() => setLightboxIndex(3)}
                          variant="stacked"
                          prefersReduced={prefersReduced}
                          isEn={isEn}
                          className="aspect-[4/3] sm:aspect-auto sm:h-full"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Row 2+: Balanced Trio / Pair Grid (zero orphan cards on mobile) */}
              {visiblePhotos.length > 4 && (
                <div
                  className={`grid grid-cols-2 gap-3 sm:gap-4 ${
                    visiblePhotos.length - 4 === 2
                      ? "lg:grid-cols-2"
                      : "lg:grid-cols-3"
                  }`}
                >
                  {visiblePhotos.slice(4).map((photo, offset) => {
                    const realIndex = offset + 4;
                    const row2Count = visiblePhotos.length - 4;
                    const isBalancedPair = row2Count === 2;
                    const isMobileOrphanLast =
                      row2Count % 2 === 1 && offset === row2Count - 1;
                    return (
                      <GalleryBentoCard
                        key={photo.id}
                        photo={photo}
                        displayIndex={realIndex}
                        onClick={() => setLightboxIndex(realIndex)}
                        variant="standard"
                        prefersReduced={prefersReduced}
                        isEn={isEn}
                        className={
                          isBalancedPair
                            ? "aspect-[16/10]"
                            : isMobileOrphanLast
                            ? "col-span-2 aspect-[16/10] lg:col-span-1 lg:aspect-[4/3]"
                            : "aspect-[4/3]"
                        }
                      />
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Clean Expand / Collapse Footer */}
        {canExpand && (
          <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-[#dfd2c0] pt-5 sm:flex-row">
            <p className="text-xs text-[#7b6250]">
              {isEn ? (
                <>
                  Showing{" "}
                  <strong className="font-semibold text-[#221410]">
                    {visiblePhotos.length}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-[#221410]">
                    {filteredPhotos.length}
                  </strong>{" "}
                  {activeCategory === "semua"
                    ? "curated archive photos"
                    : "documentary photos"}
                  . Click any photo for the full story.
                </>
              ) : (
                <>
                  Menampilkan{" "}
                  <strong className="font-semibold text-[#221410]">
                    {visiblePhotos.length}
                  </strong>{" "}
                  dari{" "}
                  <strong className="font-semibold text-[#221410]">
                    {filteredPhotos.length}
                  </strong>{" "}
                  {activeCategory === "semua" ? "arsip pilihan" : "foto dokumentasi"}
                  . Klik foto mana saja untuk cerita lengkapnya.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowAllPhotos((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#2a1812]/25 bg-[#fffbf4] px-5 py-2 text-xs font-bold text-[#221410] transition-colors hover:border-[#7a0400] hover:bg-[#7a0400] hover:text-[#fffbf4]"
            >
              {showAllPhotos ? (
                <>
                  <span>
                    {isEn
                      ? `Collapse to ${initialLimit} Curated Photos`
                      : `Ringkas ke ${initialLimit} Foto Pilihan`}
                  </span>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>
                    {isEn
                      ? activeCategory === "semua"
                        ? `View All ${filteredPhotos.length} Archive Photos`
                        : `View All ${filteredPhotos.length} Exhibition Photos`
                      : activeCategory === "semua"
                        ? `Lihat Semua ${filteredPhotos.length} Arsip Foto`
                        : `Lihat Semua ${filteredPhotos.length} Foto Pameran`}{" "}
                    (+{remainingCount})
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* 6. Video Dokumentasi — 35mm Analog Filmstrip Click-to-Play (Image 1) */}
      <div className="border-t border-[#dfd2c0] bg-[#f8f1e6] py-14 sm:py-16">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-10 xl:px-12">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-serif text-2xl font-bold text-[#221410] sm:text-[2rem]">
              {dict.pengrajin.videoTitle}{" "}
              <span className="italic font-normal text-[#7b6250]">
                Living Archives
              </span>
            </h2>
            <p className="text-xs text-[#7b6250]">
              {dict.pengrajin.videoDesc}
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VIDEO_CLIPS.map((clip) => {
              const isPlaying = Boolean(playingVideos[clip.id]);
              const clipTitle = isEn ? clip.titleEn : clip.title;
              return (
                <article
                  key={clip.id}
                  className="overflow-hidden rounded-xl bg-[#1b110d] shadow-[0_14px_30px_-14px_rgba(27,17,13,0.45)]"
                >
                  <div className="flex items-stretch">
                    <FilmstripSprockets />

                    <div className="relative flex-1 overflow-hidden bg-[#120a07] aspect-[16/10]">
                      {isPlaying ? (
                        <video
                          controls
                          autoPlay
                          playsInline
                          poster={clip.poster}
                          className="h-full w-full bg-[#120a07] object-contain"
                          aria-label={clipTitle}
                        >
                          <source src={clip.src} type="video/mp4" />
                          {isEn
                            ? "Your browser does not support HTML5 video playback."
                            : "Browser Anda tidak mendukung pemutar video HTML5."}
                        </video>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingVideos((prev) => ({
                              ...prev,
                              [clip.id]: true,
                            }))
                          }
                          aria-label={
                            isEn ? `Play video: ${clipTitle}` : `Putar video: ${clipTitle}`
                          }
                          className="group relative block h-full w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a563]"
                        >
                          <Image
                            src={clip.poster}
                            alt={clipTitle}
                            fill
                            sizes="(max-width: 768px) 84vw, 30vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#120a07]/85 via-[#120a07]/20 to-transparent"
                          />
                          <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#fffbf4]/95 text-[#221410] shadow-lg transition-transform duration-200 group-hover:scale-110">
                            <Play
                              className="ml-0.5 h-5 w-5 fill-current"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                            <span className="truncate text-xs font-semibold text-[#fffbf4]">
                              {clipTitle}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] font-medium text-[#e7d4b7]">
                              {clip.duration}
                            </span>
                          </div>
                        </button>
                      )}
                    </div>

                    <FilmstripSprockets />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7. Warm Terracotta-Maroon Closing CTA Strip (Image 1) */}
      <div className="bg-[#6a291b] px-5 py-14 text-center text-[#fffbf4] sm:px-8 sm:py-16">
        <div className="mx-auto max-w-2xl">
          <h2 className="font-serif text-3xl font-bold leading-tight text-[#fffbf4] sm:text-[2.25rem]">
            {isEn
              ? "Want to See Motifs or Visit Bakulan Wetan?"
              : "Ingin Melihat Motif atau Berkunjung ke Bakulan Wetan?"}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#f5e6d8]/90">
            {isEn
              ? `Explore our 26 original motifs, experience the Undagi 3D Exhibition, or contact WhatsApp ${WHATSAPP_DISPLAY} to schedule a hands-on workshop visit.`
              : `Jelajahi 26 motif asli kami, rasakan atmosfer Pameran 3D Undagi, atau hubungi WhatsApp ${WHATSAPP_DISPLAY} untuk menjadwalkan kunjungan belajar langsung ke sanggar kami.`}
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/koleksi"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#fffbf4] px-6 py-3 text-sm font-bold text-[#221410] shadow-md transition-colors hover:bg-[#f2e7d7] sm:w-auto"
            >
              <span>{isEn ? "Explore 26 Motifs" : "Jelajahi 26 Motif"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={visitWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#fffbf4]/35 bg-white/10 px-6 py-3 text-sm font-semibold text-[#fffbf4] transition-colors hover:bg-white/20 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Schedule Workshop Visit" : "Jadwalkan Kunjungan Sanggar"}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Interactive Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && lightboxIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={
              isEn
                ? `Photo preview ${activePhoto.titleEn}`
                : `Pratinjau foto ${activePhoto.title}`
            }
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeLightbox}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#140a08]/92 p-3 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              key={activePhoto.id}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#d4a563]/35 bg-[#221410] text-[#fffbf4] shadow-2xl"
            >
              {/* Top Bar */}
              <div className="flex items-center justify-between border-b border-[#d4a563]/20 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="rounded-full bg-[#c88a3b]/25 px-2.5 py-0.5 font-extrabold text-[#f3cfa0]">
                    {String(lightboxIndex + 1).padStart(2, "0")} /{" "}
                    {String(filteredPhotos.length).padStart(2, "0")}
                  </span>
                  <span className="font-semibold text-[#e6d7c4]">
                    {isEn ? activePhoto.categoryLabelEn : activePhoto.categoryLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label={isEn ? "Close photo preview" : "Tutup pratinjau foto"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#fffbf4] transition-colors hover:border-[#d4a563] hover:bg-[#c88a3b]/20"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Image Stage */}
              <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#140a08] p-2 sm:p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePhoto.imageUrl}
                  alt={isEn ? activePhoto.titleEn : activePhoto.title}
                  className="max-h-[62vh] w-auto max-w-full rounded-lg object-contain sm:max-h-[68vh]"
                />

                {filteredPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={showPrevPhoto}
                      aria-label={isEn ? "Previous photo" : "Foto sebelumnya"}
                      className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#d4a563]/40 bg-[#221410]/85 text-[#fffbf4] shadow-lg transition-colors hover:bg-[#c88a3b] hover:text-[#1e120d]"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={showNextPhoto}
                      aria-label={isEn ? "Next photo" : "Foto berikutnya"}
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#d4a563]/40 bg-[#221410]/85 text-[#fffbf4] shadow-lg transition-colors hover:bg-[#c88a3b] hover:text-[#1e120d]"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              {/* Caption Footer */}
              <div className="border-t border-[#d4a563]/20 px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <h3 className="font-serif text-lg font-bold text-[#fffbf4] sm:text-xl">
                    {isEn ? activePhoto.titleEn : activePhoto.title}
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#d4a563]">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {isEn ? activePhoto.locationEn : activePhoto.location}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#efe5d7]/85 sm:text-sm">
                  {isEn ? activePhoto.captionEn : activePhoto.caption}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
