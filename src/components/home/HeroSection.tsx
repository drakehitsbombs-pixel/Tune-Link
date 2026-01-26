import { Link } from "react-router-dom";

export function HeroSection() {
  return (
    <section className="relative min-h-[calc(100vh-80px)] flex flex-col bg-card">
      {/* Main content - centered large typography */}
      <div className="flex-1 flex items-center justify-center px-8">
        <h1 className="text-[12vw] sm:text-[10vw] lg:text-[8vw] font-bold tracking-tighter text-muted-foreground/30 leading-none select-none">
          TUNE<span className="text-foreground/20">LINK</span>
        </h1>
      </div>
      
      {/* Bottom scroll indicator bar */}
      <div className="bg-primary overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap py-2.5">
          {[...Array(12)].map((_, i) => (
            <span key={i} className="mx-6 text-xs font-medium text-primary-foreground flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground/60" />
              scroll down
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
