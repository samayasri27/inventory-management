import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Minus, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { supabase } from '@/integrations/supabase/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface StockOperationsProps {
  itemId: string;
  itemName: string;
  currentStock: number;
  item?: any;
  onStockUpdate?: () => void;
}

const StockOperations = ({ itemId, itemName, currentStock, item, onStockUpdate }: StockOperationsProps) => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isInDialogOpen, setIsInDialogOpen] = useState(false);
  const [isOutDialogOpen, setIsOutDialogOpen] = useState(false);
  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  
  const [stockInData, setStockInData] = useState({
    quantity: 0,
    unit_price: 0,
    notes: '',
    movement_type: 'in'
  });
  
  const [stockOutData, setStockOutData] = useState({
    quantity: 0,
    notes: '',
    movement_type: 'out',
    reason: 'sale'
  });
  
  const [adjustmentData, setAdjustmentData] = useState({
    quantity: 0,
    notes: '',
    movement_type: 'adjustment',
    reason: 'correction'
  });

  const stockMovementMutation = useMutation({
    mutationFn: async (movementData: any) => {
      if (!user || !currentGroupId) throw new Error('User not authenticated or no group selected');
      
      // Create stock movement record
      const { error: movementError } = await supabase
        .from('stock_movements')
        .insert([{
          item_id: itemId,
          user_id: user.id,
          group_id: currentGroupId,
          movement_type: movementData.movement_type,
          quantity: movementData.quantity,
          unit_price: movementData.unit_price || null,
          notes: movementData.notes || null
        }]);
      
      if (movementError) throw movementError;
      
      // Update item stock
      let newStock = currentStock;
      if (movementData.movement_type === 'in' || movementData.movement_type === 'purchase') {
        newStock += movementData.quantity;
      } else if (movementData.movement_type === 'out' || movementData.movement_type === 'sale') {
        newStock -= movementData.quantity;
      } else if (movementData.movement_type === 'adjustment') {
        newStock = movementData.quantity; // For adjustments, quantity is the new total
      }
      
      const { error: updateError } = await supabase
        .from('inventory_items')
        .update({ current_stock: Math.max(0, newStock) })
        .eq('id', itemId)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (updateError) throw updateError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      setIsInDialogOpen(false);
      setIsOutDialogOpen(false);
      setIsAdjustDialogOpen(false);
      resetForms();
      if (onStockUpdate) onStockUpdate();
      toast({
        title: "Stock updated successfully",
        description: "The stock movement has been recorded.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating stock",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForms = () => {
    setStockInData({ quantity: 0, unit_price: 0, notes: '', movement_type: 'in' });
    setStockOutData({ quantity: 0, notes: '', movement_type: 'out', reason: 'sale' });
    setAdjustmentData({ quantity: currentStock, notes: '', movement_type: 'adjustment', reason: 'correction' });
  };

  const handleStockIn = () => {
    if (stockInData.quantity <= 0) {
      toast({
        title: "Invalid quantity",
        description: "Please enter a valid quantity greater than 0.",
        variant: "destructive",
      });
      return;
    }
    stockMovementMutation.mutate(stockInData);
  };

  const handleStockOut = () => {
    if (stockOutData.quantity <= 0) {
      toast({
        title: "Invalid quantity",
        description: "Please enter a valid quantity greater than 0.",
        variant: "destructive",
      });
      return;
    }
    if (stockOutData.quantity > currentStock) {
      toast({
        title: "Insufficient stock",
        description: "Cannot remove more stock than currently available.",
        variant: "destructive",
      });
      return;
    }
    stockMovementMutation.mutate({
      ...stockOutData,
      movement_type: stockOutData.reason === 'damage' || stockOutData.reason === 'loss' ? stockOutData.reason : 'out'
    });
  };

  const handleAdjustment = () => {
    if (adjustmentData.quantity < 0) {
      toast({
        title: "Invalid quantity",
        description: "Stock quantity cannot be negative.",
        variant: "destructive",
      });
      return;
    }
    stockMovementMutation.mutate(adjustmentData);
  };

  return (
    <div className="flex space-x-2">
      {/* Stock In Dialog */}
      <Dialog open={isInDialogOpen} onOpenChange={setIsInDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="text-green-600 border-green-200 hover:bg-green-50 transition-colors">
            <Plus className="h-4 w-4 mr-1" />
            Stock In
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Stock - {itemName}</DialogTitle>
            <DialogDescription>
              Record incoming stock for this item
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="in-quantity">Quantity to Add</Label>
              <Input
                id="in-quantity"
                type="number"
                min="1"
                value={stockInData.quantity}
                onChange={(e) => setStockInData({ ...stockInData, quantity: parseInt(e.target.value) || 0 })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="in-price">Unit Price (Optional)</Label>
              <Input
                id="in-price"
                type="number"
                step="0.01"
                min="0"
                value={stockInData.unit_price}
                onChange={(e) => setStockInData({ ...stockInData, unit_price: parseFloat(e.target.value) || 0 })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="in-notes">Notes (Optional)</Label>
              <Textarea
                id="in-notes"
                placeholder="Purchase order, supplier, etc."
                value={stockInData.notes}
                onChange={(e) => setStockInData({ ...stockInData, notes: e.target.value })}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleStockIn} className="bg-green-600 hover:bg-green-700">
              Add Stock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stock Out Dialog */}
      <Dialog open={isOutDialogOpen} onOpenChange={setIsOutDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50 transition-colors">
            <Minus className="h-4 w-4 mr-1" />
            Stock Out
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Stock - {itemName}</DialogTitle>
            <DialogDescription>
              Record outgoing stock for this item (Current: {currentStock})
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="out-quantity">Quantity to Remove</Label>
              <Input
                id="out-quantity"
                type="number"
                min="1"
                max={currentStock}
                value={stockOutData.quantity}
                onChange={(e) => setStockOutData({ ...stockOutData, quantity: parseInt(e.target.value) || 0 })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="out-reason">Reason</Label>
              <Select value={stockOutData.reason} onValueChange={(value) => setStockOutData({ ...stockOutData, reason: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sale">Sale/Used</SelectItem>
                  <SelectItem value="damage">Damaged</SelectItem>
                  <SelectItem value="loss">Lost/Stolen</SelectItem>
                  <SelectItem value="return">Return</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="out-notes">Notes (Optional)</Label>
              <Textarea
                id="out-notes"
                placeholder="Customer, reason for damage, etc."
                value={stockOutData.notes}
                onChange={(e) => setStockOutData({ ...stockOutData, notes: e.target.value })}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOutDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleStockOut} className="bg-red-600 hover:bg-red-700">
              Remove Stock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stock Adjustment Dialog */}
      <Dialog open={isAdjustDialogOpen} onOpenChange={setIsAdjustDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="text-blue-600 border-blue-200 hover:bg-blue-50 transition-colors">
            <Settings className="h-4 w-4 mr-1" />
            Adjust
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stock Adjustment - {itemName}</DialogTitle>
            <DialogDescription>
              Set the correct stock quantity (Current: {currentStock})
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="adjust-quantity">Correct Stock Quantity</Label>
              <Input
                id="adjust-quantity"
                type="number"
                min="0"
                value={adjustmentData.quantity}
                onChange={(e) => setAdjustmentData({ ...adjustmentData, quantity: parseInt(e.target.value) || 0 })}
              />
              <p className="text-sm text-gray-600">
                {adjustmentData.quantity > currentStock ? 
                  `This will add ${adjustmentData.quantity - currentStock} units` :
                  adjustmentData.quantity < currentStock ?
                  `This will remove ${currentStock - adjustmentData.quantity} units` :
                  'No change in stock quantity'
                }
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="adjust-reason">Reason for Adjustment</Label>
              <Select value={adjustmentData.reason} onValueChange={(value) => setAdjustmentData({ ...adjustmentData, reason: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="correction">Stock Count Correction</SelectItem>
                  <SelectItem value="audit">Audit Adjustment</SelectItem>
                  <SelectItem value="damage">Damage Write-off</SelectItem>
                  <SelectItem value="loss">Loss/Theft</SelectItem>
                  <SelectItem value="found">Found Stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="adjust-notes">Notes</Label>
              <Textarea
                id="adjust-notes"
                placeholder="Explain the reason for this adjustment..."
                value={adjustmentData.notes}
                onChange={(e) => setAdjustmentData({ ...adjustmentData, notes: e.target.value })}
                required
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAdjustDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAdjustment} className="bg-blue-600 hover:bg-blue-700">
              Apply Adjustment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockOperations;
