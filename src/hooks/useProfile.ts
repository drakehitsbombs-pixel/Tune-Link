import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { Profile } from '@/hooks/useAuth';

interface ProfileWithStats extends Profile {
  follower_count: number;
  following_count: number;
}

export function useProfile(username: string | undefined) {
  const [profile, setProfile] = useState<ProfileWithStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!username) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username.toLowerCase())
        .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (!profileData) {
        setError('Profile not found');
        setProfile(null);
        setLoading(false);
        return;
      }

      // Fetch follower count
      const { count: followerCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', profileData.id);

      // Fetch following count
      const { count: followingCount } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', profileData.id);

      setProfile({
        ...profileData,
        follower_count: followerCount || 0,
        following_count: followingCount || 0,
      });
    } catch (err) {
      logger.error('useProfile.fetchProfile', err);
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return { profile, loading, error, refetch: fetchProfile };
}

export function useFollowStatus(targetProfileId: string | undefined, currentProfileId: string | undefined) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkFollowStatus = async () => {
      if (!targetProfileId || !currentProfileId || targetProfileId === currentProfileId) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', currentProfileId)
          .eq('following_id', targetProfileId)
          .maybeSingle();

        setIsFollowing(!!data);
      } catch (err) {
        logger.error('useFollowStatus', err);
      } finally {
        setLoading(false);
      }
    };

    checkFollowStatus();
  }, [targetProfileId, currentProfileId]);

  const follow = async () => {
    if (!targetProfileId || !currentProfileId) return { error: new Error('Not authenticated') };

    const { error } = await supabase
      .from('follows')
      .insert({
        follower_id: currentProfileId,
        following_id: targetProfileId,
      });

    if (!error) {
      setIsFollowing(true);
    }

    return { error };
  };

  const unfollow = async () => {
    if (!targetProfileId || !currentProfileId) return { error: new Error('Not authenticated') };

    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', currentProfileId)
      .eq('following_id', targetProfileId);

    if (!error) {
      setIsFollowing(false);
    }

    return { error };
  };

  return { isFollowing, loading, follow, unfollow };
}

export function useFollowing(profileId: string | undefined) {
  const [following, setFollowing] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFollowing = async () => {
      if (!profileId) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('follows')
          .select(`
            following:profiles!follows_following_id_fkey (
              id,
              user_id,
              username,
              display_name,
              bio,
              avatar_url,
              created_at,
              updated_at
            )
          `)
          .eq('follower_id', profileId);

        if (error) throw error;

        const profiles = data?.map(item => item.following).filter(Boolean) as Profile[];
        setFollowing(profiles || []);
      } catch (err) {
        logger.error('useFollowing', err);
      } finally {
        setLoading(false);
      }
    };

    fetchFollowing();
  }, [profileId]);

  return { following, loading };
}

export function useFollowers(profileId: string | undefined) {
  const [followers, setFollowers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFollowers = async () => {
      if (!profileId) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('follows')
          .select(`
            follower:profiles!follows_follower_id_fkey (
              id,
              user_id,
              username,
              display_name,
              bio,
              avatar_url,
              created_at,
              updated_at
            )
          `)
          .eq('following_id', profileId);

        if (error) throw error;

        const profiles = data?.map(item => item.follower).filter(Boolean) as Profile[];
        setFollowers(profiles || []);
      } catch (err) {
        logger.error('useFollowers', err);
      } finally {
        setLoading(false);
      }
    };

    fetchFollowers();
  }, [profileId]);

  return { followers, loading };
}
