import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "What apps/devices do you support?",
    answer: "We support most popular EQ apps including Wavelet (Android), Poweramp EQ (Android), Equalizer APO + Peace (Windows), Qudelix 5K, and many more. Just tell us what you use in the intake form.",
  },
  {
    question: "How long does it take?",
    answer: "Most orders are completed within 3-5 business days. Full Session orders may take slightly longer as we're creating multiple presets.",
  },
  {
    question: "What if I don't know what tuning I like?",
    answer: "No problem! Our intake form is designed to understand your preferences through simple questions about what bothers you and what you want more of. You don't need to know any audio jargon.",
  },
  {
    question: "Can EQ fix everything?",
    answer: "EQ can significantly improve your listening experience, but it can't fundamentally change your IEM's character. It's best for reducing harshness, adjusting bass levels, and fine-tuning the overall balance.",
  },
  {
    question: "What if I need more revisions?",
    answer: "One revision is included with every order. If you need additional revisions after that, we offer them at $10 each. Just reach out to us.",
  },
  {
    question: "Do you support iOS?",
    answer: "iOS has limited EQ options due to system restrictions. We support EQ apps that work on iOS like some third-party music players. Let us know your setup and we'll confirm what's possible.",
  },
  {
    question: "What's your refund policy?",
    answer: "If we can't deliver a preset that works for your setup, we'll issue a full refund. Once you've received and applied your preset, refunds are not available, but we're happy to work with you on revisions.",
  },
];

export function FAQSection() {
  return (
    <section className="py-24 sm:py-32 bg-card">
      <div className="max-w-2xl mx-auto px-8">
        <h2 className="text-sm font-medium text-muted-foreground mb-12 uppercase tracking-wider">
          FAQ
        </h2>
        
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, index) => (
            <AccordionItem 
              key={index} 
              value={`item-${index}`} 
              className="border-b border-border"
            >
              <AccordionTrigger className="text-left font-medium text-foreground hover:text-primary py-5 hover:no-underline text-sm">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground pb-5 leading-relaxed">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
