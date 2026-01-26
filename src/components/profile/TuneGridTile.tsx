import { Link } from 'react-router-dom';
import { Tune } from '@/hooks/useTunes';
import { Lock, Eye } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface TuneGridTileProps {
  tune: Tune;
  isOwner?: boolean;
}

// Fetch model name from database
function useModelName(modelId: string | null) {
  return useQuery({
    queryKey: ['model-name', modelId],
    queryFn: async () => {
      if (!modelId) return null;
      const { data } = await supabase
        .from('headphone_models')
        .select('full_name')
        .eq('id', modelId)
        .single();
      return data?.full_name || null;
    },
    enabled: !!modelId,
    staleTime: 60 * 60 * 1000, // 1 hour
  });
}

export function TuneGridTile({ tune, isOwner = false }: TuneGridTileProps) {
  const { data: modelName } = useModelName(tune.model_id);
  const displayModelName = modelName || tune.custom_model_name || 'Custom';
  const showVisibility = isOwner && tune.visibility !== 'public';

  // Generate curve preview bars from filters
  const curveBars = tune.filters.slice(0, 12).map((filter, i) => {
    const normalizedGain = Math.max(0, Math.min(100, 50 + filter.gain * 4));
    return normalizedGain;
  });

  // Pad to 12 bars if needed
  while (curveBars.length < 12) {
    curveBars.push(50);
  }

  return (
    <Link
      to={`/tune/${tune.id}`}
      className="group relative aspect-square bg-card overflow-hidden block"
    >
      {/* Curve visualization background */}
      <div className="absolute inset-0 flex items-end justify-center px-3 pb-8">
        <div className="flex items-end gap-0.5 w-full h-1/2">
          {curveBars.map((height, i) => (
            <div
              key={i}
              className="flex-1 bg-primary/20 group-hover:bg-primary/30 transition-colors rounded-t-sm"
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      </div>

      {/* Visibility indicator */}
      {showVisibility && (
        <div className="absolute top-2 left-2 z-10">
          <div className="flex items-center gap-1 bg-background/90 backdrop-blur-sm text-[10px] px-1.5 py-0.5 rounded">
            {tune.visibility === 'private' ? (
              <Lock className="w-2.5 h-2.5" />
            ) : (
              <Eye className="w-2.5 h-2.5" />
            )}
          </div>
        </div>
      )}

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />

      {/* Always visible bottom info */}
      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
        <p className="text-[11px] text-white/70 truncate mb-0.5">{displayModelName}</p>
        <h3 className="text-white font-medium text-sm truncate">{tune.title}</h3>
      </div>

      {/* Hover: Show band count */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="bg-primary text-primary-foreground text-xs font-medium px-3 py-1.5 rounded-full">
          {tune.filters.length} bands
        </div>
      </div>
    </Link>
  );
}
