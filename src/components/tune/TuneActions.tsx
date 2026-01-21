import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Bookmark, GitFork, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuthContext } from "@/contexts/AuthContext";
import {
  useTuneLikeCount,
  useHasLikedTune,
  useToggleLike,
  useHasSavedTune,
  useToggleSave,
} from "@/hooks/useTuneEngagement";
import { useCreateTune, Tune } from "@/hooks/useTunes";
import { toast } from "sonner";
import { Json } from "@/integrations/supabase/types";

interface TuneActionsProps {
  tune: Tune;
  showCounts?: boolean;
}

export function TuneActions({ tune, showCounts = true }: TuneActionsProps) {
  const navigate = useNavigate();
  const { profile, user } = useAuthContext();
  const [isCloning, setIsCloning] = useState(false);

  const { data: likeCount = 0 } = useTuneLikeCount(tune.id);
  const { data: hasLiked = false } = useHasLikedTune(tune.id);
  const { data: hasSaved = false } = useHasSavedTune(tune.id);
  const toggleLike = useToggleLike();
  const toggleSave = useToggleSave();
  const createTune = useCreateTune();

  const handleLike = async () => {
    if (!user) {
      toast.error("Sign in to like tunes");
      navigate("/auth");
      return;
    }

    try {
      await toggleLike.mutateAsync({ tuneId: tune.id, isLiked: hasLiked });
      toast.success(hasLiked ? "Removed like" : "Liked!");
    } catch (error) {
      toast.error("Failed to update like");
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast.error("Sign in to save tunes");
      navigate("/auth");
      return;
    }

    try {
      await toggleSave.mutateAsync({ tuneId: tune.id, isSaved: hasSaved });
      toast.success(hasSaved ? "Removed from library" : "Saved to library!");
    } catch (error) {
      toast.error("Failed to update save");
    }
  };

  const handleClone = async () => {
    if (!user) {
      toast.error("Sign in to clone tunes");
      navigate("/auth");
      return;
    }

    setIsCloning(true);
    try {
      const clonedTune = await createTune.mutateAsync({
        title: `${tune.title} (Clone)`,
        description: tune.description || undefined,
        model_id: tune.model_id || undefined,
        custom_model_name: tune.custom_model_name || undefined,
        goal_tags: tune.goal_tags,
        target_id: tune.target_id || undefined,
        mode: tune.mode,
        smoothing: tune.smoothing,
        channel: tune.channel,
        overlay_model_ids: tune.overlay_model_ids,
        filters: tune.filters,
        visibility: "unlisted",
        forked_from_tune_id: tune.id,
      });

      toast.success("Tune cloned! Opening in viewer...");
      
      // Navigate to model viewer with the cloned tune's settings
      const modelId = tune.model_id || "upload-cloned";
      const params = new URLSearchParams();
      params.set("mode", tune.mode);
      params.set("clonedTuneId", clonedTune.id);
      
      navigate(`/model/${modelId}?${params.toString()}`);
    } catch (error) {
      console.error("Clone error:", error);
      toast.error("Failed to clone tune");
    } finally {
      setIsCloning(false);
    }
  };

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex items-center gap-1">
        {/* Like */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLike}
              disabled={toggleLike.isPending}
              className={`gap-1.5 ${hasLiked ? "text-red-500 hover:text-red-600" : ""}`}
            >
              <Heart className={`w-4 h-4 ${hasLiked ? "fill-current" : ""}`} />
              {showCounts && likeCount > 0 && (
                <span className="text-xs">{likeCount}</span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">{hasLiked ? "Unlike" : "Like"}</p>
          </TooltipContent>
        </Tooltip>

        {/* Save/Bookmark */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSave}
              disabled={toggleSave.isPending}
              className={hasSaved ? "text-primary" : ""}
            >
              <Bookmark className={`w-4 h-4 ${hasSaved ? "fill-current" : ""}`} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">{hasSaved ? "Remove from library" : "Save to library"}</p>
          </TooltipContent>
        </Tooltip>

        {/* Clone/Fork */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClone}
              disabled={isCloning}
            >
              {isCloning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <GitFork className="w-4 h-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">Clone & customize</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
