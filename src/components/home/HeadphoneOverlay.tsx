import { memo } from "react";

export const HeadphoneOverlay = memo(function HeadphoneOverlay() {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      <defs>
        {/* Neon glow filter */}
        <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="0.8" result="blur1" />
          <feGaussianBlur stdDeviation="0.3" result="blur2" />
          <feMerge>
            <feMergeNode in="blur1" />
            <feMergeNode in="blur2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      {/* 
        Using 0-100 viewBox for percentage-based positioning:
        - Card area is roughly: x=9 to x=91, y=12 to y=94 (based on padding)
        - Headband should arc above y=12
        - Earcups should be at x<9 (left) and x>91 (right), centered at ~y=53
      */}
      <g 
        stroke="hsl(190, 100%, 50%)" 
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity="0.45"
        filter="url(#neonGlow)"
      >
        {/* Headband - arcs above the card */}
        <path 
          d="M 8 50 
             C 8 5, 50 -2, 50 -2
             C 50 -2, 92 5, 92 50"
          strokeWidth="0.5"
        />
        
        {/* Headband cushion detail */}
        <path 
          d="M 35 8 
             Q 50 4, 65 8"
          strokeWidth="0.35"
          opacity="0.5"
        />
        
        {/* LEFT EARCUP */}
        {/* Left arm connector */}
        <path 
          d="M 8 50
             L 8 55"
          strokeWidth="0.4"
        />
        
        {/* Left earcup outer */}
        <ellipse 
          cx="4" 
          cy="58" 
          rx="4" 
          ry="12"
          strokeWidth="0.45"
        />
        
        {/* Left earcup inner */}
        <ellipse 
          cx="4" 
          cy="58" 
          rx="2.2" 
          ry="7"
          strokeWidth="0.3"
          opacity="0.4"
        />
        
        {/* Left connector curve */}
        <path 
          d="M 8 55
             Q 6 56, 5 52"
          strokeWidth="0.35"
        />
        
        {/* RIGHT EARCUP */}
        {/* Right arm connector */}
        <path 
          d="M 92 50
             L 92 55"
          strokeWidth="0.4"
        />
        
        {/* Right earcup outer */}
        <ellipse 
          cx="96" 
          cy="58" 
          rx="4" 
          ry="12"
          strokeWidth="0.45"
        />
        
        {/* Right earcup inner */}
        <ellipse 
          cx="96" 
          cy="58" 
          rx="2.2" 
          ry="7"
          strokeWidth="0.3"
          opacity="0.4"
        />
        
        {/* Right connector curve */}
        <path 
          d="M 92 55
             Q 94 56, 95 52"
          strokeWidth="0.35"
        />
      </g>
    </svg>
  );
});
