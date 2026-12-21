/**
 * Bold neo-brutalist comic-style fighter portrait avatars encoded as clean SVG data URIs.
 * Zero external image host dependencies so portraits always render crisp and instantaneously.
 */
function svgUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const AVATARS = {
  phantom: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#181931"/>
      <rect width="120" height="140" fill="#FF3366" opacity="0.16"/>
      <path d="M18 140 L26 98 L44 86 L76 86 L94 98 L102 140 Z" fill="#2A2D3E" stroke="#000" stroke-width="4"/>
      <path d="M36 90 L60 112 L84 90 L92 140 L28 140 Z" fill="#1A1C29" stroke="#000" stroke-width="3"/>
      <path d="M46 105 L60 120 L74 105" fill="none" stroke="#FF3366" stroke-width="4"/>
      <path d="M24 88 Q20 26 60 14 Q100 26 96 88 L82 96 L38 96 Z" fill="#232533" stroke="#000" stroke-width="4"/>
      <path d="M30 82 Q28 36 60 26 Q92 36 90 82 Z" fill="#0B0C14" stroke="#000" stroke-width="3"/>
      <path d="M38 64 L54 58 L51 69 Z" fill="#FF3366" stroke="#000" stroke-width="1.5"/>
      <path d="M82 64 L66 58 L69 69 Z" fill="#FF3366" stroke="#000" stroke-width="1.5"/>
      <circle cx="46" cy="63" r="2.2" fill="#FFF"/>
      <circle cx="74" cy="63" r="2.2" fill="#FFF"/>
      <path d="M26 42 Q60 12 94 42" fill="none" stroke="#474B66" stroke-width="3"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
  titan: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#FFE600"/>
      <circle cx="60" cy="70" r="56" fill="#FFD000"/>
      <path d="M12 140 L20 100 L100 100 L108 140 Z" fill="#1E2036" stroke="#000" stroke-width="4"/>
      <path d="M40 96 L80 96 L86 140 L34 140 Z" fill="#3B82F6" stroke="#000" stroke-width="3"/>
      <rect x="48" y="80" width="24" height="24" fill="#C68642" stroke="#000" stroke-width="3"/>
      <rect x="32" y="32" width="56" height="58" rx="18" fill="#D49557" stroke="#000" stroke-width="4"/>
      <path d="M30 48 Q30 22 60 22 Q90 22 90 48 L82 40 L38 40 Z" fill="#1C1917" stroke="#000" stroke-width="3"/>
      <rect x="38" y="54" width="16" height="6" rx="2" fill="#000"/>
      <rect x="66" y="54" width="16" height="6" rx="2" fill="#000"/>
      <rect x="43" y="61" width="6" height="6" fill="#000"/>
      <rect x="71" y="61" width="6" height="6" fill="#000"/>
      <path d="M48 76 Q60 82 72 76" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="34" y="42" width="52" height="7" fill="#FF3366" stroke="#000" stroke-width="2.5"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
  reaper: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#00F0FF"/>
      <path d="M0 100 L120 40 L120 140 L0 140 Z" fill="#00D4E5"/>
      <path d="M16 140 L26 96 L94 96 L104 140 Z" fill="#14141F" stroke="#000" stroke-width="4"/>
      <path d="M26 94 Q22 24 60 16 Q98 24 94 94 Z" fill="#1F2433" stroke="#000" stroke-width="4"/>
      <ellipse cx="60" cy="60" rx="24" ry="28" fill="#090A10" stroke="#000" stroke-width="3"/>
      <path d="M38 66 Q60 58 82 66 L78 86 Q60 92 42 86 Z" fill="#FFFDF5" stroke="#000" stroke-width="3"/>
      <path d="M48 72 L48 82 M56 71 L56 83 M64 71 L64 83 M72 72 L72 82" stroke="#000" stroke-width="2.5"/>
      <circle cx="48" cy="52" r="5" fill="#00F0FF"/>
      <circle cx="72" cy="52" r="5" fill="#00F0FF"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
  vixen: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#FF3366"/>
      <polygon points="0,0 120,0 120,58 0,90" fill="#FF5580"/>
      <path d="M20 140 L28 98 L92 98 L100 140 Z" fill="#12132A" stroke="#000" stroke-width="4"/>
      <path d="M44 98 L60 116 L76 98" fill="#FFE600" stroke="#000" stroke-width="3"/>
      <path d="M26 78 Q22 24 60 20 Q98 24 94 78 L100 100 L20 100 Z" fill="#2A1228" stroke="#000" stroke-width="4"/>
      <path d="M36 42 Q60 28 84 42 L84 74 Q60 96 36 74 Z" fill="#F1C27D" stroke="#000" stroke-width="3.5"/>
      <path d="M34 40 Q60 24 86 40 L86 48 L34 48 Z" fill="#FFE600" stroke="#000" stroke-width="3"/>
      <path d="M41 58 L54 55 L52 62 Z" fill="#000"/>
      <path d="M79 58 L66 55 L68 62 Z" fill="#000"/>
      <path d="M51 74 Q60 79 69 72" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
  hawk: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#12132A"/>
      <rect x="0" y="0" width="120" height="140" fill="#00F0FF" opacity="0.22"/>
      <path d="M18 140 L26 98 L94 98 L102 140 Z" fill="#334155" stroke="#000" stroke-width="4"/>
      <rect x="50" y="82" width="20" height="20" fill="#E0AC69" stroke="#000" stroke-width="3"/>
      <path d="M34 38 L86 38 L82 78 Q60 94 38 78 Z" fill="#E0AC69" stroke="#000" stroke-width="4"/>
      <path d="M30 42 L44 16 L54 28 L66 14 L76 28 L90 42 Z" fill="#27272A" stroke="#000" stroke-width="3.5"/>
      <path d="M36 52 L84 52 L80 65 L64 62 L60 66 L56 62 L40 65 Z" fill="#111827" stroke="#000" stroke-width="2.5"/>
      <rect x="43" y="56" width="13" height="5" fill="#FFE600"/>
      <rect x="64" y="56" width="13" height="5" fill="#FFE600"/>
      <path d="M49 77 L71 75" stroke="#000" stroke-width="3" stroke-linecap="round"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
  viper: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#4ADE80"/>
      <polygon points="0,140 60,10 120,140" fill="#22C55E"/>
      <path d="M18 140 L28 96 L92 96 L102 140 Z" fill="#18181B" stroke="#000" stroke-width="4"/>
      <path d="M28 88 Q28 24 60 22 Q92 24 92 88 Z" fill="#111827" stroke="#000" stroke-width="4"/>
      <path d="M36 44 Q60 32 84 44 L82 74 Q60 92 38 74 Z" fill="#8D5524" stroke="#000" stroke-width="3.5"/>
      <path d="M36 62 L84 62 L80 84 Q60 92 40 84 Z" fill="#0F172A" stroke="#000" stroke-width="3"/>
      <path d="M44 52 L55 56 M76 52 L65 56" stroke="#FFE600" stroke-width="4" stroke-linecap="round"/>
      <circle cx="49" cy="57" r="2.5" fill="#000"/>
      <circle cx="71" cy="57" r="2.5" fill="#000"/>
      <path d="M32 38 Q60 26 88 38" fill="none" stroke="#4ADE80" stroke-width="5"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
  blaze: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#FB923C"/>
      <circle cx="60" cy="48" r="46" fill="#FFE600" opacity="0.55"/>
      <path d="M18 140 L26 98 L94 98 L102 140 Z" fill="#7C2D12" stroke="#000" stroke-width="4"/>
      <path d="M34 38 L86 38 L84 78 Q60 94 36 78 Z" fill="#FFDBAC" stroke="#000" stroke-width="4"/>
      <path d="M30 46 Q28 18 60 16 Q92 18 90 46 L78 34 L60 44 L42 34 Z" fill="#EF4444" stroke="#000" stroke-width="3.5"/>
      <rect x="40" y="54" width="14" height="8" rx="2" fill="#000"/>
      <rect x="66" y="54" width="14" height="8" rx="2" fill="#000"/>
      <rect x="44" y="56" width="4" height="4" fill="#FFF"/>
      <rect x="70" y="56" width="4" height="4" fill="#FFF"/>
      <path d="M47 74 L73 74" stroke="#000" stroke-width="3.5"/>
      <path d="M30 44 L90 44" stroke="#000" stroke-width="4"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
  apex: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140">
      <rect width="120" height="140" fill="#FFE600"/>
      <path d="M0 0 L120 120 L120 140 L0 140 Z" fill="#FF3366" opacity="0.28"/>
      <path d="M18 140 L26 96 L94 96 L102 140 Z" fill="#12132A" stroke="#000" stroke-width="4"/>
      <path d="M46 96 L60 118 L74 96" fill="#00F0FF" stroke="#000" stroke-width="3"/>
      <path d="M34 38 L86 38 L82 78 Q60 94 38 78 Z" fill="#C68642" stroke="#000" stroke-width="4"/>
      <path d="M30 42 Q32 16 60 16 Q88 16 90 42 Z" fill="#12132A" stroke="#000" stroke-width="3.5"/>
      <rect x="32" y="38" width="56" height="8" fill="#00F0FF" stroke="#000" stroke-width="2.5"/>
      <path d="M42 56 L54 54 L54 61 L42 61 Z" fill="#000"/>
      <path d="M66 54 L78 56 L78 61 L66 61 Z" fill="#000"/>
      <path d="M48 74 Q60 80 72 74" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="3" y="3" width="114" height="134" fill="none" stroke="#000" stroke-width="5"/>
    </svg>
  `),
};

const AVATAR_LIST = Object.values(AVATARS);

/**
 * Returns the fighter's real avatarUrl when present, or a deterministic
 * comic-style fallback portrait derived from callSign / userId.
 */
export function resolveAvatarUrl(avatarUrl: string | undefined, seed: string): string {
  if (avatarUrl && avatarUrl.trim().length > 0) return avatarUrl;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_LIST[hash % AVATAR_LIST.length] ?? AVATARS.phantom;
}
