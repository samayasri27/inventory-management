import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { mockProfile } from '@/utils/mockData';

interface Profile {
  id: string;
  user_type: 'individual' | 'business';
  full_name: string | null;
  company_name: string | null;
  created_at: string;
  updated_at: string;
}

export const useProfile = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const { user, isDemoMode } = useAuth();

  useEffect(() => {
    if (user) {
      fetchProfile();
    } else {
      setProfile(null);
      setLoading(false);
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    // Return mock profile in demo mode
    if (isDemoMode) {
      const typedProfile: Profile = {
        ...mockProfile,
        user_type: mockProfile.user_type as 'individual' | 'business'
      };
      setProfile(typedProfile);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('Error fetching profile:', JSON.stringify(error, null, 2));
      } else {
        // Type cast the user_type to ensure it matches our interface
        const typedProfile: Profile = {
          ...data,
          user_type: data.user_type as 'individual' | 'business'
        };
        setProfile(typedProfile);
      }
    } catch (error) {
      console.error('Error in fetchProfile:', error instanceof Error ? error.message : JSON.stringify(error));
    }

    setLoading(false);
  };

  return { profile, loading, refetch: fetchProfile };
};
