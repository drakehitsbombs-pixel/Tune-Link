import { memo } from "react";

export const HeadphoneOverlay = memo(function HeadphoneOverlay() {
  return (
    <div 
      className="absolute pointer-events-none"
      aria-hidden="true"
      style={{
        // Extend further outside the card
        top: '-18%',
        left: '-15%',
        right: '-15%',
        bottom: '-8%',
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
          {/* Stronger glow filter */}
          <filter id="headphoneGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        <g 
          stroke="hsl(190, 100%, 50%)" 
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.5"
          filter="url(#headphoneGlow)"
        >
          {/* Headband arc - curves above the card */}
          <path 
            d="M 70 130 
               C 70 35, 250 20, 250 20
               C 250 20, 430 35, 430 130"
            strokeWidth="3"
          />
          
          {/* Headband padding/cushion detail */}
          <path 
            d="M 170 50 
               Q 250 38, 330 50"
            strokeWidth="2"
            opacity="0.6"
          />
          
          {/* Left side connector */}
          <path 
            d="M 70 130
               L 70 160"
            strokeWidth="2.5"
          />
          
          {/* Left earcup outer */}
          <path 
            d="M 70 160
               C 30 170, 15 220, 15 265
               C 15 320, 40 360, 75 370
               C 100 375, 115 355, 115 320
               C 115 275, 100 210, 70 160"
            strokeWidth="2.5"
          />
          
          {/* Left earcup inner detail */}
          <ellipse 
            cx="62" 
            cy="268" 
            rx="25" 
            ry="55"
            strokeWidth="2"
            opacity="0.5"
          />
          
          {/* Right side connector */}
          <path 
            d="M 430 130
               L 430 160"
            strokeWidth="2.5"
          />
          
          {/* Right earcup outer */}
          <path 
            d="M 430 160
               C 470 170, 485 220, 485 265
               C 485 320, 460 360, 425 370
               C 400 375, 385 355, 385 320
               C 385 275, 400 210, 430 160"
            strokeWidth="2.5"
          />
          
          {/* Right earcup inner detail */}
          <ellipse 
            cx="438" 
            cy="268" 
            rx="25" 
            ry="55"
            strokeWidth="2"
            opacity="0.5"
          />
        </g>
      </svg>
    </div>
  );
});
