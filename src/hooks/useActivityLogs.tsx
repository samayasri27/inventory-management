
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface ActivityLog {
  id: string;
  user_id: string;
  group_id: string | null;
  action_type: string;
  description: string;
  entity_type: string | null;
  entity_id: string | null;
  metadata: any;
  created_at: string;
}

export const useActivityLogs = (groupId?: string) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: activityLogs, isLoading } = useQuery({
    queryKey: ['activity-logs', user?.id, groupId],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', user.id);
      
      if (groupId) {
        query = query.eq('group_id', groupId);
      }
      
      const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data as ActivityLog[];
    },
    enabled: !!user,
  });

  const logActivityMutation = useMutation({
    mutationFn: async (activity: {
      action_type: string;
      description: string;
      entity_type?: string;
      entity_id?: string;
      metadata?: any;
      group_id?: string;
    }) => {
      if (!user) throw new Error('User not authenticated');
      const { error } = await supabase
        .from('activity_logs')
        .insert([{ ...activity, user_id: user.id }]);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
    },
  });

  return {
    activityLogs: activityLogs || [],
    isLoading,
    logActivity: logActivityMutation.mutate,
    isLogging: logActivityMutation.isPending,
  };
};
