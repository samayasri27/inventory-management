
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useWarehouses } from '@/hooks/useWarehouses';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { useActivityLogs } from '@/hooks/useActivityLogs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Package, Clock } from 'lucide-react';

const WarehouseTransfers = () => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const { warehouses } = useWarehouses(currentGroupId || undefined);
  const { logActivity } = useActivityLogs();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    itemId: '',
    fromWarehouseId: '',
    toWarehouseId: '',
    quantity: '',
    reason: '',
  });

  // Fetch inventory items
  const { data: inventoryItems } = useQuery({
    queryKey: ['inventory-items-for-transfer', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('inventory_items')
        .select('id, name, current_stock, warehouse_id')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!currentGroupId,
  });

  // Fetch transfers
  const { data: transfers, isLoading } = useQuery({
    queryKey: ['warehouse-transfers', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('warehouse_transfers')
        .select(`
          *,
          from_warehouse:warehouses!warehouse_transfers_from_warehouse_id_fkey(name),
          to_warehouse:warehouses!warehouse_transfers_to_warehouse_id_fkey(name),
          item:inventory_items(name)
        `)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!currentGroupId,
  });

  const handleTransfer = async () => {
    if (!user || !currentGroupId || !formData.itemId || !formData.fromWarehouseId || 
        !formData.toWarehouseId || !formData.quantity) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const quantity = parseInt(formData.quantity);
    if (quantity <= 0) {
      toast({
        title: "Error",
        description: "Quantity must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Get current item details
      const item = inventoryItems?.find(i => i.id === formData.itemId);
      if (!item || item.current_stock < quantity) {
        throw new Error('Insufficient stock for transfer');
      }

      // Create transfer record
      const { error: transferError } = await supabase
        .from('warehouse_transfers')
        .insert({
          user_id: user.id,
          group_id: currentGroupId,
          item_id: formData.itemId,
          from_warehouse_id: formData.fromWarehouseId,
          to_warehouse_id: formData.toWarehouseId,
          quantity,
          reason: formData.reason || null,
        });

      if (transferError) throw transferError;

      // Update item warehouse if transferring all stock
      if (item.current_stock === quantity) {
        const { error: updateError } = await supabase
          .from('inventory_items')
          .update({ warehouse_id: formData.toWarehouseId })
          .eq('id', formData.itemId);

        if (updateError) throw updateError;
      }

      // Log activity
      const fromWarehouse = warehouses.find(w => w.id === formData.fromWarehouseId);
      const toWarehouse = warehouses.find(w => w.id === formData.toWarehouseId);
      
      logActivity({
        action_type: 'warehouse_transfer',
        description: `Transferred ${quantity} units of ${item.name} from ${fromWarehouse?.name} to ${toWarehouse?.name}`,
        entity_type: 'warehouse_transfer',
        entity_id: formData.itemId,
        group_id: currentGroupId,
        metadata: {
          from_warehouse: fromWarehouse?.name,
          to_warehouse: toWarehouse?.name,
          quantity,
          reason: formData.reason,
        },
      });

      toast({
        title: "Transfer completed",
        description: "Stock has been successfully transferred between warehouses",
      });

      setFormData({
        itemId: '',
        fromWarehouseId: '',
        toWarehouseId: '',
        quantity: '',
        reason: '',
      });
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['warehouse-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] });

    } catch (error: any) {
      toast({
        title: "Transfer failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const selectedItem = inventoryItems?.find(item => item.id === formData.itemId);
  const availableWarehouses = warehouses.filter(w => w.id !== formData.toWarehouseId);
  const targetWarehouses = warehouses.filter(w => w.id !== formData.fromWarehouseId);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <ArrowRight className="h-6 w-6 mr-2 text-blue-600" />
            Warehouse Transfers
          </h2>
          <p className="text-gray-600">Transfer inventory between warehouses</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <ArrowRight className="mr-2 h-4 w-4" />
              New Transfer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Transfer Inventory</DialogTitle>
              <DialogDescription>
                Move stock between warehouse locations
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="item">Item</Label>
                <Select value={formData.itemId} onValueChange={(value) => setFormData({ ...formData, itemId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select item to transfer" />
                  </SelectTrigger>
                  <SelectContent>
                    {inventoryItems?.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} (Stock: {item.current_stock})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fromWarehouse">From Warehouse</Label>
                <Select value={formData.fromWarehouseId} onValueChange={(value) => setFormData({ ...formData, fromWarehouseId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source warehouse" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableWarehouses.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="toWarehouse">To Warehouse</Label>
                <Select value={formData.toWarehouseId} onValueChange={(value) => setFormData({ ...formData, toWarehouseId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select destination warehouse" />
                  </SelectTrigger>
                  <SelectContent>
                    {targetWarehouses.map((warehouse) => (
                      <SelectItem key={warehouse.id} value={warehouse.id}>
                        {warehouse.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  max={selectedItem?.current_stock || 0}
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="Enter quantity to transfer"
                />
                {selectedItem && (
                  <p className="text-sm text-gray-500">
                    Available: {selectedItem.current_stock} units
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason (Optional)</Label>
                <Textarea
                  id="reason"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Enter reason for transfer"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleTransfer} disabled={loading}>
                {loading ? 'Transferring...' : 'Transfer'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Transfer History */}
      <Card>
        <CardHeader>
          <CardTitle>Transfer History</CardTitle>
          <CardDescription>Recent warehouse transfers</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center p-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : transfers && transfers.length > 0 ? (
            <div className="space-y-3">
              {transfers.map((transfer: any) => (
                <div key={transfer.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Package className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="font-medium">{transfer.item?.name}</p>
                      <p className="text-sm text-gray-500">
                        {transfer.from_warehouse?.name} → {transfer.to_warehouse?.name}
                      </p>
                      {transfer.reason && (
                        <p className="text-xs text-gray-400">{transfer.reason}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{transfer.quantity} units</p>
                    <p className="text-sm text-gray-500 flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {new Date(transfer.transfer_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-4">No transfers recorded yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default WarehouseTransfers;
