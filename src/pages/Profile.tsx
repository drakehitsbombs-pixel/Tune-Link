import { useParams, Link } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useProfile, useFollowStatus } from '@/hooks/useProfile';
import { useUserTunes } from '@/hooks/useTunes';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileTabs } from '@/components/profile/ProfileTabs';
import { ProfileHeaderSkeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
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

  // Loading state with skeleton
  if (loading) {
    return (
      <div className="container max-w-4xl">
        <ProfileHeaderSkeleton />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container max-w-2xl py-20 text-center">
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

  return (
    <div className="container max-w-4xl">
      <ProfileHeader
        profile={profile}
        tuneCount={visibleTunes.length}
        isOwnProfile={isOwnProfile}
        isFollowing={isFollowing}
        followLoading={followLoading}
        onFollow={handleFollow}
      />

      <ProfileTabs
        tunes={visibleTunes}
        tunesLoading={tunesLoading}
        isOwner={isOwnProfile}
        username={profile.username}
      />
    </div>
  );
}
