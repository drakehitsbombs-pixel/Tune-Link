import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Check, 
  Download, 
  ExternalLink, 
  AlertCircle, 
  RefreshCw,
  Package,
  Calendar,
  Mail
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PACKAGES, ADDON_TASTE } from "@/lib/constants";
import { logger } from "@/lib/logger";

interface Order {
  id: string;
  created_at: string;
  name: string;
  email: string;
  package: 'tuneup' | 'fullsession';
  addon_taste: boolean;
  status: 'received' | 'in_progress' | 'delivered';
  turnaround_estimate: string;
}

interface Deliverable {
  id: string;
  preset_file: string | null;
  screenshots: string[];
  tutorial_link: string | null;
  notes: string | null;
  delivered_at: string;
}

interface Revision {
  id: string;
  status: 'open' | 'resolved';
  requested_at: string;
}

export default function OrderDashboard() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [deliverable, setDeliverable] = useState<Deliverable | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);
  const [submittingRevision, setSubmittingRevision] = useState(false);
  
  // Signed URLs for private storage files
  const [presetFileUrl, setPresetFileUrl] = useState<string>('');
  const [screenshotUrls, setScreenshotUrls] = useState<Record<number, string>>({});
  
  const [revisionForm, setRevisionForm] = useState({
    bass_feedback: '',
    treble_feedback: '',
    vocal_feedback: '',
    fatigue_feedback: '',
    track_notes: '',
    extra_notes: '',
  });
  
  useEffect(() => {
    if (orderId) {
      fetchOrder();
      setupRealtimeSubscription();
    }
  }, [orderId]);

  // Load signed URLs when deliverable changes
  useEffect(() => {
    const loadSignedUrls = async () => {
      if (!deliverable) return;
      
      // Load preset file URL
      if (deliverable.preset_file) {
        const url = await getFileUrl(deliverable.preset_file);
        setPresetFileUrl(url);
      }
      
      // Load screenshot URLs
      if (deliverable.screenshots && deliverable.screenshots.length > 0) {
        const urls: Record<number, string> = {};
        await Promise.all(
          deliverable.screenshots.map(async (screenshot, i) => {
            urls[i] = await getFileUrl(screenshot);
          })
        );
        setScreenshotUrls(urls);
      }
    };
    
    loadSignedUrls();
  }, [deliverable]);
  
  const fetchOrder = async () => {
    try {
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      
      if (orderError || !orderData) {
        setLoading(false);
        return;
      }
      
      setOrder(orderData as Order);
      
      // Fetch deliverables
      const { data: deliverableData } = await supabase
        .from('deliverables')
        .select('*')
        .eq('order_id', orderId)
        .order('delivered_at', { ascending: false })
        .limit(1)
        .single();
      
      if (deliverableData) {
        setDeliverable(deliverableData as Deliverable);
      }
      
      // Fetch revisions
      const { data: revisionData } = await supabase
        .from('revisions')
        .select('*')
        .eq('order_id', orderId)
        .order('requested_at', { ascending: false });
      
      if (revisionData) {
        setRevisions(revisionData as Revision[]);
      }
      
      setLoading(false);
    } catch (error) {
      logger.error('fetchOrder', error);
      setLoading(false);
    }
  };
  
  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
        () => fetchOrder()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'deliverables', filter: `order_id=eq.${orderId}` },
        () => fetchOrder()
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  };
  
  const handleRevisionSubmit = async () => {
    if (!orderId) return;
    
    setSubmittingRevision(true);
    
    try {
      const { error } = await supabase
        .from('revisions')
        .insert({
          order_id: orderId,
          ...revisionForm,
        });
      
      if (error) throw error;
      
      toast({
        title: "Revision requested",
        description: "We'll review your feedback and update your preset.",
      });
      
      setRevisionDialogOpen(false);
      fetchOrder();
    } catch (error) {
      logger.error('submitRevision', error);
      toast({
        title: "Something went wrong",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingRevision(false);
    }
  };
  
  const getSignedUrl = async (path: string): Promise<string> => {
    const { data } = await supabase.storage
      .from('uploads')
      .createSignedUrl(path, 3600); // 1 hour expiry
    return data?.signedUrl || '';
  };
  
  // Note: getSignedUrl above should be used instead of getPublicUrl for private buckets
  // This function is kept for backwards compatibility but marked as deprecated
  const getFileUrl = async (path: string): Promise<string> => {
    const { data } = await supabase.storage
      .from('uploads')
      .createSignedUrl(path, 3600); // 1 hour expiry
    return data?.signedUrl || '';
  };
  
  const hasUsedRevision = revisions.length > 0;
  const canRequestRevision = order?.status === 'delivered' && !hasUsedRevision;
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your order...</p>
        </div>
      </div>
    );
  }
  
  if (!order) {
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
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold mb-2">Your EQ Order</h1>
            <p className="text-muted-foreground">Order ID: {order.id}</p>
          </div>
          
          {/* Order Info */}
          <div className="glass-card p-6 mb-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex items-start gap-3">
                <Package className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Package</p>
                  <p className="font-medium">
                    {PACKAGES[order.package].name}
                    {order.addon_taste && ` + ${ADDON_TASTE.name}`}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Ordered</p>
                  <p className="font-medium">
                    {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium truncate">{order.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <RefreshCw className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Est. Delivery</p>
                  <p className="font-medium">{order.turnaround_estimate}</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Status Timeline */}
          <div className="glass-card p-6 mb-6">
            <h2 className="font-display text-lg font-semibold mb-6">Order Status</h2>
            <div className="flex items-center justify-between relative">
              <div className="absolute top-4 left-8 right-8 h-0.5 bg-border" />
              {(['received', 'in_progress', 'delivered'] as const).map((status, index) => {
                const isActive = order.status === status;
                const isPast = 
                  (status === 'received') ||
                  (status === 'in_progress' && ['in_progress', 'delivered'].includes(order.status)) ||
                  (status === 'delivered' && order.status === 'delivered');
                
                return (
                  <div key={status} className="relative z-10 flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isPast ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
                    }`}>
                      {isPast ? <Check className="w-4 h-4" /> : index + 1}
                    </div>
                    <span className={`text-sm mt-2 ${isActive ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                      {status === 'received' && 'Received'}
                      {status === 'in_progress' && 'In Progress'}
                      {status === 'delivered' && 'Delivered'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          
          {/* Deliverables */}
          {deliverable && (
            <div className="glass-card p-6 mb-6">
              <h2 className="font-display text-lg font-semibold mb-6 flex items-center gap-2">
                <Check className="w-5 h-5 text-success" />
                Your Preset is Ready!
              </h2>
              
              <div className="space-y-4">
                {deliverable.preset_file && presetFileUrl && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Preset File</p>
                    <Button asChild>
                      <a href={presetFileUrl} download>
                        <Download className="w-4 h-4" />
                        Download Preset
                      </a>
                    </Button>
                  </div>
                )}
                
                {deliverable.screenshots && deliverable.screenshots.length > 0 && Object.keys(screenshotUrls).length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Screenshots</p>
                    <div className="flex flex-wrap gap-2">
                      {deliverable.screenshots.map((screenshot, i) => (
                        screenshotUrls[i] && (
                          <a
                            key={i}
                            href={screenshotUrls[i]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-24 h-24 rounded-lg overflow-hidden border border-border hover:border-primary transition-colors"
                          >
                            <img
                              src={screenshotUrls[i]}
                              alt={`Screenshot ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </a>
                        )
                      ))}
                    </div>
                  </div>
                )}
                
                {deliverable.tutorial_link && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Tutorial</p>
                    <Button variant="outline" asChild>
                      <a href={deliverable.tutorial_link} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-4 h-4" />
                        Watch Tutorial
                      </a>
                    </Button>
                  </div>
                )}
                
                {deliverable.notes && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Notes from Us</p>
                    <p className="text-foreground bg-secondary/50 p-4 rounded-lg">
                      {deliverable.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Revision Section */}
          <div className="glass-card p-6">
            <h2 className="font-display text-lg font-semibold mb-4">Revision</h2>
            <p className="text-muted-foreground mb-4">
              One revision is included with your order.
            </p>
            
            {canRequestRevision ? (
              <Dialog open={revisionDialogOpen} onOpenChange={setRevisionDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <RefreshCw className="w-4 h-4" />
                    Request Revision
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Request Revision</DialogTitle>
                    <DialogDescription>
                      Tell us what needs adjusting. We'll update your preset.
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    {[
                      { key: 'bass_feedback', label: 'Bass', options: ['Too much', 'Too little', 'Perfect'] },
                      { key: 'treble_feedback', label: 'Treble', options: ['Harsh', 'Smooth', 'Too dull'] },
                      { key: 'vocal_feedback', label: 'Vocals', options: ['Recessed', 'Perfect', 'Shouty'] },
                      { key: 'fatigue_feedback', label: 'Fatigue', options: ['Better', 'Same', 'Worse'] },
                    ].map(({ key, label, options }) => (
                      <div key={key}>
                        <Label className="mb-2 block">{label}</Label>
                        <RadioGroup
                          value={revisionForm[key as keyof typeof revisionForm]}
                          onValueChange={(v) => setRevisionForm(prev => ({ ...prev, [key]: v }))}
                          className="flex flex-wrap gap-3"
                        >
                          {options.map((opt) => (
                            <div key={opt} className="flex items-center space-x-2">
                              <RadioGroupItem value={opt} id={`${key}-${opt}`} />
                              <Label htmlFor={`${key}-${opt}`} className="font-normal cursor-pointer text-sm">
                                {opt}
                              </Label>
                            </div>
                          ))}
                        </RadioGroup>
                      </div>
                    ))}
                    
                    <div>
                      <Label htmlFor="track">What track exposed the issue?</Label>
                      <Textarea
                        id="track"
                        value={revisionForm.track_notes}
                        onChange={(e) => setRevisionForm(prev => ({ ...prev, track_notes: e.target.value }))}
                        placeholder="Song name or link"
                        className="mt-1.5"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="notes">Additional notes</Label>
                      <Textarea
                        id="notes"
                        value={revisionForm.extra_notes}
                        onChange={(e) => setRevisionForm(prev => ({ ...prev, extra_notes: e.target.value }))}
                        placeholder="Any other feedback..."
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                  
                  <Button onClick={handleRevisionSubmit} disabled={submittingRevision} className="w-full">
                    {submittingRevision ? 'Submitting...' : 'Submit Revision Request'}
                  </Button>
                </DialogContent>
              </Dialog>
            ) : hasUsedRevision ? (
              <div className="bg-secondary/50 p-4 rounded-lg">
                <p className="text-sm">
                  {revisions[0]?.status === 'open' ? (
                    <span className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Revision in progress...
                    </span>
                  ) : (
                    <>
                      You've used your included revision. Need another?{' '}
                      <a href="mailto:hello@eqtuneup.com" className="text-primary hover:underline">
                        Contact us
                      </a>{' '}
                      (additional revisions are $10).
                    </>
                  )}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Your preset will be available for revision once it's delivered.
              </p>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
