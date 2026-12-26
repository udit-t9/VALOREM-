interface ValoremLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export default function ValoremLogo({
  size = 32,
  showWordmark = false,
  className = '',
}: ValoremLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="valoremEmerald" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="valoremWhite" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
        </defs>
        {/* Left outer emerald facet */}
        <polygon points="6,10 18,10 32,46 28,58" fill="url(#valoremEmerald)" />
        {/* Left inner white facet */}
        <polygon points="18,10 26,10 34,32 28,38" fill="url(#valoremWhite)" />
        {/* Center interlocking emerald bridge */}
        <polygon points="24,38 38,24 41,30 28,44" fill="#10b981" />
        {/* Right inner white facet */}
        <polygon points="46,10 38,10 27,35 32,40" fill="url(#valoremWhite)" />
        {/* Right outer emerald facet */}
        <polygon points="58,10 46,10 31,49 35,58" fill="url(#valoremEmerald)" />
      </svg>

      {showWordmark && (
        <span className="font-sans font-bold tracking-[0.2em] text-white text-lg">
          VALOREM
        </span>
      )}
    </div>
  );
}