import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Copy, Download, Check, ArrowRight, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/lib/logger";
import { PresetValues, presetToString, downloadPreset } from "@/lib/presets";

interface TrialData {
  id: string;
  email: string;
  eq_app: string;
  presets_generated: {
    warmSmooth: PresetValues;
    balanced: PresetValues;
    funBassSparkle: PresetValues;
  };
}

export default function FreeTasteTestResults() {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [trial, setTrial] = useState<TrialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedPreset, setCopiedPreset] = useState<string | null>(null);

  useEffect(() => {
    const fetchTrial = async () => {
      const id = searchParams.get('id');
      if (!id) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('free_trials')
          .select('id, email, eq_app, presets_generated')
          .eq('id', id)
          .single();

        if (error) throw error;
        setTrial(data as unknown as TrialData);
      } catch (error) {
        logger.error('fetch-trial', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrial();
  }, [searchParams]);

  const copyToClipboard = async (preset: PresetValues, key: string) => {
    if (!trial) return;
    const text = presetToString(preset, trial.eq_app);
    await navigator.clipboard.writeText(text);
    setCopiedPreset(key);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setCopiedPreset(null), 2000);
  };

  const handleDownload = (preset: PresetValues, filename: string) => {
    if (!trial) return;
    downloadPreset(preset, trial.eq_app, filename);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading your presets...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!trial) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="font-display text-2xl font-bold mb-4">Trial not found</h1>
            <Button asChild>
              <Link to="/free-taste-test">Start over</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const presets = [
    { key: 'warmSmooth', data: trial.presets_generated.warmSmooth, color: 'from-orange-500/20 to-red-500/20' },
    { key: 'balanced', data: trial.presets_generated.balanced, color: 'from-blue-500/20 to-cyan-500/20' },
    { key: 'funBassSparkle', data: trial.presets_generated.funBassSparkle, color: 'from-purple-500/20 to-pink-500/20' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-24 pb-12">
        <div className="container-tight">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 text-success mb-6">
              <Check className="w-4 h-4" />
              <span className="text-sm font-medium">Presets generated!</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3">
              Your starter presets are ready
            </h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Try each preset and see which signature suits you best. Copy the values or download as a file.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {presets.map(({ key, data, color }) => (
              <div 
                key={key} 
                className={`glass-card p-6 relative overflow-hidden`}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-50`} />
                <div className="relative z-10">
                  <h3 className="font-display font-semibold text-lg mb-2">{data.name}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{data.description}</p>
                  
                  {/* Band values */}
                  <div className="bg-background/50 rounded-lg p-3 mb-4 font-mono text-xs space-y-1 max-h-48 overflow-y-auto">
                    {data.bands.map((band, i) => (
                      <div key={i} className="flex justify-between">
                        <span className="text-muted-foreground">{band.frequency}</span>
                        <span className={band.gain >= 0 ? 'text-success' : 'text-orange-400'}>
                          {band.gain >= 0 ? '+' : ''}{band.gain} dB
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => copyToClipboard(data, key)}
                    >
                      {copiedPreset === key ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedPreset === key ? 'Copied' : 'Copy'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleDownload(data, `${data.name.replace(/\s+/g, '-').toLowerCase()}.txt`)}
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Upgrade CTA */}
          <div className="glass-card p-8 text-center max-w-2xl mx-auto border-primary/30">
            <Sparkles className="w-8 h-8 text-primary mx-auto mb-4" />
            <h2 className="font-display text-2xl font-bold mb-3">
              Want a preset built just for you?
            </h2>
            <p className="text-muted-foreground mb-6">
              Upgrade to Custom EQ Tune-Up for a professionally tuned preset tailored to your exact IEMs, music taste, and listening preferences. One revision included.
            </p>
            <Button variant="hero" size="xl" asChild>
              <Link to={`/checkout?from_trial=${trial.id}`}>
                Upgrade to Custom EQ ($29)
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
