import { Link } from 'react-router-dom';
import { Tune } from '@/hooks/useTunes';
import { Headphones, Lock, Sliders } from 'lucide-react';
import modelsData from '@/data/models.json';
import { HeadphoneModel } from '@/types/audio';

const models = modelsData as HeadphoneModel[];

interface TuneGridTileProps {
  tune: Tune;
  isOwner?: boolean;
}

export function TuneGridTile({ tune, isOwner = false }: TuneGridTileProps) {
  const model = models.find((m) => m.id === tune.model_id);
  const modelName = model
    ? `${model.brand} ${model.name}`
    : tune.custom_model_name || 'Unknown';

  const showUnlisted = isOwner && tune.visibility !== 'public';

  return (
    <Link
      to={`/tune/${tune.id}`}
      className="group relative aspect-square bg-secondary/50 rounded-xl overflow-hidden card-hover block"
    >
      {/* Background pattern - subtle EQ visualization */}
      <div className="absolute inset-0 flex items-end justify-center gap-1 p-4 opacity-20 group-hover:opacity-30 transition-opacity">
        {tune.filters.slice(0, 8).map((filter, i) => (
          <div
            key={i}
            className="w-2 bg-primary/60 rounded-full"
            style={{
              height: `${Math.max(20, Math.min(80, 50 + filter.gain * 5))}%`,
            }}
          />
        ))}
      </div>

      {/* Unlisted indicator (owner only) */}
      {showUnlisted && (
        <div className="absolute top-3 left-3 z-10">
          <div className="flex items-center gap-1 bg-background/80 backdrop-blur-sm text-xs px-2 py-1 rounded-lg">
            <Lock className="w-3 h-3" />
            <span>{tune.visibility === 'private' ? 'Private' : 'Unlisted'}</span>
          </div>
        </div>
      )}

      {/* Overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />

      {/* Content overlay */}
      <div className="absolute inset-0 flex flex-col justify-end p-3">
        <div className="transform translate-y-2 group-hover:translate-y-0 transition-transform duration-200">
          {/* Model name with icon */}
          <div className="flex items-center gap-1.5 text-white/90 mb-1">
            <Headphones className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="text-xs font-medium truncate">{modelName}</span>
          </div>

          {/* Title */}
          <h3 className="text-white font-medium text-sm truncate">{tune.title}</h3>

          {/* EQ badge */}
          <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-1 bg-primary/90 text-primary-foreground text-xs px-2 py-0.5 rounded-full">
              <Sliders className="w-3 h-3" />
              <span>{tune.filters.length} bands</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
