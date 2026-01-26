import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TuneGridTile } from './TuneGridTile';
import { TuneGridTileSkeleton } from '@/components/ui/skeleton';
import { Tune } from '@/hooks/useTunes';
import { Music2, Bookmark, Heart } from 'lucide-react';

interface ProfileTabsProps {
  tunes: Tune[];
  tunesLoading: boolean;
  isOwner: boolean;
  username: string;
}

export function ProfileTabs({ tunes, tunesLoading, isOwner, username }: ProfileTabsProps) {
  return (
    <Tabs defaultValue="tunes" className="w-full">
      <TabsList className="w-full justify-center bg-transparent border-b border-border rounded-none h-auto p-0 gap-8">
        <TabsTrigger
          value="tunes"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 py-3 gap-2 uppercase text-xs tracking-widest font-medium"
        >
          <Music2 className="w-3.5 h-3.5" />
          Tunes
        </TabsTrigger>
        <TabsTrigger
          value="saved"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 py-3 gap-2 uppercase text-xs tracking-widest font-medium"
        >
          <Bookmark className="w-3.5 h-3.5" />
          Saved
        </TabsTrigger>
        <TabsTrigger
          value="liked"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 py-3 gap-2 uppercase text-xs tracking-widest font-medium"
        >
          <Heart className="w-3.5 h-3.5" />
          Liked
        </TabsTrigger>
      </TabsList>

      <TabsContent value="tunes" className="mt-6">
        {tunesLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 sm:gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <TuneGridTileSkeleton key={i} />
            ))}
          </div>
        ) : tunes.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 sm:gap-2">
            {tunes.map((tune) => (
              <TuneGridTile key={tune.id} tune={tune} isOwner={isOwner} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Music2 className="w-12 h-12" />}
            title="No tunes yet"
            description={
              isOwner
                ? "Create your first EQ preset to see it here."
                : `@${username} hasn't shared any tunes yet.`
            }
          />
        )}
      </TabsContent>

      <TabsContent value="saved" className="mt-6">
        <EmptyState
          icon={<Bookmark className="w-12 h-12" />}
          title="No saved tunes"
          description={
            isOwner
              ? "Save tunes from other creators to see them here."
              : `@${username}'s saved tunes are private.`
          }
        />
      </TabsContent>

      <TabsContent value="liked" className="mt-6">
        <EmptyState
          icon={<Heart className="w-12 h-12" />}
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

// Extracted as a separate named function (not exported as component, just inline JSX)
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
    <div className="flex flex-col items-center justify-center py-16 text-center min-h-[200px]">
      <div className="text-muted-foreground/30 mb-4">{icon}</div>
      <h3 className="font-display font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs">{description}</p>
    </div>
  );
}
