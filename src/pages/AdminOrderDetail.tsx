import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/StatusBadge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  ArrowLeft, 
  Upload, 
  ExternalLink, 
  Check,
  Download,
  Trash2,
  RefreshCw
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PACKAGES, ADDON_TASTE } from "@/lib/constants";

interface Order {
  id: string;
  created_at: string;
  name: string;
  email: string;
  package: 'tuneup' | 'fullsession';
  addon_taste: boolean;
  price_paid: number;
  status: 'received' | 'in_progress' | 'delivered';
  turnaround_estimate: string;
  intake_completed: boolean;
}

interface Intake {
  headphone_model: string;
  device_type: string;
  eq_app: string;
  dislikes: string[];
  goals: string[];
  treble_sensitive: string;
  volume_level: string;
  genres: string[];
  genre_notes: string;
  song1_url: string;
  song2_url: string;
  tips_type: string;
  notes: string;
  uploads: string[];
}

interface Deliverable {
  id: string;
  preset_file: string | null;
  screenshots: string[];
  tutorial_link: string | null;
  notes: string | null;
}

interface Revision {
  id: string;
  requested_at: string;
  bass_feedback: string;
  treble_feedback: string;
  vocal_feedback: string;
  fatigue_feedback: string;
  track_notes: string;
  extra_notes: string;
  status: 'open' | 'resolved';
}

