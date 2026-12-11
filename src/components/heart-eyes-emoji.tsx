'use client';

/**
 * Custom animated heart-eyes emoji SVG where the face stays steady
 * while the two heart eyes smoothly bounce down and up.
 */
export function HeartEyesEmoji({ className = 'w-7 h-7 sm:w-8 sm:h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`inline-block align-middle drop-shadow-sm select-none ${className}`}
      role="img"
      aria-label="Smiling face with animated heart eyes"
    >
      <defs>
        <radialGradient id="faceGrad" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFE866" />
          <stop offset="70%" stopColor="#FFC82C" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <linearGradient id="heartEyeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FF4D6D" />
          <stop offset="100%" stopColor="#DC143C" />
        </linearGradient>
      </defs>

      {/* Steady Face Base */}
      <circle cx="32" cy="32" r="28" fill="url(#faceGrad)" stroke="#E08E0B" strokeWidth="1.5" />

      {/* Soft rosy cheeks */}
      <ellipse cx="14.5" cy="36.5" rx="4.5" ry="2.6" fill="#FF758F" opacity="0.45" />
      <ellipse cx="49.5" cy="36.5" rx="4.5" ry="2.6" fill="#FF758F" opacity="0.45" />

      {/* Left Heart Eye (animates down & up) */}
      <g className="animate-heart-eyes">
        <path
          d="M21 29.5 C21 29.5 13 24.5 13 19.2 C13 16.4 15.2 14.5 17.6 14.5 C19.3 14.5 20.5 15.5 21 16.8 C21.5 15.5 22.7 14.5 24.4 14.5 C26.8 14.5 29 16.4 29 19.2 C29 24.5 21 29.5 21 29.5 Z"
          fill="url(#heartEyeGrad)"
        />
      </g>

      {/* Right Heart Eye (animates down & up with slight phase offset or synced) */}
      <g className="animate-heart-eyes" style={{ animationDelay: '0.12s' }}>
        <path
          d="M43 29.5 C43 29.5 35 24.5 35 19.2 C35 16.4 37.2 14.5 39.6 14.5 C41.3 14.5 42.5 15.5 43 16.8 C43.5 15.5 44.7 14.5 46.4 14.5 C48.8 14.5 51 16.4 51 19.2 C51 24.5 43 29.5 43 29.5 Z"
          fill="url(#heartEyeGrad)"
        />
      </g>

      {/* Animated Happy Smile */}
      <g className="animate-smile">
        <path
          d="M19 37.5 C22 46.5 42 46.5 45 37.5 C45 36.2 43.8 35.8 42.4 36.2 C36.5 37.8 27.5 37.8 21.6 36.2 C20.2 35.8 19 36.2 19 37.5 Z"
          fill="#6B2D0C"
        />
        {/* Cute Tongue Accent */}
        <path
          d="M25.5 42.8 C28.5 45.2 35.5 45.2 38.5 42.8 C36.5 40.6 27.5 40.6 25.5 42.8 Z"
          fill="#FF6B8B"
        />
      </g>
    </svg>
  );
}
