import { memo } from "react";

export const HeadphoneOverlay = memo(function HeadphoneOverlay() {
  return (
    <div 
      className="absolute pointer-events-none"
      aria-hidden="true"
      style={{
        // Position to extend outside the card
        top: '-12%',
        left: '-8%',
        right: '-8%',
        bottom: '-4%',
        zIndex: 0,
      }}
    >
      <svg
        viewBox="0 0 500 400"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full"
      >
        <defs>
          {/* Glow filter for the headphone outline */}
          <filter id="headphoneGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        <g 
          stroke="hsl(190, 100%, 50%)" 
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          opacity="0.35"
          filter="url(#headphoneGlow)"
        >
          {/* Headband arc - curves above the card */}
          <path 
            d="M 80 120 
               C 80 30, 250 15, 250 15
               C 250 15, 420 30, 420 120"
            strokeWidth="2.5"
          />
          
          {/* Headband padding/cushion detail */}
          <path 
            d="M 180 45 
               Q 250 35, 320 45"
            strokeWidth="1.5"
            opacity="0.5"
          />
          
          {/* Left side connector */}
          <path 
            d="M 80 120
               L 80 145"
            strokeWidth="2"
          />
          
          {/* Left earcup outer */}
          <path 
            d="M 80 145
               C 45 150, 30 190, 30 230
               C 30 280, 50 320, 80 330
               C 100 335, 110 320, 110 290
               C 110 250, 100 200, 80 145"
            strokeWidth="2"
          />
          
          {/* Left earcup inner detail */}
          <ellipse 
            cx="70" 
            cy="240" 
            rx="20" 
            ry="45"
            strokeWidth="1.5"
            opacity="0.4"
          />
          
          {/* Right side connector */}
          <path 
            d="M 420 120
               L 420 145"
            strokeWidth="2"
          />
          
          {/* Right earcup outer */}
          <path 
            d="M 420 145
               C 455 150, 470 190, 470 230
               C 470 280, 450 320, 420 330
               C 400 335, 390 320, 390 290
               C 390 250, 400 200, 420 145"
            strokeWidth="2"
          />
          
          {/* Right earcup inner detail */}
          <ellipse 
            cx="430" 
            cy="240" 
            rx="20" 
            ry="45"
            strokeWidth="1.5"
            opacity="0.4"
          />
        </g>
      </svg>
    </div>
  );
});
