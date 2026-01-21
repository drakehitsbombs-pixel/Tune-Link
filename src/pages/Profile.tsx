import { useParams, Link } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useProfile, useFollowStatus } from '@/hooks/useProfile';
import { useUserTunes } from '@/hooks/useTunes';
import { TuneCard } from '@/components/tune/TuneCard';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, UserPlus, UserMinus, Settings, Music, Heart, Headphones } from 'lucide-react';
import { toast } from 'sonner';

export default function Profile() {
  const { username } = useParams<{ username: string }>();
  const { profile: currentProfile, user } = useAuthContext();
  const { profile, loading, error, refetch } = useProfile(username);
  const { isFollowing, loading: followLoading, follow, unfollow } = useFollowStatus(
    profile?.id,
    currentProfile?.id
  );
  const { data: tunes, isLoading: tunesLoading } = useUserTunes(profile?.id);

  const isOwnProfile = currentProfile?.id === profile?.id;

  // Filter tunes based on visibility for non-owners
  const visibleTunes = tunes?.filter(tune => 
    isOwnProfile || tune.visibility !== 'private'
  ) || [];

  const handleFollow = async () => {
    if (!user) {
      toast.error('Please sign in to follow users');
      return;
    }

    if (isFollowing) {
      const { error } = await unfollow();
      if (error) {
        toast.error('Failed to unfollow');
      } else {
        toast.success(`Unfollowed @${profile?.username}`);
        refetch();
      }
    } else {
      const { error } = await follow();
      if (error) {
        toast.error('Failed to follow');
      } else {
        toast.success(`Following @${profile?.username}`);
        refetch();
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container-tight py-16 text-center">
        <h1 className="text-2xl font-display font-bold mb-4">User not found</h1>
        <p className="text-muted-foreground mb-6">
          The user @{username} doesn't exist or their profile is private.
        </p>
        <Button asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  const displayName = profile.display_name || `@${profile.username}`;
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="container-tight py-8">
      {/* Profile Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-8">
        <Avatar className="w-24 h-24 sm:w-32 sm:h-32 border-4 border-primary/20">
          <AvatarImage src={profile.avatar_url || undefined} alt={displayName} />
          <AvatarFallback className="text-2xl sm:text-3xl font-display bg-primary/10 text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
            <h1 className="text-2xl font-display font-bold">{displayName}</h1>
            {isOwnProfile ? (
              <Button variant="outline" size="sm" className="btn-hover">
                <Settings className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            ) : (
              <Button
                variant={isFollowing ? 'outline' : 'default'}
                size="sm"
                className="btn-hover"
                onClick={handleFollow}
                disabled={followLoading}
              >
                {followLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isFollowing ? (
                  <>
                    <UserMinus className="w-4 h-4 mr-2" />
                    Unfollow
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Follow
                  </>
                )}
              </Button>
            )}
          </div>

          <p className="text-muted-foreground mb-3">@{profile.username}</p>

          {profile.bio && <p className="text-sm mb-4 max-w-md">{profile.bio}</p>}

          <div className="flex justify-center sm:justify-start gap-6 text-sm">
            <Link to={`/u/${profile.username}/following`} className="hover:text-primary transition-colors">
              <span className="font-semibold">{profile.following_count}</span>{' '}
              <span className="text-muted-foreground">Following</span>
            </Link>
            <Link to={`/u/${profile.username}/followers`} className="hover:text-primary transition-colors">
              <span className="font-semibold">{profile.follower_count}</span>{' '}
              <span className="text-muted-foreground">Followers</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Profile Tabs */}
      <Tabs defaultValue="tunes" className="w-full">
        <TabsList className="w-full justify-start border-b border-border rounded-none bg-transparent p-0 h-auto">
          <TabsTrigger
            value="tunes"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <Music className="w-4 h-4 mr-2" />
            Tunes
            {visibleTunes.length > 0 && (
              <span className="ml-1 text-xs text-muted-foreground">({visibleTunes.length})</span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="likes"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <Heart className="w-4 h-4 mr-2" />
            Likes
          </TabsTrigger>
          <TabsTrigger
            value="gear"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
          >
            <Headphones className="w-4 h-4 mr-2" />
            Gear
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tunes" className="mt-6">
          {tunesLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : visibleTunes.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTunes.map(tune => (
                <TuneCard key={tune.id} tune={tune} showOwner={false} />
              ))}
            </div>
          ) : (
            <Card className="glass-card">
              <CardContent className="py-12 text-center">
                <Music className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="font-display font-semibold mb-2">No tunes yet</h3>
                <p className="text-sm text-muted-foreground">
                  {isOwnProfile
                    ? "You haven't saved any EQ presets yet. Create one to see it here!"
                    : `@${profile.username} hasn't shared any tunes yet.`}
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="likes" className="mt-6">
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="font-display font-semibold mb-2">No likes yet</h3>
              <p className="text-sm text-muted-foreground">
                {isOwnProfile
                  ? "Like tunes from other users to see them here."
                  : `@${profile.username} hasn't liked any tunes yet.`}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gear" className="mt-6">
          <Card className="glass-card">
            <CardContent className="py-12 text-center">
              <Headphones className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="font-display font-semibold mb-2">No gear listed</h3>
              <p className="text-sm text-muted-foreground">
                {isOwnProfile
                  ? "Add your headphones and audio gear to your profile."
                  : `@${profile.username} hasn't added any gear yet.`}
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
