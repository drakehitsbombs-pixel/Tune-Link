export function GraphArea() {
  return (
    <div className="h-full flex flex-col">
      {/* Graph Container */}
      <div className="flex-1 min-h-[300px] md:min-h-[400px] bg-card/50 rounded-xl border border-border p-4 relative">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 bottom-0 w-10 flex flex-col justify-between py-4 text-xs text-muted-foreground">
          <span>+15 dB</span>
          <span>+10 dB</span>
          <span>+5 dB</span>
          <span>0 dB</span>
          <span>-5 dB</span>
          <span>-10 dB</span>
          <span>-15 dB</span>
        </div>

        {/* Graph area with grid */}
        <div className="ml-12 mr-4 h-full relative">
          {/* Horizontal grid lines */}
          <div className="absolute inset-0 flex flex-col justify-between">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="border-t border-border/50" />
            ))}
          </div>

          {/* Vertical grid lines */}
          <div className="absolute inset-0 flex justify-between">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="border-l border-border/50" />
            ))}
          </div>

          {/* Placeholder curve */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <svg 
                  className="w-8 h-8 text-primary" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" 
                  />
                </svg>
              </div>
              <p className="text-muted-foreground text-sm">Frequency response graph</p>
              <p className="text-muted-foreground text-xs mt-1">Select a model to view its curve</p>
            </div>
          </div>
        </div>

        {/* X-axis labels */}
        <div className="absolute bottom-0 left-12 right-4 flex justify-between text-xs text-muted-foreground pb-1">
          <span>20</span>
          <span>50</span>
          <span>100</span>
          <span>200</span>
          <span>500</span>
          <span>1k</span>
          <span>2k</span>
          <span>5k</span>
          <span>10k</span>
          <span>20k</span>
        </div>
      </div>

      {/* X-axis label */}
      <div className="text-center text-xs text-muted-foreground mt-2">
        Frequency (Hz)
      </div>
    </div>
  );
}
