import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight, Upload, Check, AlertCircle } from "lucide-react";
import { DEVICE_TYPES, EQ_APPS, DISLIKES, GOALS, GENRES, TIPS_TYPES } from "@/lib/constants";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { logger } from "@/lib/logger";
import { validateFile, getAllowedExtensions } from "@/lib/fileValidation";

interface IntakeData {
  headphone_model: string;
  device_type: string;
  eq_app: string;
  eq_app_other: string;
  dislikes: string[];
  dislikes_other: string;
  goals: string[];
  treble_sensitive: string;
  volume_level: string;
  genres: string[];
  genre_notes: string;
  song1_url: string;
  song2_url: string;
  tips_type: string;
  tips_other: string;
  notes: string;
}

export default function Intake() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const orderId = searchParams.get('orderId');
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [orderValid, setOrderValid] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  
  const [data, setData] = useState<IntakeData>({
    headphone_model: '',
    device_type: '',
    eq_app: '',
    eq_app_other: '',
    dislikes: [],
    dislikes_other: '',
    goals: [],
    treble_sensitive: '',
    volume_level: '',
    genres: [],
    genre_notes: '',
    song1_url: '',
    song2_url: '',
    tips_type: '',
    tips_other: '',
    notes: '',
  });
  
  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;
  
  useEffect(() => {
    checkOrder();
  }, [orderId]);
  
  const checkOrder = async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    
    try {
      const { data: order, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      
      if (error || !order) {
        setLoading(false);
        return;
      }
      
      if (order.payment_status !== 'paid') {
        toast({
          title: "Payment required",
          description: "Please complete payment before filling out the intake form.",
          variant: "destructive",
        });
        navigate('/checkout');
        return;
      }
      
      if (order.intake_completed) {
        navigate(`/order/${orderId}`);
        return;
      }
      
      setOrderValid(true);
      setLoading(false);
    } catch (error) {
      logger.error('checkOrder', error);
      setLoading(false);
    }
  };
  
  const updateData = (key: keyof IntakeData, value: any) => {
    setData(prev => ({ ...prev, [key]: value }));
  };
  
  const toggleArrayItem = (key: 'dislikes' | 'goals' | 'genres', item: string) => {
    setData(prev => {
      const current = prev[key];
      if (current.includes(item)) {
        return { ...prev, [key]: current.filter(i => i !== item) };
      }
      if (key === 'goals' && current.length >= 3) {
        toast({
          title: "Maximum 3 goals",
          description: "Please select up to 3 goals.",
        });
        return prev;
      }
      return { ...prev, [key]: [...current, item] };
    });
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !orderId) return;
    
    for (const file of Array.from(files)) {
      // Validate file type and size
      const validation = validateFile(file, 'intake');
      if (!validation.valid) {
        toast({
          title: "Invalid file",
          description: validation.error?.message || "File validation failed",
          variant: "destructive",
        });
        continue;
      }
      
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      const fileName = `${orderId}/${Date.now()}.${fileExt}`;
      
      const { error } = await supabase.storage
        .from('uploads')
        .upload(fileName, file);
      
      if (error) {
        toast({
          title: "Upload failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        setUploadedFiles(prev => [...prev, fileName]);
        toast({
          title: "File uploaded",
          description: file.name,
        });
      }
    }
  };
  
  const handleSubmit = async () => {
    if (!orderId) return;
    
    setSubmitting(true);
    
    try {
      const dislikesArray = [...data.dislikes];
      if (data.dislikes_other.trim()) {
        dislikesArray.push(data.dislikes_other.trim());
      }
      
      const { error: intakeError } = await supabase
        .from('intake')
        .insert({
          order_id: orderId,
          headphone_model: data.headphone_model,
          device_type: data.device_type,
          eq_app: data.eq_app === 'Other' ? data.eq_app_other : data.eq_app,
          dislikes: dislikesArray,
          goals: data.goals,
          treble_sensitive: data.treble_sensitive,
          volume_level: data.volume_level,
          genres: data.genres,
          genre_notes: data.genre_notes,
          song1_url: data.song1_url,
          song2_url: data.song2_url,
          tips_type: data.tips_type === 'Other' ? data.tips_other : data.tips_type,
          notes: data.notes,
          uploads: uploadedFiles,
        });
      
      if (intakeError) throw intakeError;
      
      const { error: orderError } = await supabase
        .from('orders')
        .update({ intake_completed: true })
        .eq('id', orderId);
      
      if (orderError) throw orderError;
      
      toast({
        title: "We've got it!",
        description: "Your intake form has been submitted.",
      });
      
      navigate(`/order/${orderId}`);
    } catch (error) {
      logger.error('submitIntake', error);
      toast({
        title: "Something went wrong",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }
  
  if (!orderId || !orderValid) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 pt-24 flex items-center justify-center">
          <div className="text-center glass-card p-8 max-w-md mx-4">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h1 className="font-display text-2xl font-bold mb-2">Order not found</h1>
            <p className="text-muted-foreground mb-6">
              This order doesn't exist or the link is invalid.
            </p>
            <Button onClick={() => navigate('/')}>
              Go to homepage
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-24 pb-12">
        <div className="container-tight">
          {/* Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">Step {step} of {totalSteps}</span>
              <span className="text-muted-foreground">{Math.round(progress)}% complete</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
          
          <div className="glass-card p-6 sm:p-8">
            {/* Step 1: Gear */}
            {step === 1 && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h2 className="font-display text-2xl font-bold mb-2">Tell us about your gear</h2>
                  <p className="text-muted-foreground">We'll build your preset for this exact setup.</p>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="headphone">What IEM/headphones do you have?</Label>
                    <Input
                      id="headphone"
                      value={data.headphone_model}
                      onChange={(e) => updateData('headphone_model', e.target.value)}
                      placeholder="e.g., Moondrop Blessing 2, Sony WH-1000XM4"
                      className="mt-1.5"
                    />
                  </div>
                  
                  <div>
                    <Label>Device type</Label>
                    <RadioGroup
                      value={data.device_type}
                      onValueChange={(v) => updateData('device_type', v)}
                      className="grid grid-cols-2 gap-3 mt-1.5"
                    >
                      {DEVICE_TYPES.map((device) => (
                        <div key={device} className="flex items-center space-x-2">
                          <RadioGroupItem value={device} id={device} />
                          <Label htmlFor={device} className="font-normal cursor-pointer">
                            {device}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                  
                  <div>
                    <Label>EQ app / playback setup</Label>
                    <Select value={data.eq_app} onValueChange={(v) => updateData('eq_app', v)}>
                      <SelectTrigger className="mt-1.5">
                        <SelectValue placeholder="Select your EQ app" />
                      </SelectTrigger>
                      <SelectContent>
                        {EQ_APPS.map((app) => (
                          <SelectItem key={app} value={app}>{app}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {data.eq_app === 'Other' && (
                      <Input
                        value={data.eq_app_other}
                        onChange={(e) => updateData('eq_app_other', e.target.value)}
                        placeholder="Please specify your EQ app"
                        className="mt-2"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* Step 2: Preferences */}
            {step === 2 && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h2 className="font-display text-2xl font-bold mb-2">What bothers you?</h2>
                  <p className="text-muted-foreground">Select all that apply. This helps us know what to fix.</p>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label className="mb-3 block">What don't you like about the sound?</Label>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {DISLIKES.map((item) => (
                        <div key={item} className="flex items-center space-x-2">
                          <Checkbox
                            id={item}
                            checked={data.dislikes.includes(item)}
                            onCheckedChange={() => toggleArrayItem('dislikes', item)}
                          />
                          <Label htmlFor={item} className="font-normal cursor-pointer text-sm">
                            {item}
                          </Label>
                        </div>
                      ))}
                    </div>
                    <Input
                      value={data.dislikes_other}
                      onChange={(e) => updateData('dislikes_other', e.target.value)}
                      placeholder="Other (please specify)"
                      className="mt-3"
                    />
                  </div>
                  
                  <div>
                    <Label className="mb-3 block">Pick your top goals (up to 3)</Label>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {GOALS.map((item) => (
                        <div key={item} className="flex items-center space-x-2">
                          <Checkbox
                            id={`goal-${item}`}
                            checked={data.goals.includes(item)}
                            onCheckedChange={() => toggleArrayItem('goals', item)}
                          />
                          <Label htmlFor={`goal-${item}`} className="font-normal cursor-pointer text-sm">
                            {item}
                          </Label>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Selected: {data.goals.length}/3
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Step 3: Listening Habits */}
            {step === 3 && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h2 className="font-display text-2xl font-bold mb-2">Listening habits</h2>
                  <p className="text-muted-foreground">Help us understand how you listen.</p>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label>Are you sensitive to treble/high frequencies?</Label>
                    <RadioGroup
                      value={data.treble_sensitive}
                      onValueChange={(v) => updateData('treble_sensitive', v)}
                      className="flex gap-4 mt-1.5"
                    >
                      {['Yes', 'No', 'Not sure'].map((opt) => (
                        <div key={opt} className="flex items-center space-x-2">
                          <RadioGroupItem value={opt} id={`treble-${opt}`} />
                          <Label htmlFor={`treble-${opt}`} className="font-normal cursor-pointer">
                            {opt}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                  
                  <div>
                    <Label>Typical listening volume</Label>
                    <RadioGroup
                      value={data.volume_level}
                      onValueChange={(v) => updateData('volume_level', v)}
                      className="flex gap-4 mt-1.5"
                    >
                      {['Low', 'Medium', 'Loud'].map((opt) => (
                        <div key={opt} className="flex items-center space-x-2">
                          <RadioGroupItem value={opt} id={`vol-${opt}`} />
                          <Label htmlFor={`vol-${opt}`} className="font-normal cursor-pointer">
                            {opt}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>
                  
                  <div>
                    <Label className="mb-3 block">Genres you listen to most</Label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {GENRES.map((genre) => (
                        <div key={genre} className="flex items-center space-x-2">
                          <Checkbox
                            id={`genre-${genre}`}
                            checked={data.genres.includes(genre)}
                            onCheckedChange={() => toggleArrayItem('genres', genre)}
                          />
                          <Label htmlFor={`genre-${genre}`} className="font-normal cursor-pointer text-sm">
                            {genre}
                          </Label>
                        </div>
                      ))}
                    </div>
                    <Input
                      value={data.genre_notes}
                      onChange={(e) => updateData('genre_notes', e.target.value)}
                      placeholder="Any specific genre notes?"
                      className="mt-3"
                    />
                  </div>
                  
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="song1">Favorite song #1 (URL)</Label>
                      <Input
                        id="song1"
                        value={data.song1_url}
                        onChange={(e) => updateData('song1_url', e.target.value)}
                        placeholder="Spotify/YouTube link"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="song2">Favorite song #2 (URL)</Label>
                      <Input
                        id="song2"
                        value={data.song2_url}
                        onChange={(e) => updateData('song2_url', e.target.value)}
                        placeholder="Spotify/YouTube link"
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Step 4: Final Details */}
            {step === 4 && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h2 className="font-display text-2xl font-bold mb-2">Final details</h2>
                  <p className="text-muted-foreground">Almost done! Just a few more things.</p>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label>Tips you use</Label>
                    <RadioGroup
                      value={data.tips_type}
                      onValueChange={(v) => updateData('tips_type', v)}
                      className="flex flex-wrap gap-4 mt-1.5"
                    >
                      {TIPS_TYPES.map((tip) => (
                        <div key={tip} className="flex items-center space-x-2">
                          <RadioGroupItem value={tip} id={`tip-${tip}`} />
                          <Label htmlFor={`tip-${tip}`} className="font-normal cursor-pointer">
                            {tip}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                    {data.tips_type === 'Other' && (
                      <Input
                        value={data.tips_other}
                        onChange={(e) => updateData('tips_other', e.target.value)}
                        placeholder="Please specify"
                        className="mt-2"
                      />
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="uploads">Optional uploads</Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Screenshot of current EQ, phone audio settings, or measurements (max 10MB each)
                    </p>
                    <div className="flex items-center gap-4">
                      <label className="cursor-pointer">
                        <div className="flex items-center gap-2 px-4 py-2 border border-dashed border-border rounded-lg hover:border-primary/50 transition-colors">
                          <Upload className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">Choose files</span>
                        </div>
                        <input
                          type="file"
                          multiple
                          accept="image/*,.pdf"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      {uploadedFiles.length > 0 && (
                        <span className="text-sm text-primary flex items-center gap-1">
                          <Check className="w-4 h-4" />
                          {uploadedFiles.length} file(s) uploaded
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="notes">Anything else you want to tell us?</Label>
                    <Textarea
                      id="notes"
                      value={data.notes}
                      onChange={(e) => updateData('notes', e.target.value)}
                      placeholder="Any other preferences, concerns, or questions..."
                      className="mt-1.5 min-h-[100px]"
                    />
                  </div>
                </div>
              </div>
            )}
            
            {/* Navigation */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
              <Button
                variant="ghost"
                onClick={() => setStep(s => s - 1)}
                disabled={step === 1}
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>
              
              {step < totalSteps ? (
                <Button onClick={() => setStep(s => s + 1)}>
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit'}
                  <Check className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
