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

// Skeleton for profile tune grid tile
function TuneGridTileSkeleton() {
  return (
    <div className="aspect-square bg-secondary/50 rounded-xl overflow-hidden">
      <div className="h-full flex flex-col justify-end p-3">
        <Skeleton className="h-3 w-2/3 mb-1" />
        <Skeleton className="h-4 w-1/2" />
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

// Skeleton for profile header
function ProfileHeaderSkeleton() {
  return (
    <div className="py-8 md:py-12">
      <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10">
        {/* Avatar */}
        <Skeleton className="w-24 h-24 md:w-36 md:h-36 rounded-full" />
        
        {/* Info */}
        <div className="flex-1 text-center md:text-left space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-3 md:gap-4">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
          <Skeleton className="h-4 w-24 mx-auto md:mx-0" />
          <div className="flex justify-center md:justify-start gap-6">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-12 w-64 mx-auto md:mx-0" />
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
