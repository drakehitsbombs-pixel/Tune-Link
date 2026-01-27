import { memo } from "react";

export const HeadphoneOverlay = memo(function HeadphoneOverlay() {
  return (
    <div className="absolute inset-0 pointer-events-none z-0" aria-hidden="true">
      <svg
        viewBox="0 0 400 300"
        fill="none"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{
          filter: "blur(1px)",
        }}
      >
        <defs>
          {/* Glow filter for the headphone outline */}
          <filter id="headphoneGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        <g 
          stroke="hsl(var(--accent))" 
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.25"
          filter="url(#headphoneGlow)"
        >
          {/* Headband arc - curves above the top of the card */}
          <path 
            d="M 60 85 
               Q 60 20, 200 15 
               Q 340 20, 340 85"
          />
          
          {/* Left earcup - hugs the left side */}
          <path 
            d="M 60 85
               Q 35 90, 25 130
               Q 15 170, 25 210
               Q 35 250, 60 255"
          />
          {/* Left earcup inner detail */}
          <ellipse 
            cx="42" 
            cy="170" 
            rx="12" 
            ry="35"
            opacity="0.15"
          />
          
          {/* Right earcup - hugs the right side */}
          <path 
            d="M 340 85
               Q 365 90, 375 130
               Q 385 170, 375 210
               Q 365 250, 340 255"
          />
          {/* Right earcup inner detail */}
          <ellipse 
            cx="358" 
            cy="170" 
            rx="12" 
            ry="35"
            opacity="0.15"
          />
        </g>
      </svg>
    </div>
  );
});
