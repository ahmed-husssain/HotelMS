import React from 'react'

/**
 * Minimal architectural coastal creatures for /estate.
 * One-colour 1.5px line art, <2 KB each, strictly decorative (aria-hidden, pointer-events-none).
 */

export function CoastalGull({ ref, className = '' }) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 120 56"
      width="120"
      height="56"
      fill="none"
      aria-hidden="true"
      className={`estate-creature pointer-events-none select-none ${className}`}
    >
      <path
        d="M8 34C24 14 44 16 60 30C76 16 96 14 112 34"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="coastal-gull-wings"
      />
      <path
        d="M52 31C56 35 64 35 69 31L75 29"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CoastalTurtle({ ref, className = '' }) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 112 84"
      width="112"
      height="84"
      fill="none"
      aria-hidden="true"
      className={`estate-creature pointer-events-none select-none ${className}`}
    >
      <ellipse cx="52" cy="42" rx="22" ry="16" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M40 42H64M52 28V56M43 32L61 52M61 32L43 52"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M74 42C82 38 88 39 90 42C88 45 82 46 74 42Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <g className="coastal-turtle-flippers">
        <path
          d="M62 27C68 15 80 12 84 16C80 22 72 25 66 28"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M62 57C68 69 80 72 84 68C80 62 72 59 66 56"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M34 31C26 24 20 26 20 30C23 33 28 34 32 35M34 53C26 60 20 58 20 54C23 51 28 50 32 49"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CoastalDolphin({ ref, className = '' }) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 136 68"
      width="136"
      height="68"
      fill="none"
      aria-hidden="true"
      className={`estate-creature pointer-events-none select-none ${className}`}
    >
      <path
        d="M16 46C34 18 74 14 108 38C115 43 121 44 126 42C119 49 109 50 98 46C74 36 44 38 22 50"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M62 21C64 13 71 10 76 11C73 16 72 20 73 24"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 46C10 41 6 42 6 46C10 48 13 48 16 46ZM22 50C16 56 12 56 11 52"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CoastalCrab({ ref, className = '' }) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 88 64"
      width="88"
      height="64"
      fill="none"
      aria-hidden="true"
      className={`estate-creature pointer-events-none select-none ${className}`}
    >
      <ellipse cx="44" cy="38" rx="16" ry="11" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M32 30C24 22 22 14 28 11C31 15 31 19 29 22M56 30C64 22 66 14 60 11C57 15 57 19 59 22"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 36L14 32M28 40L12 42M30 44L16 52M60 36L74 32M60 40L76 42M58 44L72 52"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="38" cy="27" r="1.2" fill="currentColor" />
      <circle cx="50" cy="27" r="1.2" fill="currentColor" />
    </svg>
  )
}
