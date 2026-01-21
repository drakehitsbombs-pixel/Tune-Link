import { Link } from "react-router-dom";
import { GitFork, ExternalLink } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTune } from "@/hooks/useTunes";

interface ForkAttributionProps {
  forkedFromTuneId: string;
}

export function ForkAttribution({ forkedFromTuneId }: ForkAttributionProps) {
  const { data: originalTune, isLoading } = useTune(forkedFromTuneId);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse">
        <GitFork className="w-3 h-3" />
        <span>Loading original...</span>
      </div>
    );
  }

  if (!originalTune) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <GitFork className="w-3 h-3" />
        <span>Based on a deleted tune</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-2">
      <GitFork className="w-3 h-3 shrink-0" />
      <span>Based on</span>
      <Link
        to={`/tune/${originalTune.id}`}
        className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary transition-colors"
      >
        <span className="truncate max-w-[150px]">{originalTune.title}</span>
        <ExternalLink className="w-3 h-3" />
      </Link>
      {originalTune.owner && (
        <>
          <span>by</span>
          <Link
            to={`/u/${originalTune.owner.username}`}
            className="inline-flex items-center gap-1 hover:text-primary transition-colors"
          >
            <Avatar className="w-4 h-4">
              <AvatarImage src={originalTune.owner.avatar_url || undefined} />
              <AvatarFallback className="text-[8px]">
                {originalTune.owner.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span>{originalTune.owner.display_name || originalTune.owner.username}</span>
          </Link>
        </>
      )}
    </div>
  );
}
