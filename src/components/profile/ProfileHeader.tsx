import { Link } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { UserPlus, UserMinus, Share2, Settings, Loader2, Check } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface ProfileHeaderProps {
  profile: {
    id: string;
    username: string;
    display_name: string | null;
    bio: string | null;
    avatar_url: string | null;
    follower_count: number;
    following_count: number;
  };
  tuneCount: number;
  isOwnProfile: boolean;
  isFollowing: boolean;
  followLoading: boolean;
  onFollow: () => void;
}

export function ProfileHeader({
  profile,
  tuneCount,
  isOwnProfile,
  isFollowing,
  followLoading,
  onFollow,
}: ProfileHeaderProps) {
  const [shareCopied, setShareCopied] = useState(false);

  const displayName = profile.display_name || profile.username;
  const initials = displayName.slice(0, 2).toUpperCase();

  const handleShare = async () => {
    const url = `${window.location.origin}/u/${profile.username}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      toast.success('Profile link copied!');
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      toast.error('Failed to copy link');
    }
  };

  return (
    <header className="py-8 md:py-12">
      <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10">
        {/* Avatar */}
        <Avatar className="w-24 h-24 md:w-36 md:h-36 ring-2 ring-border ring-offset-2 ring-offset-background">
          <AvatarImage src={profile.avatar_url || undefined} alt={displayName} />
          <AvatarFallback className="text-2xl md:text-4xl font-display bg-secondary text-secondary-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>

        {/* Info */}
        <div className="flex-1 text-center md:text-left space-y-4">
          {/* Username row */}
          <div className="flex flex-col md:flex-row items-center gap-3 md:gap-4">
            <h1 className="text-xl md:text-2xl font-display font-semibold tracking-tight">
              {displayName}
            </h1>
            
            <div className="flex items-center gap-2">
              {isOwnProfile ? (
                <>
                  <Button variant="secondary" size="sm" className="rounded-xl">
                    <Settings className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-xl" onClick={handleShare}>
                    {shareCopied ? (
                      <Check className="w-4 h-4 text-green-500" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant={isFollowing ? 'secondary' : 'default'}
                    size="sm"
                    className="rounded-xl min-w-[100px]"
                    onClick={onFollow}
                    disabled={followLoading}
                  >
                    {followLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserMinus className="w-4 h-4 mr-2" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4 mr-2" />
                        Follow
                      </>
                    )}
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-xl" onClick={handleShare}>
                    {shareCopied ? (
                      <Check className="w-4 h-4 text-green-500" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Username handle */}
          <p className="text-muted-foreground text-sm">@{profile.username}</p>

          {/* Stats row */}
          <div className="flex justify-center md:justify-start gap-6 text-sm">
            <div className="text-center md:text-left">
              <span className="font-semibold text-foreground">{tuneCount}</span>
              <span className="text-muted-foreground ml-1">tunes</span>
            </div>
            <Link
              to={`/u/${profile.username}/followers`}
              className="text-center md:text-left hover:text-foreground transition-colors"
            >
              <span className="font-semibold text-foreground">{profile.follower_count}</span>
              <span className="text-muted-foreground ml-1">followers</span>
            </Link>
            <Link
              to={`/u/${profile.username}/following`}
              className="text-center md:text-left hover:text-foreground transition-colors"
            >
              <span className="font-semibold text-foreground">{profile.following_count}</span>
              <span className="text-muted-foreground ml-1">following</span>
            </Link>
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="text-sm max-w-md leading-relaxed">{profile.bio}</p>
          )}
        </div>
      </div>
    </header>
  );
}
