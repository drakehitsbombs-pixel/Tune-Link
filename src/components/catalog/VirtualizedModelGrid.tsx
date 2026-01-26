import { useRef, useMemo, useCallback, memo, useState, useEffect } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Headphones, Ear } from 'lucide-react';
import { CatalogCardSkeleton } from '@/components/ui/skeleton';

interface CatalogModel {
  id: string;
  brand: string;
  model: string;
  displayName: string;
  type: string;
  priceDisplay: string | null;
  fileRefs: string[];
}

interface VirtualizedModelGridProps {
  models: CatalogModel[];
  isLoading: boolean;
  onModelSelect: (model: CatalogModel) => void;
  totalCount?: number;
}

const ROW_HEIGHT = 140;
const GAP = 16;

// Breakpoints for responsive columns
function getColumns(width: number): number {
  if (width >= 1280) return 4;
  if (width >= 1024) return 3;
  if (width >= 640) return 2;
  return 1;
}

// Memoized icon component
const TypeIcon = memo(function TypeIcon({ type }: { type: string }) {
  if (type === 'iem') return <Ear className="w-5 h-5" />;
  return <Headphones className="w-5 h-5" />;
});

// Memoized ModelCard component with stable props
interface ModelCardProps {
  model: CatalogModel;
  onSelect: (model: CatalogModel) => void;
}

const ModelCard = memo(function ModelCard({ model, onSelect }: ModelCardProps) {
  const handleClick = useCallback(() => onSelect(model), [model, onSelect]);
  
  return (
    <button
      onClick={handleClick}
      className="group text-left p-6 rounded-2xl bg-card/40 card-hover relative min-h-[120px]"
    >
      {/* Variants indicator */}
      <span className="absolute top-4 right-4 text-xs text-muted-foreground font-medium min-w-[60px] text-right">
        {model.fileRefs.length > 1 ? `${model.fileRefs.length} variants` : '\u00A0'}
      </span>

      {/* Icon */}
      <div className="w-12 h-12 rounded-xl bg-secondary/50 flex items-center justify-center mb-4 text-muted-foreground group-hover:text-primary transition-colors">
        <TypeIcon type={model.type} />
      </div>

      {/* Name */}
      <h3 className="font-medium text-foreground mb-1 truncate group-hover:text-primary transition-colors leading-6 min-h-[24px]">
        {model.displayName}
      </h3>

      {/* Metadata */}
      <p className="text-sm text-muted-foreground min-h-[20px]">
        <span className="capitalize">{model.type !== 'unknown' ? model.type : '\u00A0'}</span>
        {model.priceDisplay && (
          <span className="ml-2 text-muted-foreground/70">{model.priceDisplay}</span>
        )}
      </p>
    </button>
  );
});

export const VirtualizedModelGrid = memo(function VirtualizedModelGrid({ 
  models, 
  isLoading, 
  onModelSelect,
  totalCount 
}: VirtualizedModelGridProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(() => 
    typeof window !== 'undefined' ? getColumns(window.innerWidth) : 2
  );

  // Responsive columns with ResizeObserver
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateColumns = () => {
      setColumns(getColumns(window.innerWidth));
    };

    // Initial check
    updateColumns();

    // Listen for resize
    window.addEventListener('resize', updateColumns, { passive: true });
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const rowCount = useMemo(() => Math.ceil(models.length / columns), [models.length, columns]);

  // Stable estimateSize function
  const estimateSize = useCallback(() => ROW_HEIGHT + GAP, []);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize,
    overscan: 3, // Render 3 extra rows above/below viewport
  });

  // Stable row renderer
  const getRowModels = useCallback(
    (rowIndex: number) => {
      const startIndex = rowIndex * columns;
      return models.slice(startIndex, startIndex + columns);
    },
    [models, columns]
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <CatalogCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (models.length === 0) {
    return (
      <div className="text-center py-16">
        <Headphones className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
        <p className="text-lg text-muted-foreground">No models found</p>
        <p className="text-sm text-muted-foreground/70">Try adjusting your search or filters</p>
      </div>
    );
  }

  // For smaller datasets, use simple grid (avoids virtualization overhead)
  if (models.length <= 40) {
    return (
      <>
        {totalCount && models.length < totalCount && (
          <p className="text-xs text-muted-foreground mb-4">
            Showing {models.length.toLocaleString()} of {totalCount.toLocaleString()}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {models.map((model) => (
            <ModelCard
              key={model.id}
              model={model}
              onSelect={onModelSelect}
            />
          ))}
        </div>
      </>
    );
  }

  // Virtualized grid for large datasets
  const virtualItems = virtualizer.getVirtualItems();

  return (
    <>
      {totalCount && (
        <p className="text-xs text-muted-foreground mb-4">
          Showing {models.length.toLocaleString()} of {totalCount.toLocaleString()}
        </p>
      )}
      <div
        ref={parentRef}
        className="h-[70vh] overflow-auto scrollbar-hide"
        style={{ contain: 'strict' }}
      >
        <div
          className="relative w-full"
          style={{ height: `${virtualizer.getTotalSize()}px` }}
        >
          {virtualItems.map((virtualRow) => {
            const rowModels = getRowModels(virtualRow.index);

            return (
              <div
                key={virtualRow.key}
                className="absolute top-0 left-0 w-full grid gap-4"
                style={{
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                }}
              >
                {rowModels.map((model) => (
                  <ModelCard
                    key={model.id}
                    model={model}
                    onSelect={onModelSelect}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
});
