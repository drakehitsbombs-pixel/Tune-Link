import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PackagesSection } from "@/components/home/PackagesSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { FAQSection } from "@/components/home/FAQSection";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Ambient motion background */}
      <div className="bg-ambient" aria-hidden="true" />
      <div className="bg-noise" aria-hidden="true" />
      <div className="fixed inset-0 -z-10 bg-grid opacity-30" aria-hidden="true" />
      
      <Header />
      <main className="flex-1 pt-16">
        <HeroSection />
        <HowItWorks />
        <PackagesSection />
        <TestimonialsSection />
        <FAQSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
