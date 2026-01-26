import { Headphones } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-card/30 mt-auto">
      <div className="container-full py-12">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 text-muted-foreground">
            <Headphones className="w-5 h-5 text-primary" />
            <span className="font-display font-medium">TuneLink</span>
          </div>
          <div className="flex items-center gap-8 text-sm text-muted-foreground">
            <a href="mailto:hello@eqtuneup.com" className="hover:text-foreground transition-colors">
              Contact
            </a>
            <a href="#" className="hover:text-foreground transition-colors">
              Terms
            </a>
            <a href="#" className="hover:text-foreground transition-colors">
              Privacy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
