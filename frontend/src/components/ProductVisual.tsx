import type { ProductVisualType } from '../types/store';

interface ProductVisualProps {
  visualType: ProductVisualType;
  colorHex: string;
}

export function ProductVisual({ visualType, colorHex }: ProductVisualProps) {
  const accent = '#0F4C81';
  const stroke = '#141923';
  const highlight = 'rgb(255 255 255 / 0.28)';

  return (
    <svg
      viewBox="0 0 200 150"
      aria-hidden="true"
      focusable="false"
    >
      {/* Subtle technical baseline grid */}
      <line x1="16" y1="132" x2="184" y2="132" stroke="#D5DAE2" strokeWidth="1.5" />
      <line x1="20" y1="24" x2="20" y2="132" stroke="#E2E6EC" strokeWidth="1" strokeDasharray="3 3" />

      {visualType === 'running-tee' && (
        <g>
          <path
            d="M66 28 L86 24 Q100 38 114 24 L134 28 L160 52 L144 68 L130 58 L130 124 L70 124 L70 58 L56 68 L40 52 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M84 26 Q100 44 116 26" fill="none" stroke={highlight} strokeWidth="3" />
          <line x1="80" y1="62" x2="80" y2="118" stroke={highlight} strokeWidth="2" strokeDasharray="4 4" />
          <line x1="120" y1="62" x2="120" y2="118" stroke={highlight} strokeWidth="2" strokeDasharray="4 4" />
          <rect x="86" y="48" width="28" height="4" rx="2" fill="#FFFFFF" opacity="0.85" />
        </g>
      )}

      {visualType === 'running-tights' && (
        <g>
          <path
            d="M70 22 H130 L134 40 L124 126 H104 L100 72 L96 126 H76 L66 40 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="69" y="22" width="62" height="10" rx="2" fill={stroke} opacity="0.25" />
          <line x1="78" y1="54" x2="82" y2="114" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
          <line x1="122" y1="54" x2="118" y2="114" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
          <rect x="80" y="114" width="12" height="3" rx="1.5" fill="#FFFFFF" opacity="0.9" />
          <rect x="108" y="114" width="12" height="3" rx="1.5" fill="#FFFFFF" opacity="0.9" />
        </g>
      )}

      {visualType === 'running-shoe' && (
        <g>
          <path
            d="M34 94 C36 74, 52 58, 72 56 L84 72 C96 74, 114 68, 134 62 C152 68, 168 82, 170 96 L34 96 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M30 96 H172 C175 104, 170 112, 158 112 H36 C28 112, 26 104, 30 96 Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="2.5"
          />
          <path d="M52 104 H158" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="90" y1="68" x2="104" y2="75" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="100" y1="65" x2="114" y2="72" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="110" y1="62" x2="124" y2="69" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {visualType === 'gym-compression' && (
        <g>
          <path
            d="M72 28 L88 22 Q100 34 112 22 L128 28 L152 46 L140 62 L126 52 L122 124 H78 L74 52 L60 62 L48 46 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M75 56 L100 68 L125 56" fill="none" stroke={highlight} strokeWidth="2.5" />
          <path d="M82 96 L100 84 L118 96" fill="none" stroke={highlight} strokeWidth="2" />
          <circle cx="100" cy="48" r="5" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.85" />
        </g>
      )}

      {visualType === 'gym-shorts' && (
        <g>
          <path
            d="M60 34 H140 L148 112 L106 116 L100 78 L94 116 L52 112 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="60" y="34" width="80" height="12" fill={stroke} opacity="0.22" />
          <path d="M96 46 L94 60 M104 46 L106 60" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M54 96 L64 96 M136 96 L146 96" stroke={highlight} strokeWidth="2" />
          <line x1="68" y1="60" x2="64" y2="86" stroke={highlight} strokeWidth="2" />
          <line x1="132" y1="60" x2="136" y2="86" stroke={highlight} strokeWidth="2" />
        </g>
      )}

      {visualType === 'gym-hoodie' && (
        <g>
          <path
            d="M78 36 C78 18, 122 18, 122 36 L140 42 L162 84 L144 92 L130 66 L130 124 H70 L70 66 L56 92 L38 84 L60 42 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M84 36 Q100 50 116 36" fill="none" stroke={stroke} strokeWidth="2" opacity="0.55" />
          <path d="M80 94 H120 L124 114 H76 Z" fill={stroke} opacity="0.18" stroke={highlight} strokeWidth="1.5" />
          <line x1="94" y1="42" x2="94" y2="68" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="106" y1="42" x2="106" y2="68" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {visualType === 'outdoor-shell' && (
        <g>
          <path
            d="M78 30 C82 14, 118 14, 122 30 L142 38 L164 88 L146 94 L132 62 L132 124 H68 L68 62 L54 94 L36 88 L58 38 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="100" y1="30" x2="100" y2="124" stroke="#FFFFFF" strokeWidth="2.5" />
          <line x1="78" y1="80" x2="90" y2="74" stroke={highlight} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="122" y1="80" x2="110" y2="74" stroke={highlight} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="68" y="114" width="64" height="5" fill={stroke} opacity="0.2" />
        </g>
      )}

      {visualType === 'outdoor-pants' && (
        <g>
          <path
            d="M66 22 H134 L138 126 H108 L100 68 L92 126 H62 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="66" y="22" width="68" height="10" fill={stroke} opacity="0.25" />
          <rect x="68" y="64" width="16" height="18" rx="2" fill={stroke} opacity="0.18" stroke={highlight} strokeWidth="1.5" />
          <rect x="116" y="64" width="16" height="18" rx="2" fill={stroke} opacity="0.18" stroke={highlight} strokeWidth="1.5" />
          <path d="M68 92 H92 M108 92 H132" stroke={highlight} strokeWidth="2" />
        </g>
      )}

      {visualType === 'outdoor-vest' && (
        <g>
          <path
            d="M68 24 H84 L92 52 H108 L116 24 H132 L140 56 L132 120 H68 L60 56 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="74" y="60" width="16" height="28" rx="4" fill="#FFFFFF" opacity="0.82" stroke={stroke} strokeWidth="1.5" />
          <rect x="110" y="60" width="16" height="28" rx="4" fill="#FFFFFF" opacity="0.82" stroke={stroke} strokeWidth="1.5" />
          <line x1="90" y1="74" x2="110" y2="74" stroke="#FFFFFF" strokeWidth="3" />
          <line x1="88" y1="96" x2="112" y2="96" stroke="#FFFFFF" strokeWidth="3" />
        </g>
      )}

      {visualType === 'acc-duffel' && (
        <g>
          <path d="M72 52 C72 30, 128 30, 128 52" fill="none" stroke={stroke} strokeWidth="4" />
          <rect x="34" y="54" width="132" height="66" rx="14" fill={colorHex} stroke={stroke} strokeWidth="2.5" />
          <rect x="34" y="104" width="132" height="16" rx="6" fill={stroke} opacity="0.28" />
          <line x1="56" y1="54" x2="56" y2="120" stroke={highlight} strokeWidth="3" />
          <line x1="144" y1="54" x2="144" y2="120" stroke={highlight} strokeWidth="3" />
          <rect x="78" y="76" width="44" height="20" rx="3" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.8" />
        </g>
      )}

      {visualType === 'acc-belt' && (
        <g>
          <rect x="26" y="58" width="148" height="36" rx="6" fill={colorHex} stroke={stroke} strokeWidth="2.5" />
          <rect x="82" y="52" width="36" height="48" rx="4" fill="#D5DAE2" stroke={stroke} strokeWidth="2.5" />
          <rect x="92" y="60" width="16" height="32" rx="2" fill={colorHex} stroke={stroke} strokeWidth="2" />
          <circle cx="52" cy="76" r="3" fill="#FFFFFF" opacity="0.85" />
          <circle cx="66" cy="76" r="3" fill="#FFFFFF" opacity="0.85" />
          <circle cx="134" cy="76" r="3" fill="#FFFFFF" opacity="0.85" />
          <circle cx="148" cy="76" r="3" fill="#FFFFFF" opacity="0.85" />
        </g>
      )}

      {visualType === 'acc-bottle' && (
        <g>
          <path d="M88 26 C88 18, 112 18, 112 26" fill="none" stroke={stroke} strokeWidth="3" />
          <rect x="84" y="26" width="32" height="14" rx="3" fill={stroke} />
          <path
            d="M78 44 Q100 36 122 44 L122 118 Q122 126 112 126 H88 Q78 126 78 118 Z"
            fill={colorHex}
            stroke={stroke}
            strokeWidth="2.5"
          />
          <rect x="86" y="56" width="8" height="54" rx="4" fill={highlight} />
          <rect x="78" y="90" width="44" height="10" fill="#FFFFFF" opacity="0.82" />
        </g>
      )}
    </svg>
  );
}
