import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, Globe, Link2, Lock } from "lucide-react";
import { useCreateTune, getGoalLabel, CreateTuneInput } from "@/hooks/useTunes";
import { EQFilter, EQGoal } from "@/hooks/useEQGenerator";
import { HeadphoneModel } from "@/types/audio";
import { ChannelMode } from "@/hooks/useFrequencyGraph";
import { toast } from "sonner";

interface SaveTuneModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentModel: HeadphoneModel | null;
  filters: EQFilter[];
  goal?: EQGoal;
  targetId?: string;
  mode: "simple" | "pro";
  smoothing: number;
  channel: ChannelMode;
  overlayModelIds?: string[];
}

export function SaveTuneModal({
  open,
  onOpenChange,
  currentModel,
  filters,
  goal,
  targetId,
  mode,
  smoothing,
  channel,
  overlayModelIds = [],
}: SaveTuneModalProps) {
  const navigate = useNavigate();
  const createTune = useCreateTune();

  // Generate default title
  const defaultTitle = currentModel
    ? `${currentModel.brand} ${currentModel.name}${goal ? ` – ${getGoalLabel(goal)}` : ""}`
    : "My EQ Tune";

  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"private" | "unlisted" | "public">("unlisted");

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    try {
      const input: CreateTuneInput = {
        title: title.trim(),
        description: description.trim() || undefined,
        model_id: currentModel?.id.startsWith("upload-") ? undefined : currentModel?.id,
        custom_model_name: currentModel?.id.startsWith("upload-")
          ? `${currentModel.brand} ${currentModel.name}`
          : undefined,
        goal_tags: goal ? [goal] : [],
        target_id: targetId,
        mode,
        smoothing,
        channel,
        overlay_model_ids: overlayModelIds,
        filters,
        visibility,
      };

      const tune = await createTune.mutateAsync(input);
      toast.success("Tune saved!");
      onOpenChange(false);
      navigate(`/tune/${tune.id}`);
    } catch (error) {
      console.error("Failed to save tune:", error);
      toast.error("Failed to save tune");
    }
  };

  const visibilityIcons = {
    private: <Lock className="w-4 h-4" />,
    unlisted: <Link2 className="w-4 h-4" />,
    public: <Globe className="w-4 h-4" />,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Save className="w-5 h-5" />
            Save Tune
          </DialogTitle>
          <DialogDescription>
            Save your EQ settings to share or access later
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Model info */}
          {currentModel && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>For:</span>
              <Badge variant="secondary">
                {currentModel.brand} {currentModel.name}
              </Badge>
              {goal && (
                <Badge variant="outline">{getGoalLabel(goal)}</Badge>
              )}
            </div>
          )}

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My EQ Tune"
              maxLength={100}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your tune..."
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Visibility */}
          <div className="space-y-2">
            <Label htmlFor="visibility">Visibility</Label>
            <Select value={visibility} onValueChange={(v) => setVisibility(v as typeof visibility)}>
              <SelectTrigger id="visibility">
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

          {/* Filter preview */}
          <div className="space-y-2">
            <Label>EQ Filters ({filters.length} bands)</Label>
            <div className="flex flex-wrap gap-1">
              {filters.slice(0, 5).map((filter, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {filter.freq >= 1000 ? `${(filter.freq / 1000).toFixed(1)}k` : filter.freq}Hz{" "}
                  {filter.gain > 0 ? "+" : ""}
                  {filter.gain}dB
                </Badge>
              ))}
              {filters.length > 5 && (
                <Badge variant="secondary" className="text-xs">
                  +{filters.length - 5} more
                </Badge>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={createTune.isPending}>
            {createTune.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Tune
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