export default function AdminOrderDetail() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [intake, setIntake] = useState<Intake | null>(null);
  const [deliverable, setDeliverable] = useState<Deliverable | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [saving, setSaving] = useState(false);
  
  // Deliverable form state
  const [tutorialLink, setTutorialLink] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [presetFile, setPresetFile] = useState<File | null>(null);
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([]);
  
  useEffect(() => {
    const isAuth = sessionStorage.getItem('admin_auth') === 'true';
    if (!isAuth) {
      navigate('/admin');
      return;
    }
    
    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);
  
  const fetchOrderDetails = async () => {
    try {
      // Fetch order
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      
      if (orderError) throw orderError;
      setOrder(orderData as Order);
      
      // Fetch intake
      const { data: intakeData } = await supabase
        .from('intake')
        .select('*')
        .eq('order_id', orderId)
        .single();
      
      if (intakeData) {
        setIntake(intakeData as Intake);
      }
      
      // Fetch deliverable
      const { data: deliverableData } = await supabase
        .from('deliverables')
        .select('*')
        .eq('order_id', orderId)
        .order('delivered_at', { ascending: false })
        .limit(1)
        .single();
      
      if (deliverableData) {
        setDeliverable(deliverableData as Deliverable);
        setTutorialLink(deliverableData.tutorial_link || '');
        setDeliveryNotes(deliverableData.notes || '');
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
      console.error('Error fetching order details:', error);
      toast({
        title: "Error loading order",
        description: "Please try again.",
        variant: "destructive",
      });
      setLoading(false);
    }
  };
  
  const updateStatus = async (newStatus: string) => {
    if (!orderId) return;
    
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);
      
      if (error) throw error;
      
      setOrder(prev => prev ? { ...prev, status: newStatus as Order['status'] } : null);
      
      toast({
        title: "Status updated",
        description: `Order is now ${newStatus.replace('_', ' ')}.`,
      });
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Error updating status",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleUploadDeliverables = async () => {
    if (!orderId) return;
    
    setSaving(true);
    
    try {
      let presetPath = deliverable?.preset_file || null;
      let screenshotPaths = deliverable?.screenshots || [];
      
      // Upload preset file if new
      if (presetFile) {
        const fileExt = presetFile.name.split('.').pop();
        const fileName = `deliverables/${orderId}/preset.${fileExt}`;
        
        const { error } = await supabase.storage
          .from('uploads')
          .upload(fileName, presetFile, { upsert: true });
        
        if (error) throw error;
        presetPath = fileName;
      }
      
      // Upload screenshots if new
      if (screenshotFiles.length > 0) {
        for (const file of screenshotFiles) {
          const fileExt = file.name.split('.').pop();
          const fileName = `deliverables/${orderId}/screenshot-${Date.now()}.${fileExt}`;
          
          const { error } = await supabase.storage
            .from('uploads')
            .upload(fileName, file);
          
          if (error) throw error;
          screenshotPaths = [...screenshotPaths, fileName];
        }
      }
      
      // Upsert deliverable
      if (deliverable) {
        const { error } = await supabase
          .from('deliverables')
          .update({
            preset_file: presetPath,
            screenshots: screenshotPaths,
            tutorial_link: tutorialLink || null,
            notes: deliveryNotes || null,
            delivered_at: new Date().toISOString(),
          })
          .eq('id', deliverable.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('deliverables')
          .insert({
            order_id: orderId,
            preset_file: presetPath,
            screenshots: screenshotPaths,
            tutorial_link: tutorialLink || null,
            notes: deliveryNotes || null,
          });
        
        if (error) throw error;
      }
      
      // Update order status to delivered
      await updateStatus('delivered');
      
      toast({
        title: "Deliverables saved",
        description: "The customer can now download their preset.",
      });
      
      // Reset file inputs
      setPresetFile(null);
      setScreenshotFiles([]);
      
      fetchOrderDetails();
    } catch (error) {
      console.error('Error uploading deliverables:', error);
      toast({
        title: "Error saving deliverables",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };
  
  const resolveRevision = async (revisionId: string) => {
    try {
      const { error } = await supabase
        .from('revisions')
        .update({ status: 'resolved' })
        .eq('id', revisionId);
      
      if (error) throw error;
      
      toast({
        title: "Revision marked as resolved",
      });
      
      fetchOrderDetails();
    } catch (error) {
      console.error('Error resolving revision:', error);
      toast({
        title: "Error updating revision",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const getFileUrl = (path: string) => {
    const { data } = supabase.storage.from('uploads').getPublicUrl(path);
    return data.publicUrl;
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }
  
  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Order not found</p>
          <Button onClick={() => navigate('/admin')}>Back to Admin</Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 sticky top-0 z-50">
        <div className="container-wide py-4 flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin')}>
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-semibold">Order {order.id}</h1>
          </div>
          <StatusBadge status={order.status} />
        </div>
      </header>
      
      <main className="container-wide py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Info */}
            <div className="glass-card p-6">
              <h2 className="font-display text-lg font-semibold mb-4">Order Details</h2>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Customer:</span>
                  <p className="font-medium">{order.name}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span>
                  <p className="font-medium">{order.email}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Package:</span>
                  <p className="font-medium">
                    {PACKAGES[order.package].name}
                    {order.addon_taste && ` + ${ADDON_TASTE.name}`}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Total:</span>
                  <p className="font-medium">${(order.price_paid / 100).toFixed(2)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Ordered:</span>
                  <p className="font-medium">{new Date(order.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Customer Dashboard:</span>
                  <a 
                    href={`/order/${order.id}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline flex items-center gap-1"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
            
            {/* Intake Data */}
            {intake ? (
              <div className="glass-card p-6">
                <h2 className="font-display text-lg font-semibold mb-4">Intake Form</h2>
                <div className="space-y-4 text-sm">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <span className="text-muted-foreground">Headphones:</span>
                      <p className="font-medium">{intake.headphone_model}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Device:</span>
                      <p className="font-medium">{intake.device_type}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">EQ App:</span>
                      <p className="font-medium">{intake.eq_app}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Tips:</span>
                      <p className="font-medium">{intake.tips_type}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Treble Sensitive:</span>
                      <p className="font-medium">{intake.treble_sensitive}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Volume:</span>
                      <p className="font-medium">{intake.volume_level}</p>
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-muted-foreground">Dislikes:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {intake.dislikes.map((d, i) => (
                        <span key={i} className="px-2 py-0.5 bg-destructive/10 text-destructive text-xs rounded">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-muted-foreground">Goals:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {intake.goals.map((g, i) => (
                        <span key={i} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded">
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-muted-foreground">Genres:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {intake.genres.map((g, i) => (
                        <span key={i} className="px-2 py-0.5 bg-secondary text-xs rounded">
                          {g}
                        </span>
                      ))}
                    </div>
                    {intake.genre_notes && (
                      <p className="text-muted-foreground mt-1 italic">"{intake.genre_notes}"</p>
                    )}
                  </div>
                  
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <span className="text-muted-foreground">Song 1:</span>
                      <a href={intake.song1_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline block truncate">
                        {intake.song1_url || '-'}
                      </a>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Song 2:</span>
                      <a href={intake.song2_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline block truncate">
                        {intake.song2_url || '-'}
                      </a>
                    </div>
                  </div>
                  
                  {intake.notes && (
                    <div>
                      <span className="text-muted-foreground">Additional Notes:</span>
                      <p className="mt-1 bg-secondary/50 p-3 rounded">{intake.notes}</p>
                    </div>
                  )}
                  
                  {intake.uploads && intake.uploads.length > 0 && (
                    <div>
                      <span className="text-muted-foreground">Uploaded Files:</span>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {intake.uploads.map((file, i) => (
                          <a
                            key={i}
                            href={getFileUrl(file)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-secondary rounded text-xs flex items-center gap-1 hover:bg-secondary/80"
                          >
                            <Download className="w-3 h-3" />
                            File {i + 1}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="glass-card p-6">
                <p className="text-muted-foreground text-center py-4">
                  Intake form not yet completed
                </p>
              </div>
            )}
            
            {/* Revisions */}
            {revisions.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="font-display text-lg font-semibold mb-4">Revision Requests</h2>
                <div className="space-y-4">
                  {revisions.map((revision) => (
                    <div key={revision.id} className={`p-4 rounded-lg ${revision.status === 'open' ? 'bg-warning/10 border border-warning/20' : 'bg-secondary/50'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-muted-foreground">
                          {new Date(revision.requested_at).toLocaleString()}
                        </span>
                        {revision.status === 'open' ? (
                          <Button size="sm" onClick={() => resolveRevision(revision.id)}>
                            <Check className="w-3 h-3" />
                            Mark Resolved
                          </Button>
                        ) : (
                          <span className="text-xs text-success flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Resolved
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-3">
                        <div>
                          <span className="text-muted-foreground text-xs">Bass:</span>
                          <p>{revision.bass_feedback || '-'}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground text-xs">Treble:</span>
                          <p>{revision.treble_feedback || '-'}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground text-xs">Vocals:</span>
                          <p>{revision.vocal_feedback || '-'}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground text-xs">Fatigue:</span>
                          <p>{revision.fatigue_feedback || '-'}</p>
                        </div>
                      </div>
                      {revision.track_notes && (
                        <p className="text-sm"><span className="text-muted-foreground">Track:</span> {revision.track_notes}</p>
                      )}
                      {revision.extra_notes && (
                        <p className="text-sm mt-1"><span className="text-muted-foreground">Notes:</span> {revision.extra_notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status Control */}
            <div className="glass-card p-6">
              <h2 className="font-display text-lg font-semibold mb-4">Update Status</h2>
              <Select value={order.status} onValueChange={updateStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="received">Received</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Upload Deliverables */}
            <div className="glass-card p-6">
              <h2 className="font-display text-lg font-semibold mb-4">Deliverables</h2>
              <div className="space-y-4">
                <div>
                  <Label>Preset File</Label>
                  <div className="mt-1.5">
                    {deliverable?.preset_file && !presetFile && (
                      <a 
                        href={getFileUrl(deliverable.preset_file)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline flex items-center gap-1 mb-2"
                      >
                        <Download className="w-3 h-3" />
                        Current preset
                      </a>
                    )}
                    <label className="cursor-pointer">
                      <div className="flex items-center gap-2 px-4 py-2 border border-dashed border-border rounded-lg hover:border-primary/50 transition-colors">
                        <Upload className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {presetFile ? presetFile.name : 'Upload preset'}
                        </span>
                      </div>
                      <input
                        type="file"
                        onChange={(e) => setPresetFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                
                <div>
                  <Label>Screenshots</Label>
                  <div className="mt-1.5">
                    {deliverable?.screenshots && deliverable.screenshots.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {deliverable.screenshots.map((s, i) => (
                          <a
                            key={i}
                            href={getFileUrl(s)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-12 h-12 rounded overflow-hidden border border-border hover:border-primary"
                          >
                            <img src={getFileUrl(s)} alt="" className="w-full h-full object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                    <label className="cursor-pointer">
                      <div className="flex items-center gap-2 px-4 py-2 border border-dashed border-border rounded-lg hover:border-primary/50 transition-colors">
                        <Upload className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {screenshotFiles.length > 0 ? `${screenshotFiles.length} file(s)` : 'Add screenshots'}
                        </span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => setScreenshotFiles(Array.from(e.target.files || []))}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="tutorial">Tutorial Link</Label>
                  <Input
                    id="tutorial"
                    value={tutorialLink}
                    onChange={(e) => setTutorialLink(e.target.value)}
                    placeholder="YouTube or Loom link"
                    className="mt-1.5"
                  />
                </div>
                
                <div>
                  <Label htmlFor="notes">Notes for Customer</Label>
                  <Textarea
                    id="notes"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="What this EQ is doing..."
                    className="mt-1.5"
                  />
                </div>
                
                <Button 
                  className="w-full" 
                  onClick={handleUploadDeliverables}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Save & Deliver
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
