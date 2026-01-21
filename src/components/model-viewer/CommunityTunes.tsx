import { Link } from "react-router-dom";
import { Users, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TuneCard } from "@/components/tune/TuneCard";
import { useModelTunes } from "@/hooks/useTunes";

interface CommunityTunesProps {
  modelId: string;
  modelName: string;
}

export function CommunityTunes({ modelId, modelName }: CommunityTunesProps) {
  const { data: tunes, isLoading } = useModelTunes(modelId);

  // Don't show if loading or no tunes
  if (isLoading || !tunes || tunes.length === 0) {
    return null;
  }

  return (
    <div className="border-t border-border bg-card/30 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          Community tunes for {modelName}
        </h3>
        <Button variant="ghost" size="sm" asChild>
          <Link to={`/explore?search=${encodeURIComponent(modelName)}`}>
            View all
            <ChevronRight className="w-4 h-4 ml-1" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tunes.slice(0, 3).map((tune) => (
          <TuneCard key={tune.id} tune={tune} />
        ))}
      </div>
    </div>
  );
}
