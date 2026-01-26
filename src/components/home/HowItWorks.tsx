import { ClipboardList, Sliders, Play } from "lucide-react";

const steps = [
  {
    icon: ClipboardList,
    title: "Tell us your setup",
    description: "Answer a quick form about your IEMs, device, and what you want to change.",
  },
  {
    icon: Sliders,
    title: "We tune it",
    description: "We build an EQ preset that fixes the stuff you actually notice.",
  },
  {
    icon: Play,
    title: "Apply in minutes",
    description: "Drop it into your EQ app, test a couple tracks, and request one revision if needed.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="section bg-card/20">
      <div className="container-wide">
        <div className="text-center mb-16">
          <h2 className="mb-4">How it works</h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Simple process, custom results. No audio engineering degree required.
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {steps.map((step, index) => (
            <div 
              key={index} 
              className="surface p-8 lg:p-10 animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <step.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="text-5xl font-display font-bold text-muted/50">
                  {index + 1}
                </span>
              </div>
              <h3 className="mb-3">{step.title}</h3>
              <p className="text-muted-foreground leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
