export default function BrandLogo() {
  return (
    <div className="brand">
      <div className="brand-emblem" aria-hidden="true">
        <svg
          className="brand-svg"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id="logo-bg"
              x1="4"
              y1="4"
              x2="60"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="50%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#0d9488" />
            </linearGradient>
            <linearGradient
              id="logo-stroke"
              x1="16"
              y1="46"
              x2="48"
              y2="16"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#e0e7ff" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
            <linearGradient
              id="logo-head"
              x1="36"
              y1="27"
              x2="49"
              y2="15"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="100%" stopColor="#cffafe" />
            </linearGradient>
            <radialGradient
              id="logo-glow"
              cx="0"
              cy="0"
              r="1"
              gradientUnits="userSpaceOnUse"
              gradientTransform="translate(47 17) rotate(135) scale(34)"
            >
              <stop stopColor="#99f6e4" stopOpacity="0.45" />
              <stop offset="1" stopColor="#4f46e5" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#logo-bg)" />
          <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#logo-glow)" />
          <rect
            x="3"
            y="3"
            width="58"
            height="58"
            rx="17"
            stroke="white"
            strokeOpacity="0.24"
            strokeWidth="1.5"
          />

          {/* Orbit / milestone arc */}
          <path
            d="M15 45C20 35 28 24 46 18"
            stroke="white"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeDasharray="3 4"
            strokeLinecap="round"
          />

          {/* Ascending career trajectory */}
          <path
            className="brand-path"
            d="M18 45L29 29L36 33L47 17"
            stroke="url(#logo-stroke)"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Arrow head */}
          <path
            className="brand-arrow"
            d="M37.5 17H47V26.5"
            stroke="url(#logo-head)"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Origin & destination milestone nodes */}
          <circle cx="18" cy="45" r="3.4" fill="#99f6e4" />
          <circle className="brand-pulse-dot" cx="47" cy="17" r="3.6" fill="#ffffff" />
        </svg>
        <span className="brand-sheen" />
      </div>

      <div className="brand-copy">
        <div className="brand-eyebrow">
          <span className="brand-dot" />
          Career Launchpad
        </div>
        <h1 className="app-title">
          Placement <span className="app-title-accent">Tracker</span>
        </h1>
      </div>
    </div>
  );
}
