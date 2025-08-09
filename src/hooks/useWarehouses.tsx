
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface Warehouse {
  id: string;
  user_id: string;
  group_id: string | null;
  name: string;
  address: string | null;
  description: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export const useWarehouses = (groupId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: warehouses, isLoading } = useQuery({
    queryKey: ['warehouses', user?.id, groupId],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('warehouses')
        .select('*')
        .eq('user_id', user.id);
      
      if (groupId) {
        query = query.eq('group_id', groupId);
      }
      
      const { data, error } = await query.order('is_default', { ascending: false });
      
      if (error) throw error;
      return data as Warehouse[];
    },
    enabled: !!user,
  });

  const createWarehouseMutation = useMutation({
    mutationFn: async (newWarehouse: { name: string; address?: string; description?: string; group_id?: string }) => {
      if (!user) throw new Error('User not authenticated');
      const { data, error } = await supabase
        .from('warehouses')
        .insert([{ ...newWarehouse, user_id: user.id }])
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast({
        title: "Warehouse created successfully",
        description: "Your new warehouse has been created.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error creating warehouse",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateWarehouseMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Warehouse> }) => {
      const { data, error } = await supabase
        .from('warehouses')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user?.id)
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast({
        title: "Warehouse updated successfully",
        description: "Your warehouse has been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating warehouse",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteWarehouseMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('warehouses')
        .delete()
        .eq('id', id)
        .eq('user_id', user?.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast({
        title: "Warehouse deleted successfully",
        description: "Your warehouse has been deleted.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error deleting warehouse",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    warehouses: warehouses || [],
    isLoading,
    createWarehouse: createWarehouseMutation.mutate,
    updateWarehouse: updateWarehouseMutation.mutate,
    deleteWarehouse: deleteWarehouseMutation.mutate,
    isCreating: createWarehouseMutation.isPending,
    isUpdating: updateWarehouseMutation.isPending,
    isDeleting: deleteWarehouseMutation.isPending,
  };
};
