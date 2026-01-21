import { useState, useEffect, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

export interface Profile {
  id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  needsUsername: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    profile: null,
    loading: true,
    needsUsername: false,
  });

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        logger.error('fetchProfile', error);
        return null;
      }

      return data as Profile | null;
    } catch (error) {
      logger.error('fetchProfile', error);
      return null;
    }
  }, []);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setState(prev => ({
          ...prev,
          session,
          user: session?.user ?? null,
        }));
        
        // Defer profile check with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id).then(profile => {
              setState(prev => ({
                ...prev,
                profile,
                needsUsername: !profile,
                loading: false,
              }));
            });
          }, 0);
        } else {
          setState(prev => ({
            ...prev,
            profile: null,
            needsUsername: false,
            loading: false,
          }));
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setState(prev => ({
        ...prev,
        session,
        user: session?.user ?? null,
      }));
      
      if (session?.user) {
        fetchProfile(session.user.id).then(profile => {
          setState(prev => ({
            ...prev,
            profile,
            needsUsername: !profile,
            loading: false,
          }));
        });
      } else {
        setState(prev => ({ ...prev, loading: false }));
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });
    return { error };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
    return { error };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setState({
        user: null,
        session: null,
        profile: null,
        loading: false,
        needsUsername: false,
      });
    }
    return { error };
  };

  const createProfile = async (username: string, displayName?: string) => {
    if (!state.user) {
      return { error: new Error('Not authenticated') };
    }

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        user_id: state.user.id,
        username: username.toLowerCase().trim(),
        display_name: displayName?.trim() || null,
      })
      .select()
      .single();

    if (!error && data) {
      setState(prev => ({
        ...prev,
        profile: data as Profile,
        needsUsername: false,
      }));
    }

    return { error, data };
  };

  const updateProfile = async (updates: Partial<Pick<Profile, 'display_name' | 'bio' | 'avatar_url'>>) => {
    if (!state.profile) {
      return { error: new Error('No profile found') };
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', state.profile.id)
      .select()
      .single();

    if (!error && data) {
      setState(prev => ({
        ...prev,
        profile: data as Profile,
      }));
    }

    return { error, data };
  };

  const checkUsernameAvailable = async (username: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username.toLowerCase().trim())
      .maybeSingle();

    if (error) {
      return { available: false, error };
    }

    return { available: !data, error: null };
  };

  const refreshProfile = useCallback(async () => {
    if (state.user) {
      const profile = await fetchProfile(state.user.id);
      setState(prev => ({
        ...prev,
        profile,
        needsUsername: !profile,
      }));
    }
  }, [state.user, fetchProfile]);

  return {
    ...state,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    createProfile,
    updateProfile,
    checkUsernameAvailable,
    refreshProfile,
  };
}
