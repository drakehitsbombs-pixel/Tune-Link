import { useState } from "react";
import { Search, Upload, Headphones, Send, ExternalLink, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface ModelNotFoundProps {
  searchedId: string;
  onUploadClick: () => void;
  onContinueWithoutCurve: () => void;
}

export function ModelNotFound({ searchedId, onUploadClick, onContinueWithoutCurve }: ModelNotFoundProps) {
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestForm, setRequestForm] = useState({
    modelName: searchedId.replace(/-/g, " "),
    link: "",
    email: ""
  });
  const [submitting, setSubmitting] = useState(false);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!requestForm.modelName.trim() || !requestForm.email.trim()) {
      toast.error("Please fill in the model name and your email");
      return;
    }

    setSubmitting(true);
    
    // Simulate API call - in production this would save to database
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast.success("Model request submitted! We'll notify you when it's available.");
    setRequestOpen(false);
    setSubmitting(false);
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-60px)] p-4">
      <div className="max-w-2xl w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Search className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-display font-semibold">Model Not Found</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            We couldn't find "<span className="font-medium text-foreground">{searchedId.replace(/-/g, " ")}</span>" in our database yet. But you have options!
          </p>
        </div>

        {/* Options */}
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Option 1: Request Model */}
          <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
            <DialogTrigger asChild>
              <Card className="cursor-pointer transition-all hover:border-primary/50 hover:shadow-md group">
                <CardHeader className="pb-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2 group-hover:bg-primary/20 transition-colors">
                    <Send className="w-5 h-5 text-primary" />
                  </div>
                  <CardTitle className="text-base">Request This Model</CardTitle>
                  <CardDescription className="text-xs">
                    We'll add it to our database and notify you
                  </CardDescription>
                </CardHeader>
              </Card>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Request a Model</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleRequestSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="modelName">Model Name *</Label>
                  <Input
                    id="modelName"
                    placeholder="e.g. Sony WH-1000XM5"
                    value={requestForm.modelName}
                    onChange={(e) => setRequestForm(prev => ({ ...prev, modelName: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="link">Measurement Link (optional)</Label>
                  <Input
                    id="link"
                    placeholder="https://squig.link/..."
                    value={requestForm.link}
                    onChange={(e) => setRequestForm(prev => ({ ...prev, link: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Know where to find measurements? Share a link to speed things up.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Your Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={requestForm.email}
                    onChange={(e) => setRequestForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    We'll notify you when the model is available.
                  </p>
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Request"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {/* Option 2: Upload Measurement */}
          <Card 
            className="cursor-pointer transition-all hover:border-primary/50 hover:shadow-md group"
            onClick={onUploadClick}
          >
            <CardHeader className="pb-3">
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center mb-2 group-hover:bg-secondary/80 transition-colors">
                <Upload className="w-5 h-5 text-foreground" />
              </div>
              <CardTitle className="text-base">Upload Measurement</CardTitle>
              <CardDescription className="text-xs">
                Have a CSV with frequency response data?
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Option 3: Continue Without Curve */}
          <Card 
            className="cursor-pointer transition-all hover:border-primary/50 hover:shadow-md group"
            onClick={onContinueWithoutCurve}
          >
            <CardHeader className="pb-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center mb-2 group-hover:bg-muted/80 transition-colors">
                <Sparkles className="w-5 h-5 text-muted-foreground" />
              </div>
              <CardTitle className="text-base">Basic EQ Mode</CardTitle>
              <CardDescription className="text-xs">
                Use EQ assistant without a curve
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Browse all button */}
        <div className="text-center pt-4">
          <Button variant="ghost" onClick={() => window.location.href = "/"}>
            <Headphones className="w-4 h-4 mr-2" />
            Browse All Models
          </Button>
        </div>
      </div>
    </div>
  );
}
