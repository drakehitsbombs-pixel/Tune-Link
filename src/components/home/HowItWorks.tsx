const steps = [
  {
    number: "01",
    title: "Tell us your setup",
    description: "Answer a quick form about your IEMs, device, and what you want to change.",
  },
  {
    number: "02",
    title: "We tune it",
    description: "We build an EQ preset that fixes the stuff you actually notice.",
  },
  {
    number: "03",
    title: "Apply in minutes",
    description: "Drop it into your EQ app, test a couple tracks, and request one revision if needed.",
  },
];

export function HowItWorks() {
  return (
    <section className="py-24 sm:py-32 bg-background">
      <div className="max-w-4xl mx-auto px-8">
        <h2 className="text-sm font-medium text-muted-foreground mb-16 uppercase tracking-wider">
          How it works
        </h2>
        
        <div className="space-y-16">
          {steps.map((step) => (
            <div key={step.number} className="grid sm:grid-cols-[80px_1fr] gap-4 sm:gap-8">
              <span className="text-4xl font-bold text-muted-foreground/30 font-display">
                {step.number}
              </span>
              <div>
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground leading-relaxed max-w-md">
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
