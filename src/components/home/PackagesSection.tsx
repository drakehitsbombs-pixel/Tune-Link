import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { PACKAGES, ADDON_TASTE } from "@/lib/constants";

export function PackagesSection() {
  return (
    <section id="packages" className="section">
      <div className="container-wide">
        <div className="text-center mb-16">
          <h2 className="mb-4">Choose your package</h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            All packages include one revision to make sure you're happy.
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {/* EQ Tune-Up */}
          <div className="surface p-8 flex flex-col">
            <h3 className="mb-3">{PACKAGES.tuneup.name}</h3>
            <div className="flex items-baseline gap-1 mb-8">
              <span className="text-4xl font-display font-bold text-gradient">
                ${PACKAGES.tuneup.price}
              </span>
            </div>
            <ul className="space-y-4 mb-8 flex-1">
              {PACKAGES.tuneup.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span className="text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>
            <Button variant="outline" className="w-full" asChild>
              <Link to="/checkout?package=tuneup">Select</Link>
            </Button>
          </div>
          
          {/* Taste Discovery Pack */}
          <div className="surface p-8 flex flex-col relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-full">
              Add-on
            </div>
            <h3 className="mb-3 flex items-center gap-2">
              {ADDON_TASTE.name}
              <Sparkles className="w-4 h-4 text-primary" />
            </h3>
            <div className="flex items-baseline gap-1 mb-8">
              <span className="text-4xl font-display font-bold text-gradient">
                +${ADDON_TASTE.price}
              </span>
            </div>
            <ul className="space-y-4 mb-8 flex-1">
              {ADDON_TASTE.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span className="text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground text-center">
              Add this to any package at checkout
            </p>
          </div>
          
          {/* Full Session */}
          <div className="surface p-8 flex flex-col glow-primary">
            <div className="flex items-center justify-between mb-3">
              <h3>{PACKAGES.fullsession.name}</h3>
              <span className="text-xs px-3 py-1 bg-primary/15 text-primary rounded-full font-medium">
                Best value
              </span>
            </div>
            <div className="flex items-baseline gap-1 mb-8">
              <span className="text-4xl font-display font-bold text-gradient">
                ${PACKAGES.fullsession.price}
              </span>
            </div>
            <ul className="space-y-4 mb-8 flex-1">
              {PACKAGES.fullsession.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span className="text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>
            <Button className="w-full" asChild>
              <Link to="/checkout?package=fullsession">Select</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
