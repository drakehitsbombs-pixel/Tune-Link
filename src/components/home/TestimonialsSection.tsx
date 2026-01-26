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
    <section className="section bg-card/20">
      <div className="container-wide">
        <div className="text-center mb-16">
          <p className="text-lg text-muted-foreground mb-6">
            Trusted by listeners who want better sound without the headache.
          </p>
          <div className="flex items-center justify-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-5 h-5 fill-primary text-primary" />
            ))}
          </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {testimonials.map((testimonial, index) => (
            <div 
              key={index} 
              className="surface p-8 animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <p className="text-foreground mb-8 leading-relaxed text-lg">
                "{testimonial.quote}"
              </p>
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-primary/15 flex items-center justify-center">
                  <span className="text-primary font-semibold">
                    {testimonial.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="font-medium">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.gear}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
