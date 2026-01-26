import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { UserPlus, UserMinus, Share2, Loader2, Check } from 'lucide-react';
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
    <header className="py-10 md:py-14 border-b border-border/30">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8">
        {/* Avatar - Instagram style with gradient ring */}
        <div className="relative">
          <div className="absolute -inset-1 bg-gradient-to-tr from-primary/50 via-primary/20 to-transparent rounded-full opacity-60" />
          <Avatar className="relative w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-36 ring-4 ring-background">
            <AvatarImage src={profile.avatar_url || undefined} alt={displayName} />
            <AvatarFallback className="text-xl sm:text-3xl md:text-4xl font-display bg-secondary text-muted-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
        </div>

        {/* Info */}
        <div className="flex-1 text-center sm:text-left space-y-5">
          {/* Username row with actions */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-2">
              <h1 className="text-xl md:text-2xl font-display font-semibold tracking-tight">
                {displayName}
              </h1>
            </div>
            
            <div className="flex items-center gap-2">
              {isOwnProfile ? (
                <>
                  <Button variant="outline" size="sm">
                    Edit Profile
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleShare}
                    className="h-8 w-8"
                  >
                    {shareCopied ? (
                      <Check className="w-4 h-4 text-success" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant={isFollowing ? 'outline' : 'default'}
                    size="sm"
                    onClick={onFollow}
                    disabled={followLoading}
                    className="min-w-[90px]"
                  >
                    {followLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserMinus className="w-3.5 h-3.5 mr-1.5" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                        Follow
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={handleShare}
                    className="h-8 w-8"
                  >
                    {shareCopied ? (
                      <Check className="w-4 h-4 text-success" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Handle */}
          <p className="text-muted-foreground text-sm">@{profile.username}</p>

          {/* Stats row - Instagram style */}
          <div className="flex justify-center sm:justify-start gap-8">
            <div className="text-center sm:text-left">
              <span className="font-semibold text-foreground text-lg">{tuneCount}</span>
              <span className="text-muted-foreground text-sm ml-1.5">tunes</span>
            </div>
            <div className="text-center sm:text-left">
              <span className="font-semibold text-foreground text-lg">{profile.follower_count}</span>
              <span className="text-muted-foreground text-sm ml-1.5">followers</span>
            </div>
            <div className="text-center sm:text-left">
              <span className="font-semibold text-foreground text-lg">{profile.following_count}</span>
              <span className="text-muted-foreground text-sm ml-1.5">following</span>
            </div>
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="text-sm text-foreground max-w-md leading-relaxed">
              {profile.bio}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}
