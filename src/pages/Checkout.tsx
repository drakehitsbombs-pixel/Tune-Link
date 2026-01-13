import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Check, CreditCard, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { PACKAGES, ADDON_TASTE } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/lib/logger";

export default function Checkout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const initialPackage = searchParams.get('package') === 'fullsession' ? 'fullsession' : 'tuneup';
  const fromTrialId = searchParams.get('from_trial');
  
  const [selectedPackage, setSelectedPackage] = useState<'tuneup' | 'fullsession'>(initialPackage);
  const [addonTaste, setAddonTaste] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [trialData, setTrialData] = useState<{ device_type: string; eq_app: string; treble_sensitive: boolean; bass_preference: string; genres: string[]; biggest_issue: string } | null>(null);

  // Prefill from trial if coming from free trial
  useEffect(() => {
    if (fromTrialId) {
      supabase
        .from('free_trials')
        .select('name, email, device_type, eq_app, treble_sensitive, bass_preference, genres, biggest_issue')
        .eq('id', fromTrialId)
        .single()
        .then(({ data, error }) => {
          if (!error && data) {
            setName(data.name || '');
            setEmail(data.email || '');
            setTrialData({
              device_type: data.device_type,
              eq_app: data.eq_app,
              treble_sensitive: data.treble_sensitive ?? false,
              bass_preference: data.bass_preference,
              genres: data.genres || [],
              biggest_issue: data.biggest_issue,
            });
          }
        });
    }
  }, [fromTrialId]);
  
  const basePrice = PACKAGES[selectedPackage].price;
  const addonPrice = addonTaste ? ADDON_TASTE.price : 0;
  const totalPrice = basePrice + addonPrice;
  
  const handleCheckout = async () => {
    if (!name.trim() || !email.trim()) {
      toast({
        title: "Missing information",
        description: "Please enter your name and email.",
        variant: "destructive",
      });
      return;
    }
    
    setLoading(true);
    
    try {
      // Create order in database
      const { data: order, error } = await supabase
        .from('orders')
        .insert({
          name: name.trim(),
          email: email.trim(),
          package: selectedPackage,
          addon_taste: addonTaste,
          price_paid: totalPrice * 100, // Store in cents
          payment_status: 'paid', // For MVP, mark as paid immediately
        })
        .select()
        .single();
      
      if (error) throw error;
      
      toast({
        title: "Order created!",
        description: "Redirecting to intake form...",
      });
      
      // Pass trial data to intake if available
      const intakeParams = new URLSearchParams({ orderId: order.id });
      if (trialData) {
        intakeParams.set('prefill', JSON.stringify(trialData));
      }
      navigate(`/intake?${intakeParams.toString()}`);
    } catch (error) {
      logger.error('checkout', error);
      toast({
        title: "Something went wrong",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-24 pb-12">
        <div className="container-tight">
          <div className="text-center mb-12">
            <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3">
              Choose your package
            </h1>
            <p className="text-muted-foreground">
              You'll fill out your setup right after checkout.
            </p>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Package Selection */}
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold mb-4">Select Package</h2>
              
              {(['tuneup', 'fullsession'] as const).map((pkg) => (
                <button
                  key={pkg}
                  onClick={() => setSelectedPackage(pkg)}
                  className={`w-full glass-card p-5 text-left transition-all ${
                    selectedPackage === pkg 
                      ? 'border-primary ring-2 ring-primary/20' 
                      : 'hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold mb-1">{PACKAGES[pkg].name}</h3>
                      <ul className="space-y-1">
                        {PACKAGES[pkg].features.map((f, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                            <Check className="w-3 h-3 text-primary" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <span className="font-display font-bold text-2xl text-gradient">
                      ${PACKAGES[pkg].price}
                    </span>
                  </div>
                </button>
              ))}
              
              {/* Add-on */}
              <div className="glass-card p-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1 flex items-center gap-2">
                      {ADDON_TASTE.name}
                      <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded-full">
                        Add-on
                      </span>
                    </h3>
                    <ul className="space-y-1 mb-3">
                      {ADDON_TASTE.features.map((f, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                          <Check className="w-3 h-3 text-primary" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-xl text-gradient">
                      +${ADDON_TASTE.price}
                    </span>
                    <Switch
                      checked={addonTaste}
                      onCheckedChange={setAddonTaste}
                    />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Checkout Form */}
            <div className="glass-card p-6">
              <h2 className="font-display text-lg font-semibold mb-6">Your Details</h2>
              
              <div className="space-y-4 mb-8">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="mt-1.5"
                  />
                </div>
              </div>
              
              {/* Order Summary */}
              <div className="border-t border-border pt-6 mb-6">
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{PACKAGES[selectedPackage].name}</span>
                    <span>${PACKAGES[selectedPackage].price}</span>
                  </div>
                  {addonTaste && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{ADDON_TASTE.name}</span>
                      <span>${ADDON_TASTE.price}</span>
                    </div>
                  )}
                </div>
                <div className="flex justify-between font-semibold text-lg border-t border-border pt-4">
                  <span>Total</span>
                  <span className="text-gradient">${totalPrice}</span>
                </div>
              </div>
              
              <Button
                className="w-full"
                size="lg"
                onClick={handleCheckout}
                disabled={loading}
              >
                <CreditCard className="w-4 h-4" />
                {loading ? 'Processing...' : `Pay $${totalPrice}`}
              </Button>
              
              <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Secure checkout
                </span>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  SSL encrypted
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
