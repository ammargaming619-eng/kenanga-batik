"use client";

import { useId } from "react";

export type MascotMood = "idle" | "listening" | "thinking" | "speaking";
export type MascotVariant = "full" | "avatar";

interface SiCantingMascotProps {
  mood?: MascotMood;
  variant?: MascotVariant;
  size?: number;
  className?: string;
}

export default function SiCantingMascot({
  mood = "idle",
  variant = "full",
  size = 64,
  className = "",
}: SiCantingMascotProps) {
  const uid = useId().replace(/:/g, "");
  const bodyGradId = `sc-body-${uid}`;
  const spoutGradId = `sc-spout-${uid}`;
  const handleGradId = `sc-handle-${uid}`;
  const baseGradId = `sc-base-${uid}`;
  const waxGradId = `sc-wax-${uid}`;
  const rimGradId = `sc-rim-${uid}`;
  const goldGradId = `sc-gold-${uid}`;
  const clipPotId = `sc-clip-${uid}`;

  const isListening = mood === "listening";
  const isThinking = mood === "thinking";
  const isSpeaking = mood === "speaking";
  const isVoicePose = isListening || isSpeaking;
  const isFull = variant === "full";

  return (
    <svg
      width={size}
      height={isFull ? Math.round((size * 110) / 120) : Math.round((size * 66) / 111)}
      viewBox={isFull ? "0 0 120 110" : "7 24 111 66"}
      fill="none"
      shapeRendering="geometricPrecision"
      role="img"
      aria-label={`Maskot Si Canting (${mood})`}
      className={`${mood === "idle" ? "canting-float" : ""} shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bodyGradId} x1="34" y1="38" x2="84" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5cb85" />
          <stop offset="48%" stopColor="#d89643" />
          <stop offset="100%" stopColor="#9e5f23" />
        </linearGradient>

        <linearGradient id={spoutGradId} x1="12" y1="34" x2="40" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e5b36d" />
          <stop offset="52%" stopColor="#c07d30" />
          <stop offset="100%" stopColor="#824c1b" />
        </linearGradient>

        <linearGradient id={handleGradId} x1="78" y1="54" x2="112" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b97d37" />
          <stop offset="45%" stopColor="#dfb06a" />
          <stop offset="100%" stopColor="#9e6728" />
        </linearGradient>

        <linearGradient id={baseGradId} x1="32" y1="68" x2="82" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#872e20" />
          <stop offset="60%" stopColor="#631d15" />
          <stop offset="100%" stopColor="#3e130e" />
        </linearGradient>

        <radialGradient id={waxGradId} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#63251c" />
          <stop offset="100%" stopColor="#2b1814" />
        </radialGradient>

        <linearGradient id={rimGradId} x1="34" y1="34" x2="80" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f3d296" />
          <stop offset="50%" stopColor="#c88a3b" />
          <stop offset="100%" stopColor="#8f5822" />
        </linearGradient>

        <linearGradient id={goldGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbe3a9" />
          <stop offset="55%" stopColor="#c88a3b" />
          <stop offset="100%" stopColor="#7c4b1a" />
        </linearGradient>

        <clipPath id={clipPotId}>
          <path d="M36 42 C28 50, 27 65, 34 75 C40 82.5, 48 85, 57 85 C66 85, 74 82.5, 80 75 C87 65, 86 50, 78 42 Z" />
        </clipPath>
      </defs>

      {/* Soft ground contact shadow for full pose */}
      {isFull && <ellipse cx="57" cy="99.5" rx="23" ry="4" fill="#2b1814" opacity="0.16" />}

      {/* Concentric radiating copper-gold soundwaves when listening or speaking */}
      {isVoicePose && isFull && (
        <g strokeLinecap="round" fill="none">
          <path
            d="M12 46 C7 54, 7 66, 12 74"
            stroke="#c88a3b"
            strokeWidth="2.8"
            className="canting-wave"
          />
          <path
            d="M6.5 40 C0.5 52, 0.5 68, 6.5 80"
            stroke="#e8b872"
            strokeWidth="2.2"
            className="canting-wave-delay"
          />
          <path
            d="M102 46 C107 54, 107 66, 102 74"
            stroke="#c88a3b"
            strokeWidth="2.8"
            className="canting-wave"
          />
          <path
            d="M107.5 40 C113.5 52, 113.5 68, 107.5 80"
            stroke="#e8b872"
            strokeWidth="2.2"
            className="canting-wave-delay"
          />
        </g>
      )}

      {/* Golden wax sparkles rising from spout when thinking */}
      {isThinking && (
        <g>
          <circle cx="15" cy="30" r="2.8" fill="#fbe3a9" className="canting-sparkle-1" />
          <circle cx="22" cy="24" r="2.2" fill="#c88a3b" className="canting-sparkle-2" />
          <circle cx="12" cy="21" r="1.9" fill="#fbf7f0" className="canting-sparkle-3" />
        </g>
      )}

      {/* Wooden Handle angling upper-right (authentic Javanese canting handle) */}
      <g>
        {/* Collar joining handle to pot */}
        <path
          d="M78 49 L85 44 L89.5 50.5 L82.5 55.5 Z"
          fill="#8c5420"
          stroke="#2b1814"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Turned wood shaft */}
        <path
          d="M84.5 44.5 L105.5 29 C108.5 26.8, 113.2 28, 114.6 31.2 C116 34.4, 114.2 38.5, 111 40.2 L89 51 Z"
          fill={`url(#${handleGradId})`}
          stroke="#2b1814"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Subtle wood grain & highlight */}
        <path
          d="M88.5 44.2 L106.5 31.5"
          stroke="#f8e1ad"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.65"
        />
        <line x1="92.5" y1="39.5" x2="96.5" y2="45.2" stroke="#6d3c16" strokeWidth="1.4" opacity="0.55" />
      </g>

      {/* Little copper legs & feet (full pose only) */}
      {isFull && (
        <g stroke="#2b1814" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          {/* Left leg */}
          <path
            d="M46 82 L46 92 C46 94.5, 41 95.5, 39.5 94.5 C38 93.2, 40 90.8, 42.5 90.8 L42.5 82 Z"
            fill="#c88a3b"
          />
          {/* Right leg */}
          <path
            d="M68 82 L68 92 C68 94.5, 73 95.5, 74.5 94.5 C76 93.2, 74 90.8, 71.5 90.8 L71.5 82 Z"
            fill="#c88a3b"
          />
        </g>
      )}

      {/* Left arm (relaxed in idle/voice; tucked behind scroll in thinking) */}
      {!isThinking && (
        <g>
          <path
            d="M32 64 C24 66, 20.5 72, 22.5 77.5 C23.8 79.5, 27 79, 27.5 76.5 C28 73.5, 29.8 70.5, 34 69 Z"
            fill="#c88a3b"
            stroke="#2b1814"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Curved Copper Spout (cucuk canting) on left */}
      <g>
        <path
          d="M32.5 64 C24 60.5, 19.5 52, 16.5 39.5 C15.8 36.8, 12.6 35.8, 11.5 37.8 C12.2 35.2, 17 34.2, 20.5 37.4 C24.5 41.2, 26.8 50.5, 35.5 55 Z"
          fill={`url(#${spoutGradId})`}
          stroke="#2b1814"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Spout highlight */}
        <path
          d="M19.5 39.2 C22.8 44, 24.5 51.5, 30.8 56.2"
          stroke="#f8dfa8"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.65"
        />
        {/* Elliptical spout opening */}
        <ellipse
          cx="15.8"
          cy="37.2"
          rx="4.2"
          ry="2.2"
          transform="rotate(-24 15.8 37.2)"
          fill="#2b1814"
          stroke="#f3d296"
          strokeWidth="1.1"
        />
      </g>

      {/* Golden molten wax drop shimmering beneath spout tip in idle pose */}
      {mood === "idle" && (
        <g className="canting-drip">
          <path
            d="M13 41 C13 41, 9.2 46.8, 9.2 49.4 C9.2 51.6, 10.9 53.2, 13 53.2 C15.1 53.2, 16.8 51.6, 16.8 49.4 C16.8 46.8, 13 41, 13 41 Z"
            fill="#f2c45a"
            stroke="#7d4a14"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <ellipse cx="11.8" cy="48.8" rx="1.1" ry="2" transform="rotate(-12 11.8 48.8)" fill="#fff8de" opacity="0.88" />
        </g>
      )}

      {/* Plump Copper Canting Pot Body */}
      <path
        d="M36 42 C28 50, 27 65, 34 75 C40 82.5, 48 85, 57 85 C66 85, 74 82.5, 80 75 C87 65, 86 50, 78 42 Z"
        fill={`url(#${bodyGradId})`}
        stroke="#2b1814"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Clipped interior patterns: Maroon Glazed Base + Batik Collar Band + Copper Highlight */}
      <g clipPath={`url(#${clipPotId})`}>
        {/* Warm specular highlight on upper-left cheek of pot */}
        <ellipse cx="44" cy="57" rx="11" ry="15" fill="#fde5b4" opacity="0.24" />
        {/* Engraved Javanese batik wave/dot collar band */}
        <path
          d="M27 50.5 Q34.5 46, 42 50.5 T57 50.5 T72 50.5 T87 50.5"
          stroke="#f5dca8"
          strokeWidth="1.6"
          fill="none"
          opacity="0.82"
        />
        <path
          d="M27 47.5 Q34.5 52, 42 47.5 T57 47.5 T72 47.5 T87 47.5"
          stroke="#f5dca8"
          strokeWidth="1.1"
          fill="none"
          opacity="0.58"
        />
        <g fill="#fae5ba" opacity="0.72">
          {[36, 44, 52, 60, 68, 76].map((cx) => (
            <circle key={cx} cx={cx} cy="53.6" r="1.05" />
          ))}
        </g>
        {/* Marun Tua glazed lower base */}
        <path
          d="M24 70.5 Q57 79.5, 90 70.5 L90 90 L24 90 Z"
          fill={`url(#${baseGradId})`}
        />
        <path
          d="M26 70.5 Q57 79.2, 88 70.5"
          stroke="#2b1814"
          strokeWidth="1.8"
          fill="none"
        />
        <path
          d="M35 76.5 Q57 88, 79 76.5"
          stroke="#f3cf8c"
          strokeWidth="1.25"
          strokeLinecap="round"
          fill="none"
          opacity="0.55"
        />
      </g>

      {/* Top Molten-Wax Rim Opening */}
      <ellipse
        cx="57"
        cy="40.5"
        rx="21.5"
        ry="7.4"
        fill={`url(#${rimGradId})`}
        stroke="#2b1814"
        strokeWidth="2.3"
      />
      <ellipse cx="57" cy="41.2" rx="16.8" ry="4.4" fill={`url(#${waxGradId})`} />
      <path
        d="M44 41.2 Q57 38, 70 41.2"
        stroke="#8d4635"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Right waving arm (in idle & speaking) */}
      {!isThinking && (
        <g className={mood === "idle" ? "canting-wave-arm" : undefined}>
          <path
            d="M81 61 C88 57.5, 92.5 52, 95 45.5 C96.2 42.8, 100.2 44.2, 99.4 47.2 C97.2 55.2, 92 62.5, 82.5 67 Z"
            fill="#c88a3b"
            stroke="#2b1814"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {mood === "idle" && (
            <g stroke="#e8b872" strokeWidth="1.8" strokeLinecap="round" opacity="0.85">
              <path d="M102.5 46 C104.5 49, 104 53, 101.8 55.5" />
              <path d="M106 48.5 C107.6 51, 107.2 54.5, 105.5 56.8" />
            </g>
          )}
        </g>
      )}

      {/* Sleek Espresso & Copper-Gold Voice Headset + Boom Mic (listening & speaking) */}
      {isVoicePose && (
        <g>
          {/* Headband arch over rim */}
          <path
            d="M33.5 54 C33.5 29, 80.5 29, 80.5 54"
            stroke="#2b1814"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <path
            d="M33.5 54 C33.5 29, 80.5 29, 80.5 54"
            stroke={`url(#${goldGradId})`}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          {/* Left earcup */}
          <rect
            x="26.5"
            y="51"
            width="10"
            height="17.5"
            rx="5"
            fill="#4a1812"
            stroke="#2b1814"
            strokeWidth="2"
          />
          <rect
            x="29.5"
            y="55.5"
            width="3.2"
            height="8.5"
            rx="1.6"
            fill="#e8b872"
          />
          {/* Right earcup */}
          <rect
            x="77.5"
            y="51"
            width="10"
            height="17.5"
            rx="5"
            fill="#4a1812"
            stroke="#2b1814"
            strokeWidth="2"
          />
          <rect
            x="81.3"
            y="55.5"
            width="3.2"
            height="8.5"
            rx="1.6"
            fill="#e8b872"
          />
          {/* Curved boom mic */}
          <path
            d="M80 65.5 C76 70.5, 69 72, 62.5 70.8"
            stroke="#2b1814"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse cx="62" cy="70.8" rx="3" ry="2.1" fill="#c88a3b" stroke="#2b1814" strokeWidth="1.2" />

          {/* Tiny vertical audio equalizer bars above headset when listening */}
          {isListening && isFull && (
            <g fill="#c88a3b">
              {[0, 0.14, 0.28, 0.18].map((delay, i) => (
                <rect
                  key={i}
                  x={78 + i * 4.5}
                  y={21 - (i % 2 === 0 ? 2 : 0)}
                  width="2.6"
                  height={i % 2 === 0 ? 10 : 7}
                  rx="1.3"
                  style={{ animationDelay: `${delay}s` }}
                  className="canting-eq-bar"
                />
              ))}
            </g>
          )}
        </g>
      )}

      {/* Rosy Warm Cheeks */}
      <ellipse cx="43.5" cy="64.5" rx="3.9" ry="2.2" fill="#d95f4c" opacity="0.45" />
      <ellipse cx="70.5" cy="64.5" rx="3.9" ry="2.2" fill="#d95f4c" opacity="0.45" />

      {/* Expressive Face */}
      {isListening ? (
        /* Peacefully closed happy listening eyes (‿  ‿) */
        <g stroke="#2b1814" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M44.5 60.5 Q48.2 56.5 52 60.5" />
          <path d="M62 60.5 Q65.8 56.5 69.5 60.5" />
        </g>
      ) : (
        <g className={mood === "idle" ? "canting-blink" : undefined}>
          <ellipse cx="48" cy="59.5" rx="3.7" ry="4.2" fill="#2b1814" />
          <circle cx="49.3" cy="58" r="1.4" fill="#fbf7f0" />
          <ellipse cx="66" cy="59.5" rx="3.7" ry="4.2" fill="#2b1814" />
          <circle cx="67.3" cy="58" r="1.4" fill="#fbf7f0" />
        </g>
      )}

      {/* Reactive Mouth */}
      {isSpeaking ? (
        <g className="canting-talk">
          <ellipse cx="57" cy="65.2" rx="4.9" ry="3.8" fill="#4a1812" stroke="#2b1814" strokeWidth="1.2" />
          <path d="M53.5 66.8 Q57 68.8 60.5 66.8" fill="#d97266" />
        </g>
      ) : isListening ? (
        <path
          d="M52.5 65 Q57 69 61.5 65"
          stroke="#2b1814"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      ) : (
        <g>
          <path
            d="M52 63.8 C52.2 69.2, 61.8 69.2, 62 63.8 Z"
            fill="#4a1812"
            stroke="#2b1814"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M53.8 66.4 Q57 68.8 60.2 66.4" fill="#e07c70" />
        </g>
      )}

      {/* Rolled Cream Catalog Scroll (thinking / guiding chat mode) */}
      {isThinking && (
        <g>
          {/* Left & right hands gripping scroll */}
          <circle cx="40.5" cy="75.5" r="3.6" fill="#c88a3b" stroke="#2b1814" strokeWidth="1.8" />
          <circle cx="73.5" cy="75.5" r="3.6" fill="#c88a3b" stroke="#2b1814" strokeWidth="1.8" />
          {/* Parchment sheet */}
          <rect
            x="42"
            y="69.5"
            width="30"
            height="17"
            rx="2.4"
            fill="#fbf7f0"
            stroke="#2b1814"
            strokeWidth="1.8"
          />
          {/* Top & bottom rolled scroll cylinders */}
          <rect
            x="40"
            y="67.8"
            width="34"
            height="4"
            rx="2"
            fill="#efe3cc"
            stroke="#2b1814"
            strokeWidth="1.5"
          />
          <rect
            x="40"
            y="84.2"
            width="34"
            height="4"
            rx="2"
            fill="#efe3cc"
            stroke="#2b1814"
            strokeWidth="1.5"
          />
          {/* Delicate scroll catalog lines */}
          <line x1="47" y1="75" x2="67" y2="75" stroke="#c88a3b" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="47" y1="79" x2="63" y2="79" stroke="#8f5822" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          <line x1="47" y1="82" x2="59" y2="82" stroke="#8f5822" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
        </g>
      )}
    </svg>
  );
}
