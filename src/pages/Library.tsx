import { Link } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useUserTunes } from '@/hooks/useTunes';
import { useSavedTunes } from '@/hooks/useTuneEngagement';
import { TuneCard } from '@/components/tune/TuneCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Bookmark, Music, FileEdit, Loader2, Plus } from 'lucide-react';

export default function Library() {
  const { user, profile, loading } = useAuthContext();
  const { data: savedTunes, isLoading: savedLoading } = useSavedTunes();
  const { data: myTunes, isLoading: myTunesLoading } = useUserTunes(profile?.id);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-tight py-16 text-center">
        <h1 className="text-2xl font-display font-bold mb-4">Sign in to view your library</h1>
        <p className="text-muted-foreground mb-6">
          Your saved tunes and creations will appear here.
        </p>
        <Button asChild>
          <Link to="/auth">Sign In</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-display font-bold">My Library</h1>
        <Button asChild>
          <Link to="/">
            <Plus className="w-4 h-4 mr-2" />
            Create Tune
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="saved" className="w-full">
        <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent p-0 h-auto mb-6">
          <TabsTrigger
            value="saved"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <Bookmark className="w-4 h-4 mr-2" />
            Saved
            {savedTunes && savedTunes.length > 0 && (
              <span className="ml-1.5 text-xs text-muted-foreground">({savedTunes.length})</span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="my-tunes"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <Music className="w-4 h-4 mr-2" />
            My Tunes
            {myTunes && myTunes.length > 0 && (
              <span className="ml-1.5 text-xs text-muted-foreground">({myTunes.length})</span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="drafts"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <FileEdit className="w-4 h-4 mr-2" />
            Drafts
          </TabsTrigger>
        </TabsList>

        {/* Saved Tunes */}
        <TabsContent value="saved">
          {savedLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : savedTunes && savedTunes.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {savedTunes.map((tune: any) => (
                <TuneCard key={tune.id} tune={tune} />
              ))}
            </div>
          ) : (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <Bookmark className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-display font-semibold mb-2">No saved tunes</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Bookmark tunes from Explore to save them here.
                </p>
                <Button variant="outline" asChild>
                  <Link to="/explore">Explore Tunes</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* My Tunes */}
        <TabsContent value="my-tunes">
          {myTunesLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : myTunes && myTunes.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {myTunes.map((tune) => (
                <TuneCard key={tune.id} tune={tune} showOwner={false} />
              ))}
            </div>
          ) : (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <Music className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-display font-semibold mb-2">No tunes yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Create your first EQ tune to see it here.
                </p>
                <Button asChild>
                  <Link to="/">Create a Tune</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Drafts */}
        <TabsContent value="drafts">
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <FileEdit className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="font-display font-semibold mb-2">No drafts</h3>
              <p className="text-sm text-muted-foreground">
                Unsaved work and drafts will appear here in a future update.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
