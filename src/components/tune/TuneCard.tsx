import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Headphones, Music2, Globe, Link2, Lock, GitFork } from "lucide-react";
import { Tune, getGoalLabel } from "@/hooks/useTunes";
import { formatDistanceToNow } from "date-fns";
import modelsData from "@/data/models.json";
import { HeadphoneModel } from "@/types/audio";

const models = modelsData as HeadphoneModel[];

interface TuneCardProps {
  tune: Tune;
  showOwner?: boolean;
}

export function TuneCard({ tune, showOwner = true }: TuneCardProps) {
  const model = models.find((m) => m.id === tune.model_id);
  const modelName = model
    ? `${model.brand} ${model.name}`
    : tune.custom_model_name || "Unknown Model";

  const visibilityIcon = {
    private: <Lock className="w-3 h-3" />,
    unlisted: <Link2 className="w-3 h-3" />,
    public: <Globe className="w-3 h-3" />,
  };

  return (
    <Link to={`/tune/${tune.id}`}>
      <Card className="card-interactive h-full">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm truncate">{tune.title}</h3>
              <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                <Headphones className="w-3 h-3" />
                <span className="truncate">{modelName}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground" title={tune.forked_from_tune_id ? "Forked" : undefined}>
              {tune.forked_from_tune_id && (
                <GitFork className="w-3 h-3" />
              )}
              {visibilityIcon[tune.visibility]}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          {/* Goal tags */}
          {tune.goal_tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tune.goal_tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {getGoalLabel(tag)}
                </Badge>
              ))}
            </div>
          )}

          {/* Filter preview */}
          <div className="flex flex-wrap gap-1">
            {tune.filters.slice(0, 3).map((filter, i) => (
              <Badge key={i} variant="outline" className="text-xs font-mono">
                {filter.freq >= 1000
                  ? `${(filter.freq / 1000).toFixed(1)}k`
                  : filter.freq}
                {filter.gain > 0 ? "+" : ""}
                {filter.gain}
              </Badge>
            ))}
            {tune.filters.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{tune.filters.length - 3}
              </Badge>
            )}
          </div>

          {/* Owner and timestamp */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            {showOwner && tune.owner && (
              <div className="flex items-center gap-1.5">
                <Avatar className="w-4 h-4">
                  <AvatarImage src={tune.owner.avatar_url || undefined} />
                  <AvatarFallback className="text-[8px]">
                    {tune.owner.username[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate max-w-[80px]">
                  {tune.owner.display_name || tune.owner.username}
                </span>
              </div>
            )}
            <span className="text-muted-foreground/70">
              {formatDistanceToNow(new Date(tune.created_at), { addSuffix: true })}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
