import { Link } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useFollowing } from '@/hooks/useProfile';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Rss, Users } from 'lucide-react';

export default function Feed() {
  const { user, profile, loading } = useAuthContext();
  const { following, loading: followingLoading } = useFollowing(profile?.id);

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
        <h1 className="text-2xl font-display font-bold mb-4">Sign in to view your feed</h1>
        <p className="text-muted-foreground mb-6">
          See what people you follow are sharing.
        </p>
        <Button asChild>
          <Link to="/auth">Sign In</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-tight py-8">
      <h1 className="text-2xl font-display font-bold mb-6">Feed</h1>

      {followingLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : following.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <h3 className="font-display font-semibold mb-2">Follow some users</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Your feed will show tunes from people you follow.
            </p>
            <Button asChild variant="outline">
              <Link to="/">Discover Users</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <Rss className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <h3 className="font-display font-semibold mb-2">No new posts</h3>
            <p className="text-sm text-muted-foreground">
              When people you follow share tunes, they'll appear here.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
