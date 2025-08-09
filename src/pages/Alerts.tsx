
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import DashboardNav from '@/components/DashboardNav';
import GroupSelector from '@/components/GroupSelector';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, Package, Plus } from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;
  current_stock: number;
  minimum_stock: number;
  unit_price: number;
  category: string;
  description: string;
  sku: string;
  unit_of_measure: string;
  group_id: string;
}

const Alerts = () => {
  const { user, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { currentGroupId } = useInventoryGroups();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isRestockDialogOpen, setIsRestockDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [restockQuantity, setRestockQuantity] = useState(0);

  const { data: lowStockItems, isLoading } = useQuery({
    queryKey: ['low-stock-items', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('current_stock', { ascending: true });
      
      if (error) throw error;
      
      // Filter items where current_stock <= minimum_stock
      return (data as InventoryItem[]).filter(item => item.current_stock <= item.minimum_stock);
    },
    enabled: !!user && !!currentGroupId,
  });

  const restockMutation = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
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
      const { data, error } = await supabase
        .from('inventory_items')
        .update({ 
          current_stock: currentItem.current_stock + quantity,
          updated_at: new Date().toISOString()
        })
        .eq('id', itemId)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .select();
      
      if (error) throw error;
      
      // Log stock movement
      await supabase
        .from('stock_movements')
        .insert([{
          user_id: user.id,
          item_id: itemId,
          group_id: currentGroupId,
          movement_type: 'purchase',
          quantity: quantity,
          notes: 'Restocked via alerts page'
        }]);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['low-stock-items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] });
      setIsRestockDialogOpen(false);
      setSelectedItem(null);
      setRestockQuantity(0);
      toast({
        title: "Item restocked successfully",
        description: "Stock levels have been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error restocking item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRestock = (item: InventoryItem) => {
    setSelectedItem(item);
    setRestockQuantity(item.minimum_stock - item.current_stock + 10); // Suggest restocking to min + 10
    setIsRestockDialogOpen(true);
  };

  const confirmRestock = () => {
    if (selectedItem && restockQuantity > 0) {
      restockMutation.mutate({ itemId: selectedItem.id, quantity: restockQuantity });
    }
  };

  const getAlertSeverity = (item: InventoryItem) => {
    const stockPercentage = (item.current_stock / item.minimum_stock) * 100;
    if (stockPercentage === 0) return 'critical';
    if (stockPercentage <= 50) return 'high';
    return 'medium';
  };

  const getAlertBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive" className="bg-red-600">Critical</Badge>;
      case 'high':
        return <Badge variant="destructive" className="bg-orange-600">High</Badge>;
      case 'medium':
        return <Badge variant="destructive" className="bg-yellow-600">Medium</Badge>;
      default:
        return <Badge variant="secondary">Low</Badge>;
    }
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNav profile={profile} onSignOut={signOut} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Stock Alerts</h1>
            <p className="text-gray-600 mt-2">
              Items that are running low on stock and need attention
            </p>
          </div>
          <GroupSelector />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : lowStockItems && lowStockItems.length > 0 ? (
          <div className="space-y-4">
            {lowStockItems.map((item) => {
              const severity = getAlertSeverity(item);
              return (
                <Card key={item.id} className={`border-l-4 ${
                  severity === 'critical' ? 'border-l-red-600' :
                  severity === 'high' ? 'border-l-orange-600' :
                  'border-l-yellow-600'
                }`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-3">
                        <AlertTriangle className={`h-6 w-6 ${
                          severity === 'critical' ? 'text-red-600' :
                          severity === 'high' ? 'text-orange-600' :
                          'text-yellow-600'
                        }`} />
                        <div>
                          <CardTitle className="text-lg">{item.name}</CardTitle>
                          {item.sku && (
                            <CardDescription>SKU: {item.sku}</CardDescription>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getAlertBadge(severity)}
                        <Button onClick={() => handleRestock(item)}>
                          <Plus className="mr-2 h-4 w-4" />
                          Restock
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Current Stock</p>
                        <p className="text-lg font-semibold text-red-600">{item.current_stock}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Minimum Stock</p>
                        <p className="text-lg font-semibold">{item.minimum_stock}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Shortage</p>
                        <p className="text-lg font-semibold text-red-600">
                          {Math.max(0, item.minimum_stock - item.current_stock)}
                        </p>
                      </div>
                      {item.category && (
                        <div>
                          <p className="text-sm text-gray-600">Category</p>
                          <Badge variant="outline">{item.category}</Badge>
                        </div>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-sm text-gray-600 mt-3">{item.description}</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center p-8">
              <Package className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">All good!</h3>
              <p className="text-gray-600">
                No items are currently running low on stock.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Restock Dialog */}
        <Dialog open={isRestockDialogOpen} onOpenChange={setIsRestockDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Restock Item</DialogTitle>
              <DialogDescription>
                Add stock to {selectedItem?.name}
              </DialogDescription>
            </DialogHeader>
            
            {selectedItem && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Current Stock:</p>
                    <p className="font-semibold">{selectedItem.current_stock}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Minimum Stock:</p>
                    <p className="font-semibold">{selectedItem.minimum_stock}</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="restock-quantity">Quantity to Add</Label>
                  <Input
                    id="restock-quantity"
                    type="number"
                    value={restockQuantity}
                    onChange={(e) => setRestockQuantity(parseInt(e.target.value) || 0)}
                    min="1"
                  />
                </div>
                
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-sm text-gray-600">After restocking:</p>
                  <p className="font-semibold">
                    New stock level: {selectedItem.current_stock + restockQuantity}
                  </p>
                </div>
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRestockDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={confirmRestock}
                disabled={restockQuantity <= 0}
              >
                Confirm Restock
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default Alerts;
