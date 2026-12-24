interface TeamFlagProps {
  code: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-4 w-6",
  md: "h-5 w-7.5",
  lg: "h-7 w-10",
};

/**
 * Crisp inline SVG country flags so team badges render identically
 * on Windows, macOS, Android, and iOS (unlike emoji flags on Windows).
 */
export function TeamFlag({ code, size = "md", className = "" }: TeamFlagProps) {
  const upper = code.toUpperCase();
  const dims = SIZE_CLASSES[size];

  if (upper === "IND") {
    return (
      <svg
        viewBox="0 0 36 24"
        className={`${dims} shrink-0 rounded-[3px] shadow-xs ring-1 ring-black/10 ${className}`}
        role="img"
        aria-label="India flag"
      >
        <rect width="36" height="8" fill="#FF9933" />
        <rect y="8" width="36" height="8" fill="#FFFFFF" />
        <rect y="16" width="36" height="8" fill="#138808" />
        <circle cx="18" cy="12" r="2.7" fill="none" stroke="#000080" strokeWidth="0.9" />
        <circle cx="18" cy="12" r="0.6" fill="#000080" />
      </svg>
    );
  }

  if (upper === "AUS") {
    return (
      <svg
        viewBox="0 0 36 24"
        className={`${dims} shrink-0 rounded-[3px] shadow-xs ring-1 ring-black/10 ${className}`}
        role="img"
        aria-label="Australia flag"
      >
        <rect width="36" height="24" fill="#012169" />
        {/* Simplified Union Jack canton */}
        <path d="M0 0 L18 12 M18 0 L0 12" stroke="#FFFFFF" strokeWidth="2.4" />
        <path d="M0 0 L18 12 M18 0 L0 12" stroke="#C8102E" strokeWidth="1" />
        <path d="M9 0 V12 M0 6 H18" stroke="#FFFFFF" strokeWidth="3.6" />
        <path d="M9 0 V12 M0 6 H18" stroke="#C8102E" strokeWidth="1.8" />
        {/* Commonwealth star + Southern Cross */}
        <circle cx="9" cy="18" r="2" fill="#FFFFFF" />
        <circle cx="27" cy="6" r="1.2" fill="#FFFFFF" />
        <circle cx="31" cy="10" r="1.1" fill="#FFFFFF" />
        <circle cx="27" cy="18" r="1.2" fill="#FFFFFF" />
        <circle cx="23.5" cy="11" r="1.1" fill="#FFFFFF" />
        <circle cx="29" cy="13.5" r="0.7" fill="#FFFFFF" />
      </svg>
    );
  }

  if (upper === "NZ") {
    return (
      <svg
        viewBox="0 0 36 24"
        className={`${dims} shrink-0 rounded-[3px] shadow-xs ring-1 ring-black/10 ${className}`}
        role="img"
        aria-label="New Zealand flag"
      >
        <rect width="36" height="24" fill="#012169" />
        <path d="M0 0 L18 12 M18 0 L0 12" stroke="#FFFFFF" strokeWidth="2.4" />
        <path d="M9 0 V12 M0 6 H18" stroke="#FFFFFF" strokeWidth="3.6" />
        <path d="M9 0 V12 M0 6 H18" stroke="#C8102E" strokeWidth="1.8" />
        <circle cx="27" cy="6" r="1.3" fill="#C8102E" stroke="#FFFFFF" strokeWidth="0.5" />
        <circle cx="31" cy="10" r="1.2" fill="#C8102E" stroke="#FFFFFF" strokeWidth="0.5" />
        <circle cx="27" cy="18" r="1.3" fill="#C8102E" stroke="#FFFFFF" strokeWidth="0.5" />
        <circle cx="23.5" cy="11" r="1.2" fill="#C8102E" stroke="#FFFFFF" strokeWidth="0.5" />
      </svg>
    );
  }

  // Fallback team badge for any other code
  return (
    <span
      className={`${dims} inline-flex shrink-0 items-center justify-center rounded-[3px] bg-[#044A39] text-[10px] font-extrabold text-white ${className}`}
      aria-label={`${upper} flag`}
    >
      {upper.slice(0, 3)}
    </span>
  );
}
