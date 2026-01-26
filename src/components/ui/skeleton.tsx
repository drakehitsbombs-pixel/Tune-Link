import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

// Skeleton for catalog model card
function CatalogCardSkeleton() {
  return (
    <div className="p-6 rounded-2xl bg-card/40">
      {/* Variants badge placeholder */}
      <div className="flex justify-between items-start mb-4">
        <Skeleton className="w-12 h-12 rounded-xl" />
        <Skeleton className="w-16 h-4 rounded-full" />
      </div>
      {/* Title */}
      <Skeleton className="h-5 w-3/4 mb-2" />
      {/* Metadata */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

// Skeleton for profile tune grid tile (Instagram-style square)
function TuneGridTileSkeleton() {
  return (
    <div className="aspect-square bg-card overflow-hidden">
      <div className="h-full flex flex-col justify-end p-3 bg-gradient-to-t from-black/40 to-transparent">
        <Skeleton className="h-2.5 w-2/3 mb-1.5 bg-muted/50" />
        <Skeleton className="h-3.5 w-1/2 bg-muted/50" />
      </div>
    </div>
  );
}

// Skeleton for frequency graph
function GraphSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("w-full aspect-[16/9] bg-secondary/30 rounded-2xl flex items-center justify-center", className)}>
      <div className="text-center">
        <div className="w-10 h-10 mx-auto mb-2 rounded-lg bg-muted animate-pulse" />
        <Skeleton className="h-3 w-24 mx-auto" />
      </div>
    </div>
  );
}

// Skeleton for profile header (Instagram-style)
function ProfileHeaderSkeleton() {
  return (
    <div className="py-10 md:py-14 border-b border-border/30">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8">
        {/* Avatar */}
        <Skeleton className="w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-36 rounded-full" />
        
        {/* Info */}
        <div className="flex-1 text-center sm:text-left space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Skeleton className="h-7 w-36" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-24 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-4 w-20 mx-auto sm:mx-0" />
          <div className="flex justify-center sm:justify-start gap-8">
            <Skeleton className="h-5 w-14" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-20" />
          </div>
          <Skeleton className="h-10 w-48 mx-auto sm:mx-0" />
        </div>
      </div>
    </div>
  );
}

export { 
  Skeleton, 
  CatalogCardSkeleton, 
  TuneGridTileSkeleton, 
  GraphSkeleton,
  ProfileHeaderSkeleton 
};
