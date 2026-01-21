import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Settings, Globe, Link2, Lock } from "lucide-react";
import { useUpdateTune, Tune } from "@/hooks/useTunes";
import { toast } from "sonner";

interface EditTuneModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tune: Tune;
}

export function EditTuneModal({ open, onOpenChange, tune }: EditTuneModalProps) {
  const updateTune = useUpdateTune();

  const [title, setTitle] = useState(tune.title);
  const [description, setDescription] = useState(tune.description || "");
  const [visibility, setVisibility] = useState<"private" | "unlisted" | "public">(
    tune.visibility
  );

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    try {
      await updateTune.mutateAsync({
        tuneId: tune.id,
        input: {
          title: title.trim(),
          description: description.trim() || undefined,
          visibility,
        },
      });
      toast.success("Tune updated!");
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to update tune:", error);
      toast.error("Failed to update tune");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Edit Tune
          </DialogTitle>
          <DialogDescription>
            Update your tune's title, description, and visibility
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My EQ Tune"
              maxLength={100}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your tune..."
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Visibility */}
          <div className="space-y-2">
            <Label htmlFor="edit-visibility">Visibility</Label>
            <Select
              value={visibility}
              onValueChange={(v) => setVisibility(v as typeof visibility)}
            >
              <SelectTrigger id="edit-visibility">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unlisted">
                  <div className="flex items-center gap-2">
                    <Link2 className="w-4 h-4" />
                    <span>Unlisted</span>
                    <span className="text-muted-foreground text-xs">– Anyone with link</span>
                  </div>
                </SelectItem>
                <SelectItem value="public">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <span>Public</span>
                    <span className="text-muted-foreground text-xs">– Visible in feed</span>
                  </div>
                </SelectItem>
                <SelectItem value="private">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    <span>Private</span>
                    <span className="text-muted-foreground text-xs">– Only you</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={updateTune.isPending}>
            {updateTune.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
