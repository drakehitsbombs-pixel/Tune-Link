import { BookOpen, Target, Waves, Sliders, AudioLines } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const glossaryItems = [
  {
    icon: Target,
    title: "Target Curve",
    description: "A reference frequency response that represents how most people prefer their headphones to sound. Popular targets include Harman (more bass) and Diffuse Field (more neutral).",
  },
  {
    icon: Waves,
    title: "Smoothing",
    description: "Reduces jagged peaks in frequency response graphs to show overall trends. Lower smoothing shows more detail, higher smoothing shows the 'big picture' of how a headphone sounds.",
  },
  {
    icon: Sliders,
    title: "Compensation",
    description: "Accounts for how your ears naturally modify sound. Different measurement rigs have different compensations to make graphs more comparable and meaningful.",
  },
  {
    icon: AudioLines,
    title: "EQ (Equalization)",
    description: "Adjusting the volume of specific frequencies to change how your headphones sound. Boost bass, reduce harsh treble, or match a target curve - EQ gives you control over your sound.",
  },
];

const eqBasics = [
  {
    title: "Bands",
    content: "Each EQ band targets a specific frequency. More bands = more precise control, but also more complexity. 5-10 bands is usually enough for most corrections.",
  },
  {
    title: "Gain",
    content: "How much you boost (+) or cut (-) a frequency, measured in decibels (dB). ±6dB is subtle, ±12dB is significant. Cutting is often safer than boosting.",
  },
  {
    title: "Q Factor",
    content: "How wide or narrow the adjustment is. Low Q (0.5-2) affects a broad range. High Q (5-10) targets a very specific frequency - useful for problem peaks.",
  },
  {
    title: "Filter Types",
    content: "Peak/Bell: boosts or cuts around a center frequency. Shelf: affects everything above (high shelf) or below (low shelf) a frequency. These are the most common types.",
  },
];

export default function Learn() {
  return (
    <div className="container-wide py-12">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-primary" />
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold mb-4">
            Learn the Basics
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            New to headphone EQ? Here's everything you need to know to get started.
            No prior knowledge required.
          </p>
        </div>

        {/* Glossary */}
        <section className="mb-16">
          <h2 className="font-display text-2xl font-bold mb-6">Key Terms</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {glossaryItems.map((item) => (
              <Card key={item.title} className="glass-card">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* EQ Basics */}
        <section className="mb-16">
          <h2 className="font-display text-2xl font-bold mb-6">EQ Basics</h2>
          <div className="space-y-4">
            {eqBasics.map((item) => (
              <Card key={item.title} className="glass-card">
                <CardContent className="p-4">
                  <h3 className="font-semibold text-foreground mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.content}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Tips */}
        <section>
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="text-lg">💡 Quick Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Start with a target:</strong> Don't guess - use a proven target like Harman as your starting point, then adjust to taste.
              </p>
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Less is more:</strong> Small adjustments (2-4 dB) often sound more natural than dramatic changes.
              </p>
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Trust your ears:</strong> Measurements are a guide, not a rule. If it sounds good to you, it is good.
              </p>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
