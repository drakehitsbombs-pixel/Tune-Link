import { useParams, Link } from 'react-router-dom';
import { useProfile, useFollowing, useFollowers } from '@/hooks/useProfile';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Loader2, Users } from 'lucide-react';

export default function Following() {
  const { username } = useParams<{ username: string }>();
  const { profile, loading: profileLoading } = useProfile(username);
  const { following, loading: followingLoading } = useFollowing(profile?.id);
  const { followers, loading: followersLoading } = useFollowers(profile?.id);

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container-tight py-16 text-center">
        <h1 className="text-2xl font-display font-bold mb-4">User not found</h1>
        <Button asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-tight py-8">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" asChild>
          <Link to={`/u/${profile.username}`}>
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-display font-bold">
            {profile.display_name || `@${profile.username}`}
          </h1>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
        </div>
      </div>

      <Tabs defaultValue="following" className="w-full">
        <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent p-0 h-auto mb-6">
          <TabsTrigger
            value="following"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            Following ({following.length})
          </TabsTrigger>
          <TabsTrigger
            value="followers"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            Followers ({followers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="following">
          {followingLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : following.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-display font-semibold mb-2">Not following anyone</h3>
                <p className="text-sm text-muted-foreground">
                  When @{profile.username} follows someone, they'll appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {following.map((user) => (
                <UserCard key={user.id} user={user} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="followers">
          {followersLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : followers.length === 0 ? (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-display font-semibold mb-2">No followers yet</h3>
                <p className="text-sm text-muted-foreground">
                  When someone follows @{profile.username}, they'll appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {followers.map((user) => (
                <UserCard key={user.id} user={user} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function UserCard({ user }: { user: { username: string; display_name: string | null; avatar_url: string | null; bio: string | null } }) {
  const displayName = user.display_name || `@${user.username}`;
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <Link
      to={`/u/${user.username}`}
      className="flex items-center gap-4 p-4 rounded-lg bg-card hover:bg-secondary/50 transition-colors"
    >
      <Avatar className="w-12 h-12">
        <AvatarImage src={user.avatar_url || undefined} alt={displayName} />
        <AvatarFallback className="bg-primary/10 text-primary font-display">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{displayName}</p>
        <p className="text-sm text-muted-foreground truncate">@{user.username}</p>
        {user.bio && (
          <p className="text-sm text-muted-foreground truncate mt-1">{user.bio}</p>
        )}
      </div>
    </Link>
  );
}
