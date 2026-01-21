import { Link } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Music, Download, History, Loader2 } from 'lucide-react';

export default function Library() {
  const { user, loading } = useAuthContext();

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
          Your saved presets, downloads, and history will appear here.
        </p>
        <Button asChild>
          <Link to="/auth">Sign In</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-tight py-8">
      <h1 className="text-2xl font-display font-bold mb-6">My Library</h1>

      <Tabs defaultValue="presets" className="w-full">
        <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent p-0 h-auto mb-6">
          <TabsTrigger
            value="presets"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <Music className="w-4 h-4 mr-2" />
            Presets
          </TabsTrigger>
          <TabsTrigger
            value="downloads"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <Download className="w-4 h-4 mr-2" />
            Downloads
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <History className="w-4 h-4 mr-2" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="presets">
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <Music className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="font-display font-semibold mb-2">No saved presets</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Generate and save EQ presets to access them here.
              </p>
              <Button asChild>
                <Link to="/">Create a Preset</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="downloads">
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <Download className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="font-display font-semibold mb-2">No downloads yet</h3>
              <p className="text-sm text-muted-foreground">
                Your exported presets will appear here for easy access.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <History className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="font-display font-semibold mb-2">No history yet</h3>
              <p className="text-sm text-muted-foreground">
                Your recently viewed models and presets will appear here.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
