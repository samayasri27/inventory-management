
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export const useItemBookmarks = () => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bookmarks, isLoading } = useQuery({
    queryKey: ['item-bookmarks', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      
      const { data, error } = await supabase
        .from('user_item_bookmarks')
        .select('item_id')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (error) throw error;
      return data?.map(b => b.item_id) || [];
    },
    enabled: !!user && !!currentGroupId,
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: async ({ itemId, isBookmarked }: { itemId: string; isBookmarked: boolean }) => {
      if (!user || !currentGroupId) throw new Error('User not authenticated');
      
      if (isBookmarked) {
        const { error } = await supabase
          .from('user_item_bookmarks')
          .delete()
          .eq('user_id', user.id)
          .eq('item_id', itemId)
          .eq('group_id', currentGroupId);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_item_bookmarks')
          .insert([{
            user_id: user.id,
            item_id: itemId,
            group_id: currentGroupId,
          }]);
        
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['item-bookmarks'] });
    },
    onError: (error) => {
      toast({
        title: "Error updating bookmark",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const isBookmarked = (itemId: string) => bookmarks?.includes(itemId) || false;
  
  const toggleBookmark = (itemId: string) => {
    const currentlyBookmarked = isBookmarked(itemId);
    toggleBookmarkMutation.mutate({ itemId, isBookmarked: currentlyBookmarked });
  };

  return {
    bookmarks: bookmarks || [],
    isLoading,
    isBookmarked,
    toggleBookmark,
    isToggling: toggleBookmarkMutation.isPending,
  };
};
