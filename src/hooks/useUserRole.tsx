import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

type UserRole = 'admin' | 'owner' | 'manager' | 'employee' | 'viewer';

export const useUserRole = () => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();

  const { data: role, isLoading } = useQuery({
    queryKey: ['user-role', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return 'admin' as UserRole;
      
      const { data, error } = await supabase.rpc('get_user_role', {
        _user_id: user.id,
        _group_id: currentGroupId,
      });
      
      if (error) {
        console.error('Error fetching user role:', JSON.stringify(error, null, 2));
        return 'admin' as UserRole;
      }
      
      return (data || 'admin') as UserRole;
    },
    enabled: !!user && !!currentGroupId,
  });

  const canViewPricing = role === 'admin' || role === 'owner' || role === 'manager';
  const canViewQRCode = role === 'admin' || role === 'owner' || role === 'manager';
  const canManageItems = role === 'admin' || role === 'owner' || role === 'manager';

  return {
    role: role || 'admin',
    isLoading,
    canViewPricing,
    canViewQRCode,
    canManageItems,
  };
};
