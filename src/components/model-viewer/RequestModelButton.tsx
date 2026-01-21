import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

interface RequestModelButtonProps {
  variant?: "icon" | "default";
  className?: string;
}

export function RequestModelButton({ variant = "default", className }: RequestModelButtonProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    modelName: "",
    link: "",
    email: ""
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.modelName.trim() || !form.email.trim()) {
      toast.error("Please fill in the model name and your email");
      return;
    }

    setSubmitting(true);
    
    // Simulate API call - in production this would save to database
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast.success("Model request submitted! We'll notify you when it's available.");
    setOpen(false);
    setForm({ modelName: "", link: "", email: "" });
    setSubmitting(false);
  };

  const trigger = variant === "icon" ? (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" className={className}>
            <MessageSquarePlus className="w-4 h-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">Request a model we don't have</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ) : (
    <Button variant="outline" size="sm" className={className}>
      <MessageSquarePlus className="w-4 h-4 mr-2" />
      Request Model
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request a Model</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reqModelName">Model Name *</Label>
            <Input
              id="reqModelName"
              placeholder="e.g. Sony WH-1000XM5"
              value={form.modelName}
              onChange={(e) => setForm(prev => ({ ...prev, modelName: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reqLink">Measurement Link (optional)</Label>
            <Input
              id="reqLink"
              placeholder="https://squig.link/..."
              value={form.link}
              onChange={(e) => setForm(prev => ({ ...prev, link: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              Know where to find measurements? Share a link to speed things up.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reqEmail">Your Email *</Label>
            <Input
              id="reqEmail"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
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
  );
}
