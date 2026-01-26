const testimonials = [
  {
    name: "Alex M.",
    gear: "Moondrop Blessing 2",
    quote: "Finally got rid of that harsh treble spike. Now I can listen for hours without fatigue.",
  },
  {
    name: "Jordan K.",
    gear: "7Hz Salnotes Zero",
    quote: "I thought my budget IEMs couldn't sound better. The EQ preset proved me wrong.",
  },
  {
    name: "Sam T.",
    gear: "Truthear Hexa",
    quote: "The process was so easy. Filled out the form, got my preset, and it just worked.",
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-24 sm:py-32 bg-card">
      <div className="max-w-4xl mx-auto px-8">
        <h2 className="text-sm font-medium text-muted-foreground mb-16 uppercase tracking-wider">
          What people say
        </h2>
        
        <div className="grid gap-12 sm:gap-16">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="border-l-2 border-primary pl-6">
              <p className="text-lg text-foreground mb-4 leading-relaxed">
                "{testimonial.quote}"
              </p>
              <div className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{testimonial.name}</span>
                <span className="mx-2">·</span>
                <span>{testimonial.gear}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
