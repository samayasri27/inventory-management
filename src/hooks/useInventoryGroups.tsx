import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { mockInventoryGroups } from '@/utils/mockData';
import { DEMO_GROUP_ID, showDemoModeToast } from '@/utils/demoMode';

interface InventoryGroup {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export const useInventoryGroups = () => {
  const { user, isDemoMode } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentGroupId, setCurrentGroupId] = useState<string | null>(null);

  const { data: groups, isLoading } = useQuery({
    queryKey: ['inventory-groups', user?.id, isDemoMode],
    queryFn: async () => {
      if (!user) return [];

      // Return mock data in demo mode
      if (isDemoMode) {
        return mockInventoryGroups as InventoryGroup[];
      }

      const { data, error } = await supabase
        .from('inventory_groups')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data as InventoryGroup[];
    },
    enabled: !!user,
  });

  // Set current group to default when groups are loaded
  useEffect(() => {
    if (isDemoMode && !currentGroupId) {
      setCurrentGroupId(DEMO_GROUP_ID);
    } else if (groups && groups.length > 0 && !currentGroupId) {
      const defaultGroup = groups.find(g => g.is_default) || groups[0];
      setCurrentGroupId(defaultGroup.id);
    }
  }, [groups, currentGroupId, isDemoMode]);

  const createGroupMutation = useMutation({
    mutationFn: async (newGroup: { name: string; description?: string }) => {
      if (!user) throw new Error('User not authenticated');

      if (isDemoMode) {
        showDemoModeToast(toast, 'Creating groups');
        throw new Error('Creating groups is disabled in demo mode');
      }

      const { data, error } = await supabase
        .from('inventory_groups')
        .insert([{ ...newGroup, user_id: user.id }])
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-groups'] });
      toast({
        title: "Group created successfully",
        description: "Your new inventory group has been created.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error creating group",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateGroupMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<InventoryGroup> }) => {
      if (isDemoMode) {
        showDemoModeToast(toast, 'Updating groups');
        throw new Error('Updating groups is disabled in demo mode');
      }

      const { data, error } = await supabase
        .from('inventory_groups')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user?.id)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-groups'] });
      toast({
        title: "Group updated successfully",
        description: "Your inventory group has been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating group",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: async (id: string) => {
      if (isDemoMode) {
        showDemoModeToast(toast, 'Deleting groups');
        throw new Error('Deleting groups is disabled in demo mode');
      }

      const { error } = await supabase
        .from('inventory_groups')
        .delete()
        .eq('id', id)
        .eq('user_id', user?.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-groups'] });
      toast({
        title: "Group deleted successfully",
        description: "Your inventory group has been deleted.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error deleting group",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const currentGroup = groups?.find(g => g.id === currentGroupId);

  return {
    groups: groups || [],
    currentGroup,
    currentGroupId,
    setCurrentGroupId,
    isLoading,
    createGroup: createGroupMutation.mutate,
    updateGroup: updateGroupMutation.mutate,
    deleteGroup: deleteGroupMutation.mutate,
    isCreating: createGroupMutation.isPending,
    isUpdating: updateGroupMutation.isPending,
    isDeleting: deleteGroupMutation.isPending,
  };
};
