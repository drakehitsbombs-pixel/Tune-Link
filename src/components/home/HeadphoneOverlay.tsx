import { memo } from "react";

export const HeadphoneOverlay = memo(function HeadphoneOverlay() {
  return (
    <svg
      viewBox="0 0 700 500"
      fill="none"
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      <defs>
        {/* Neon glow filter */}
        <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="blur1" />
          <feGaussianBlur stdDeviation="2" result="blur2" />
          <feMerge>
            <feMergeNode in="blur1" />
            <feMergeNode in="blur2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      {/* 
        Headphone paths positioned so:
        - Card occupies roughly center area (x: 100-600, y: 100-400)
        - Headband arcs above the card top
        - Earcups sit outside left/right edges, centered vertically
      */}
      <g 
        stroke="hsl(190, 100%, 50%)" 
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity="0.45"
        filter="url(#neonGlow)"
      >
        {/* Headband - arcs above the card, 15% wider than card */}
        <path 
          d="M 70 250 
             C 70 60, 350 25, 350 25
             C 350 25, 630 60, 630 250"
          strokeWidth="3"
        />
        
        {/* Headband cushion/padding detail */}
        <path 
          d="M 240 55 
             Q 350 40, 460 55"
          strokeWidth="2"
          opacity="0.5"
        />
        
        {/* LEFT SIDE */}
        {/* Left yoke/arm connector */}
        <path 
          d="M 70 250
             L 70 280"
          strokeWidth="2.5"
        />
        
        {/* Left earcup - oval shape sitting outside left edge */}
        <ellipse 
          cx="55" 
          cy="340" 
          rx="40" 
          ry="70"
          strokeWidth="2.5"
        />
        
        {/* Left earcup inner detail */}
        <ellipse 
          cx="55" 
          cy="340" 
          rx="22" 
          ry="45"
          strokeWidth="1.5"
          opacity="0.4"
        />
        
        {/* Left connector to earcup */}
        <path 
          d="M 70 280
             Q 65 290, 60 310"
          strokeWidth="2"
        />
        
        {/* RIGHT SIDE */}
        {/* Right yoke/arm connector */}
        <path 
          d="M 630 250
             L 630 280"
          strokeWidth="2.5"
        />
        
        {/* Right earcup - oval shape sitting outside right edge */}
        <ellipse 
          cx="645" 
          cy="340" 
          rx="40" 
          ry="70"
          strokeWidth="2.5"
        />
        
        {/* Right earcup inner detail */}
        <ellipse 
          cx="645" 
          cy="340" 
          rx="22" 
          ry="45"
          strokeWidth="1.5"
          opacity="0.4"
        />
        
        {/* Right connector to earcup */}
        <path 
          d="M 630 280
             Q 635 290, 640 310"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
});
