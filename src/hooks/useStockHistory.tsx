import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface StockHistoryEntry {
  id: string;
  item_id: string;
  user_id: string;
  group_id: string | null;
  previous_stock: number;
  new_stock: number;
  change_type: string;
  reason: string | null;
  created_at: string;
}

export const useStockHistory = (itemId?: string) => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: stockHistory, isLoading } = useQuery({
    queryKey: ['stock-history', user?.id, currentGroupId, itemId],
    queryFn: async () => {
      if (!user || !currentGroupId || !itemId) return [];
      
      console.log('Fetching stock history for:', { userId: user.id, groupId: currentGroupId, itemId });
      
      const { data, error } = await supabase
        .from('stock_history')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .eq('item_id', itemId)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) {
        console.error('Error fetching stock history:', JSON.stringify(error, null, 2));
        throw error;
      }
      
      console.log('Stock history data:', data);
      return data as StockHistoryEntry[];
    },
    enabled: !!user && !!currentGroupId && !!itemId,
  });

  const recordStockChangeMutation = useMutation({
    mutationFn: async (change: {
      item_id: string;
      previous_stock: number;
      new_stock: number;
      change_type: string;
      reason?: string;
      group_id?: string;
    }) => {
      if (!user) throw new Error('User not authenticated');
      
      const changeWithDefaults = {
        ...change,
        user_id: user.id,
        group_id: change.group_id || currentGroupId,
      };
      
      console.log('Recording stock change:', changeWithDefaults);
      
      const { error } = await supabase
        .from('stock_history')
        .insert([changeWithDefaults]);
      
      if (error) {
        console.error('Error recording stock change:', JSON.stringify(error, null, 2));
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-history'] });
    },
  });

  const rollbackStockMutation = useMutation({
    mutationFn: async ({ itemId, targetStock, reason }: { itemId: string; targetStock: number; reason: string }) => {
      if (!user || !currentGroupId) throw new Error('User not authenticated or no group selected');
      
      // Get current stock
      const { data: currentItem, error: fetchError } = await supabase
        .from('inventory_items')
        .select('current_stock')
        .eq('id', itemId)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .single();
      
      if (fetchError) throw fetchError;
      
      // Update stock
      const { error: updateError } = await supabase
        .from('inventory_items')
        .update({ current_stock: targetStock })
        .eq('id', itemId)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (updateError) throw updateError;
      
      // Record the rollback in history
      await recordStockChangeMutation.mutateAsync({
        item_id: itemId,
        previous_stock: currentItem.current_stock,
        new_stock: targetStock,
        change_type: 'rollback',
        reason,
        group_id: currentGroupId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] });
      queryClient.invalidateQueries({ queryKey: ['stock-history'] });
      toast({
        title: "Stock rolled back successfully",
        description: "Item stock has been restored to the selected state.",
      });
    },
    onError: (error) => {
      toast({
        title: "Rollback failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    stockHistory: stockHistory || [],
    isLoading,
    recordStockChange: recordStockChangeMutation.mutate,
    rollbackStock: rollbackStockMutation.mutate,
    isRollingBack: rollbackStockMutation.isPending,
  };
};
