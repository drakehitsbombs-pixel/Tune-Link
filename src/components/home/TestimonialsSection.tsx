import { Star } from "lucide-react";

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
    <section className="py-20 bg-card/30">
      <div className="container-wide">
        <div className="text-center mb-16">
          <p className="text-muted-foreground text-lg mb-4">
            Trusted by listeners who want better sound without the headache.
          </p>
          <div className="flex items-center justify-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-5 h-5 fill-primary text-primary" />
            ))}
          </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="glass-card p-6">
              <p className="text-foreground mb-6 leading-relaxed">
                "{testimonial.quote}"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-primary font-semibold">
                    {testimonial.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-sm">{testimonial.name}</p>
                  <p className="text-xs text-muted-foreground">{testimonial.gear}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
