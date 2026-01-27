import { memo } from "react";

export const HeadphoneOverlay = memo(function HeadphoneOverlay() {
  return (
    <div 
      className="absolute pointer-events-none"
      aria-hidden="true"
      style={{
        // Extend well outside the card bounds
        top: '-25%',
        left: '-20%',
        right: '-20%',
        bottom: '-10%',
        zIndex: 0,
      }}
    >
      <svg
        viewBox="0 0 600 450"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full"
      >
        <defs>
          {/* Glow filter */}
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
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.45"
          filter="url(#headphoneGlow)"
        >
          {/* Headband arc - nice curve above */}
          <path 
            d="M 95 165 
               C 95 55, 300 30, 300 30
               C 300 30, 505 55, 505 165"
            strokeWidth="3"
          />
          
          {/* Headband cushion detail */}
          <path 
            d="M 210 65 
               Q 300 50, 390 65"
            strokeWidth="2"
            opacity="0.5"
          />
          
          {/* Left arm going down */}
          <path 
            d="M 95 165
               L 95 195"
            strokeWidth="2.5"
          />
          
          {/* Left earcup - positioned to hug card edge */}
          <path 
            d="M 95 195
               C 50 205, 30 260, 30 320
               C 30 385, 60 420, 100 430
               C 130 435, 148 410, 148 370
               C 148 320, 130 250, 95 195"
            strokeWidth="2.5"
          />
          
          {/* Left earcup inner oval */}
          <ellipse 
            cx="88" 
            cy="320" 
            rx="30" 
            ry="60"
            strokeWidth="1.8"
            opacity="0.4"
          />
          
          {/* Right arm going down */}
          <path 
            d="M 505 165
               L 505 195"
            strokeWidth="2.5"
          />
          
          {/* Right earcup - positioned to hug card edge */}
          <path 
            d="M 505 195
               C 550 205, 570 260, 570 320
               C 570 385, 540 420, 500 430
               C 470 435, 452 410, 452 370
               C 452 320, 470 250, 505 195"
            strokeWidth="2.5"
          />
          
          {/* Right earcup inner oval */}
          <ellipse 
            cx="512" 
            cy="320" 
            rx="30" 
            ry="60"
            strokeWidth="1.8"
            opacity="0.4"
          />
        </g>
      </svg>
    </div>
  );
});
