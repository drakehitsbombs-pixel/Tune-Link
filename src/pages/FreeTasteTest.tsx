import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Sparkles, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/lib/logger";
import { GENRES } from "@/lib/constants";
import { generatePresets } from "@/lib/presets";

const FREE_DEVICE_TYPES = ['Android', 'Windows'] as const;
const FREE_EQ_APPS = ['Wavelet', 'Poweramp EQ', 'Equalizer APO'] as const;
const BASS_PREFERENCES = ['light', 'medium', 'heavy'] as const;
const BIGGEST_ISSUES = [
  { value: 'harsh', label: 'Harsh treble' },
  { value: 'shouty', label: 'Shouty vocals' },
  { value: 'thin', label: 'Thin bass' },
  { value: 'boomy', label: 'Boomy bass' },
  { value: 'fatigue', label: 'Listening fatigue' },
] as const;

export default function FreeTasteTest() {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [deviceType, setDeviceType] = useState<string>('');
  const [eqApp, setEqApp] = useState<string>('');
  const [trebleSensitive, setTrebleSensitive] = useState<boolean | null>(null);
  const [bassPreference, setBassPreference] = useState<string>('');
  const [genres, setGenres] = useState<string[]>([]);
  const [biggestIssue, setBiggestIssue] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const toggleGenre = (genre: string) => {
    setGenres(prev => {
      if (prev.includes(genre)) {
        return prev.filter(g => g !== genre);
      }
      if (prev.length >= 3) {
        toast({
          title: "Maximum 3 genres",
          description: "Please deselect one to choose another.",
        });
        return prev;
      }
      return [...prev, genre];
    });
  };

  const handleSubmit = async () => {
    // Validation
    if (!email.trim()) {
      toast({ title: "Email required", variant: "destructive" });
      return;
    }
    if (!deviceType || !eqApp || trebleSensitive === null || !bassPreference || genres.length === 0 || !biggestIssue) {
      toast({ title: "Please complete all fields", variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      // Generate presets
      const presets = generatePresets(
        trebleSensitive,
        bassPreference as 'light' | 'medium' | 'heavy',
        biggestIssue
      );

      // Check if email already exists
      const { data: existing } = await supabase
        .from('free_trials')
        .select('id')
        .eq('email', email.trim().toLowerCase())
        .maybeSingle();

      if (existing) {
        toast({
          title: "Already tried!",
          description: "You've already used your free trial. Upgrade to Custom EQ for personalized presets!",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Save to database
      const { data: trial, error } = await supabase
        .from('free_trials')
        .insert([{
          name: name.trim() || null,
          email: email.trim().toLowerCase(),
          device_type: deviceType,
          eq_app: eqApp,
          treble_sensitive: trebleSensitive,
          bass_preference: bassPreference,
          genres,
          biggest_issue: biggestIssue,
          presets_generated: JSON.parse(JSON.stringify(presets)),
        }])
        .select()
        .single();

      if (error) throw error;

      // Navigate to results page
      navigate(`/free-taste-test/results?id=${trial.id}`);
    } catch (error) {
      logger.error('free-trial-submit', error);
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
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary mb-6">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">Free • No payment required</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3">
              Get your free taste test
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Answer a few quick questions and we'll generate 3 starter presets for your setup. Takes 30 seconds.
            </p>
          </div>

          <div className="glass-card p-6 sm:p-8 max-w-2xl mx-auto space-y-8">
            {/* Name & Email */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Name (optional)</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="mt-1.5"
                  required
                />
              </div>
            </div>

            {/* Device Type */}
            <div>
              <Label className="mb-3 block">Device type *</Label>
              <RadioGroup value={deviceType} onValueChange={setDeviceType} className="flex flex-wrap gap-3">
                {FREE_DEVICE_TYPES.map((d) => (
                  <Label
                    key={d}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer transition-colors ${
                      deviceType === d ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <RadioGroupItem value={d} className="sr-only" />
                    {d}
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* EQ App */}
            <div>
              <Label className="mb-3 block">EQ app *</Label>
              <RadioGroup value={eqApp} onValueChange={setEqApp} className="flex flex-wrap gap-3">
                {FREE_EQ_APPS.map((app) => (
                  <Label
                    key={app}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer transition-colors ${
                      eqApp === app ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <RadioGroupItem value={app} className="sr-only" />
                    {app}
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* Treble Sensitive */}
            <div>
              <Label className="mb-3 block">Are you sensitive to treble? *</Label>
              <RadioGroup 
                value={trebleSensitive === null ? '' : trebleSensitive ? 'yes' : 'no'} 
                onValueChange={(v) => setTrebleSensitive(v === 'yes')}
                className="flex gap-3"
              >
                {[{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }].map(({ v, l }) => (
                  <Label
                    key={v}
                    className={`flex items-center gap-2 px-6 py-2 rounded-lg border cursor-pointer transition-colors ${
                      (trebleSensitive === true && v === 'yes') || (trebleSensitive === false && v === 'no')
                        ? 'border-primary bg-primary/10' 
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <RadioGroupItem value={v} className="sr-only" />
                    {l}
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* Bass Preference */}
            <div>
              <Label className="mb-3 block">Bass preference *</Label>
              <RadioGroup value={bassPreference} onValueChange={setBassPreference} className="flex gap-3">
                {BASS_PREFERENCES.map((bp) => (
                  <Label
                    key={bp}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer transition-colors capitalize ${
                      bassPreference === bp ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <RadioGroupItem value={bp} className="sr-only" />
                    {bp}
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* Genres */}
            <div>
              <Label className="mb-3 block">Genres you listen to (pick up to 3) *</Label>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                      genres.includes(genre)
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            {/* Biggest Issue */}
            <div>
              <Label className="mb-3 block">What's your biggest issue with your current sound? *</Label>
              <RadioGroup value={biggestIssue} onValueChange={setBiggestIssue} className="grid sm:grid-cols-2 gap-2">
                {BIGGEST_ISSUES.map(({ value, label }) => (
                  <Label
                    key={value}
                    className={`flex items-center gap-2 px-4 py-3 rounded-lg border cursor-pointer transition-colors ${
                      biggestIssue === value ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <RadioGroupItem value={value} className="sr-only" />
                    {label}
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* Submit */}
            <Button
              className="w-full"
              size="lg"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Generating...' : 'Get my presets'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
