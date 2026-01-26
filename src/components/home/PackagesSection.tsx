import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { PACKAGES, ADDON_TASTE } from "@/lib/constants";

export function PackagesSection() {
  return (
    <section className="py-24 sm:py-32 bg-background">
      <div className="max-w-4xl mx-auto px-8">
        <h2 className="text-sm font-medium text-muted-foreground mb-16 uppercase tracking-wider">
          Packages
        </h2>
        
        <div className="space-y-8">
          {/* EQ Tune-Up */}
          <div className="p-6 sm:p-8 border border-border rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground">{PACKAGES.tuneup.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">Basic preset tailored to your setup</p>
              </div>
              <span className="text-2xl font-bold text-foreground">${PACKAGES.tuneup.price}</span>
            </div>
            <ul className="grid sm:grid-cols-2 gap-2 mb-6">
              {PACKAGES.tuneup.features.map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-primary shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            <Button variant="outline" size="sm" asChild>
              <Link to="/checkout?package=tuneup">Select</Link>
            </Button>
          </div>
          
          {/* Full Session */}
          <div className="p-6 sm:p-8 border-2 border-primary rounded-lg bg-primary/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{PACKAGES.fullsession.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">Complete tuning experience</p>
                </div>
                <span className="text-xs px-2 py-1 bg-primary text-primary-foreground rounded font-medium">
                  Popular
                </span>
              </div>
              <span className="text-2xl font-bold text-foreground">${PACKAGES.fullsession.price}</span>
            </div>
            <ul className="grid sm:grid-cols-2 gap-2 mb-6">
              {PACKAGES.fullsession.features.map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-primary shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            <Button size="sm" asChild>
              <Link to="/checkout?package=fullsession">Select</Link>
            </Button>
          </div>
          
          {/* Taste Discovery Add-on */}
          <div className="p-6 sm:p-8 border border-border rounded-lg border-dashed">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-lg font-semibold text-foreground">{ADDON_TASTE.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">Add to any package</p>
              </div>
              <span className="text-2xl font-bold text-foreground">+${ADDON_TASTE.price}</span>
            </div>
            <ul className="grid sm:grid-cols-2 gap-2">
              {ADDON_TASTE.features.map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="w-4 h-4 text-primary shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
