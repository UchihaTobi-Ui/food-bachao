import { useId } from "react";

export default function FoodBachaoLogo({ size = 38, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `fb-bg-${uid}`;
  const arcId = `fb-arc-${uid}`;
  const leafId = `fb-leaf-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Food Bachao Logo"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14532d" />
          <stop offset="100%" stopColor="#052e16" />
        </linearGradient>
        <linearGradient id={arcId} x1="10" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
        <linearGradient id={leafId} x1="25" y1="18" x2="40" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>
      </defs>

      {/* Deep Forest Squircle */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="#4ade80"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />

      {/* Closed-loop Redistribution Arcs */}
      <path
        d="M15 26C17.5 16.8 26.8 11.5 36.2 13.5C41.8 14.7 46.2 18.2 48.6 22.8"
        stroke={`url(#${arcId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M49.5 18.2L49.4 24.1L43.6 23.2"
        stroke="#fbbf24"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Warm Rescue Bowl */}
      <path
        d="M17 36.5H47C46.2 44.8 39.8 50.5 32 50.5C24.2 50.5 17.8 44.8 17 36.5Z"
        fill="#ffffff"
        fillOpacity="0.95"
      />
      <path
        d="M21.5 40.5C23.2 44.2 27.1 46.5 32 46.5"
        stroke="#16a34a"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />

      {/* Sprouting Fresh Leaf emerging from the Bowl */}
      <path
        d="M32 36.5C32 28.5 36.5 22 43.5 21C43.2 28.8 38.6 34.8 32 36.5Z"
        fill={`url(#${leafId})`}
      />
      <path
        d="M32 36.5C26.5 34.8 22.8 30.2 22.5 24.5C28 24.8 31.6 29.4 32 36.5Z"
        fill="#4ade80"
        fillOpacity="0.88"
      />

      {/* AI Forecast Sparkle */}
      <path
        d="M25.5 15.5L26.5 18.2L29.2 19.2L26.5 20.2L25.5 22.9L24.5 20.2L21.8 19.2L24.5 18.2L25.5 15.5Z"
        fill="#fde68a"
      />
    </svg>
  );
}
