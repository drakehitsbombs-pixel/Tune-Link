import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TuneGridTile } from './TuneGridTile';
import { TuneGridTileSkeleton } from '@/components/ui/skeleton';
import { Tune } from '@/hooks/useTunes';
import { Grid3X3, Bookmark, Heart } from 'lucide-react';

interface ProfileTabsProps {
  tunes: Tune[];
  tunesLoading: boolean;
  isOwner: boolean;
  username: string;
}

export function ProfileTabs({ tunes, tunesLoading, isOwner, username }: ProfileTabsProps) {
  return (
    <Tabs defaultValue="tunes" className="w-full">
      <TabsList className="w-full justify-center bg-transparent border-t border-border/50 rounded-none h-auto p-0 gap-12">
        <TabsTrigger
          value="tunes"
          className="rounded-none border-t-2 -mt-[1px] border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-0 py-4 gap-2 text-xs tracking-widest font-medium uppercase text-muted-foreground data-[state=active]:text-foreground"
        >
          <Grid3X3 className="w-3 h-3" />
          Tunes
        </TabsTrigger>
        <TabsTrigger
          value="saved"
          className="rounded-none border-t-2 -mt-[1px] border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-0 py-4 gap-2 text-xs tracking-widest font-medium uppercase text-muted-foreground data-[state=active]:text-foreground"
        >
          <Bookmark className="w-3 h-3" />
          Saved
        </TabsTrigger>
        <TabsTrigger
          value="liked"
          className="rounded-none border-t-2 -mt-[1px] border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-0 py-4 gap-2 text-xs tracking-widest font-medium uppercase text-muted-foreground data-[state=active]:text-foreground"
        >
          <Heart className="w-3 h-3" />
          Liked
        </TabsTrigger>
      </TabsList>

      <TabsContent value="tunes" className="mt-0">
        {tunesLoading ? (
          <div className="grid grid-cols-3 gap-0.5">
            {Array.from({ length: 9 }).map((_, i) => (
              <TuneGridTileSkeleton key={i} />
            ))}
          </div>
        ) : tunes.length > 0 ? (
          <div className="grid grid-cols-3 gap-0.5">
            {tunes.map((tune) => (
              <TuneGridTile key={tune.id} tune={tune} isOwner={isOwner} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Grid3X3 className="w-10 h-10" />}
            title="No tunes yet"
            description={
              isOwner
                ? "Create your first EQ preset to see it here."
                : `@${username} hasn't shared any tunes yet.`
            }
          />
        )}
      </TabsContent>

      <TabsContent value="saved" className="mt-0">
        <EmptyState
          icon={<Bookmark className="w-10 h-10" />}
          title="No saved tunes"
          description={
            isOwner
              ? "Save tunes from other creators to see them here."
              : `@${username}'s saved tunes are private.`
          }
        />
      </TabsContent>

      <TabsContent value="liked" className="mt-0">
        <EmptyState
          icon={<Heart className="w-10 h-10" />}
          title="No liked tunes"
          description={
            isOwner
              ? "Like tunes to see them here."
              : `@${username} hasn't liked any tunes yet.`
          }
        />
      </TabsContent>
    </Tabs>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-muted-foreground/20 mb-4">{icon}</div>
      <h3 className="font-medium text-sm mb-1">{title}</h3>
      <p className="text-xs text-muted-foreground max-w-[200px]">{description}</p>
    </div>
  );
}
