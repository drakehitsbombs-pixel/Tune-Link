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
    <section id="how-it-works" className="py-20 bg-card/30">
      <div className="container-wide">
        <div className="text-center mb-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">
            How it works
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Simple process, custom results. No audio engineering degree required.
          </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              <div className="glass-card p-8 h-full">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <step.icon className="w-6 h-6 text-primary" />
                  </div>
                  <span className="text-5xl font-display font-bold text-border">
                    {index + 1}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold mb-3">
                  {step.title}
                </h3>
                <p className="text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
