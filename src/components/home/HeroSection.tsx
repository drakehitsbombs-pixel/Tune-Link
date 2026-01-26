import { Button } from "@/components/ui/button";
import { Headphones, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export function HeroSection() {
  return (
    <section className="relative min-h-[85vh] flex items-center justify-center">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-card/30" />
      
      <div className="container-tight relative z-10 text-center py-24 sm:py-32">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-10 animate-fade-in">
          <Headphones className="w-4 h-4" />
          <span className="text-sm font-medium">Custom EQ for your exact gear</span>
        </div>
        
        {/* Heading */}
        <h1 className="mb-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          Make your IEMs sound{' '}
          <span className="text-gradient">exactly how you want.</span>
        </h1>
        
        {/* Subheading */}
        <p className="text-lg sm:text-xl text-muted-foreground max-w-xl mx-auto mb-12 leading-relaxed animate-fade-in" style={{ animationDelay: '0.2s' }}>
          Plug-and-play EQ preset built for your gear and your taste. One revision included.
        </p>
        
        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <Button variant="hero" size="xl" asChild>
            <Link to="/free-taste-test" className="gap-2">
              Try it free
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
          <Button variant="heroOutline" size="xl" asChild>
            <Link to="/checkout">Get my preset</Link>
          </Button>
        </div>
        
        <p className="text-sm text-muted-foreground mt-6 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          No payment required for free taste test
        </p>
      </div>
    </section>
  );
}
