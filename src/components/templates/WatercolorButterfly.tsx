interface WatercolorButterflyProps {
  className?: string;
  accent?: string;
  isDark?: boolean;
  flapping?: boolean;
}

/**
 * 100% transparent vector watercolor butterfly with independent left/right
 * 3D flapping wings — zero rectangular background box on any light or dark surface.
 */
export function WatercolorButterfly({
  className = 'h-28 w-28',
  accent = '#A5875A',
  isDark = false,
  flapping = true,
}: WatercolorButterflyProps) {
  const strokeMain = isDark ? '#F3DFB4' : '#8A6F47';
  const veinStroke = isDark ? 'rgba(243,223,180,0.48)' : 'rgba(138,111,71,0.42)';
  const wingFillStart = isDark ? 'rgba(255,244,218,0.88)' : 'rgba(255,252,244,0.92)';
  const wingFillEnd = isDark ? 'rgba(232,199,134,0.58)' : 'rgba(232,208,162,0.55)';
  const bodyFill = isDark ? '#EED7A2' : '#9E8255';
  const gradId = isDark ? 'bf-wing-dark' : 'bf-wing-light';
  const tipGradId = isDark ? 'bf-tip-dark' : 'bf-tip-light';

  return (
    <svg
      viewBox="0 0 180 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} overflow-visible select-none`}
      aria-hidden="true"
      style={{
        filter: isDark
          ? 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))'
          : 'drop-shadow(0 5px 10px rgba(72,54,28,0.18))',
      }}
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor={wingFillStart} />
          <stop offset="68%" stopColor={wingFillEnd} />
          <stop offset="100%" stopColor={accent} stopOpacity={isDark ? '0.42' : '0.28'} />
        </radialGradient>
        <linearGradient id={tipGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accent} stopOpacity={isDark ? '0.52' : '0.32'} />
          <stop offset="100%" stopColor={wingFillStart} stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Left Wing Pair */}
      <g
        className={flapping ? 'animate-wing-flap-left' : ''}
        style={{ transformOrigin: '90px 72px' }}
      >
        {/* Upper left wing */}
        <path
          d="M88 68 C74 36 32 10 14 26 C4 36 16 68 38 78 C54 85 74 82 88 74 Z"
          fill={`url(#${gradId})`}
          stroke={strokeMain}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        {/* Watercolor wash tip */}
        <path
          d="M28 24 C18 22 12 28 16 39 C22 44 35 41 43 34 C38 29 33 26 28 24 Z"
          fill={`url(#${tipGradId})`}
        />
        {/* Delicate veins */}
        <path
          d="M85 69 C66 56 44 42 20 30 M84 71 C64 62 43 56 20 52 M84 72 C64 70 46 69 32 70 M60 44 C56 36 48 29 39 24 M52 57 C45 50 38 45 29 41"
          stroke={veinStroke}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <circle cx="33" cy="36" r="1.8" fill={accent} opacity="0.55" />
        <circle cx="42" cy="48" r="1.3" fill={accent} opacity="0.45" />
        <circle cx="29" cy="60" r="1.5" fill={accent} opacity="0.5" />

        {/* Lower left wing */}
        <path
          d="M87 76 C68 82 40 94 34 114 C29 131 44 139 58 134 C72 128 84 108 88 82 Z"
          fill={`url(#${gradId})`}
          stroke={strokeMain}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M85 81 C72 95 56 112 42 128 M85 82 C70 90 54 99 39 108 M76 92 C70 106 62 119 54 130"
          stroke={veinStroke}
          strokeWidth="0.85"
          strokeLinecap="round"
        />
        <circle cx="51" cy="116" r="1.6" fill={accent} opacity="0.45" />
        <circle cx="62" cy="108" r="1.2" fill={accent} opacity="0.4" />
      </g>

      {/* Right Wing Pair */}
      <g
        className={flapping ? 'animate-wing-flap-right' : ''}
        style={{ transformOrigin: '90px 72px' }}
      >
        {/* Upper right wing */}
        <path
          d="M92 68 C106 36 148 10 166 26 C176 36 164 68 142 78 C126 85 106 82 92 74 Z"
          fill={`url(#${gradId})`}
          stroke={strokeMain}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M152 24 C162 22 168 28 164 39 C158 44 145 41 137 34 C142 29 147 26 152 24 Z"
          fill={`url(#${tipGradId})`}
        />
        <path
          d="M95 69 C114 56 136 42 160 30 M96 71 C116 62 137 56 160 52 M96 72 C116 70 134 69 148 70 M120 44 C124 36 132 29 141 24 M128 57 C135 50 142 45 151 41"
          stroke={veinStroke}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <circle cx="147" cy="36" r="1.8" fill={accent} opacity="0.55" />
        <circle cx="138" cy="48" r="1.3" fill={accent} opacity="0.45" />
        <circle cx="151" cy="60" r="1.5" fill={accent} opacity="0.5" />

        {/* Lower right wing */}
        <path
          d="M93 76 C112 82 140 94 146 114 C151 131 136 139 122 134 C108 128 96 108 92 82 Z"
          fill={`url(#${gradId})`}
          stroke={strokeMain}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M95 81 C108 95 124 112 138 128 M95 82 C110 90 126 99 141 108 M104 92 C110 106 118 119 126 130"
          stroke={veinStroke}
          strokeWidth="0.85"
          strokeLinecap="round"
        />
        <circle cx="129" cy="116" r="1.6" fill={accent} opacity="0.45" />
        <circle cx="118" cy="108" r="1.2" fill={accent} opacity="0.4" />
      </g>

      {/* Center Body & Delicate Antennae */}
      <g>
        <path
          d="M88 57 C83 45 77 35 71 29"
          stroke={strokeMain}
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <circle cx="70.5" cy="28.5" r="1.6" fill={bodyFill} />
        <path
          d="M92 57 C97 45 103 35 109 29"
          stroke={strokeMain}
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <circle cx="109.5" cy="28.5" r="1.6" fill={bodyFill} />

        {/* Thorax & abdomen */}
        <ellipse cx="90" cy="60" rx="3.1" ry="3.2" fill={bodyFill} stroke={strokeMain} strokeWidth="0.8" />
        <ellipse cx="90" cy="70" rx="3.6" ry="8.5" fill={bodyFill} stroke={strokeMain} strokeWidth="0.8" />
        <path
          d="M87.5 78 C87 92 88.2 103 90 107 C91.8 103 93 92 92.5 78 Z"
          fill={bodyFill}
          stroke={strokeMain}
          strokeWidth="0.75"
        />
        <path
          d="M87.8 84 H92.2 M88 90 H92 M88.4 96 H91.6"
          stroke={strokeMain}
          strokeWidth="0.6"
          opacity="0.5"
        />
      </g>
    </svg>
  );
}
