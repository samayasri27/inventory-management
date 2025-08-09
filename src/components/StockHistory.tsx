
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { History } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';

interface StockHistoryProps {
  itemId: string;
  itemName: string;
}

interface StockMovement {
  id: string;
  movement_type: string;
  quantity: number;
  notes: string;
  unit_price: number;
  created_at: string;
}

interface StockHistoryEntry {
  id: string;
  previous_stock: number;
  new_stock: number;
  change_type: string;
  reason: string;
  created_at: string;
}

const StockHistory = ({ itemId, itemName }: StockHistoryProps) => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const [isOpen, setIsOpen] = useState(false);

  console.log('StockHistory render:', { itemId, currentGroupId, isOpen });

  // Fetch stock movements
  const { data: stockMovements, isLoading: movementsLoading } = useQuery({
    queryKey: ['stock-movements', itemId, user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      
      console.log('Fetching stock movements for:', { userId: user.id, groupId: currentGroupId, itemId });
      
      const { data, error } = await supabase
        .from('stock_movements')
        .select('*')
        .eq('item_id', itemId)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) {
        console.error('Error fetching stock movements:', error);
        throw error;
      }
      
      console.log('Stock movements data:', data);
      return data as StockMovement[];
    },
    enabled: !!user && !!currentGroupId && isOpen,
  });

  // Fetch stock history
  const { data: stockHistory, isLoading: historyLoading } = useQuery({
    queryKey: ['stock-history-display', itemId, user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      
      console.log('Fetching stock history for display:', { userId: user.id, groupId: currentGroupId, itemId });
      
      const { data, error } = await supabase
        .from('stock_history')
        .select('*')
        .eq('item_id', itemId)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) {
        console.error('Error fetching stock history for display:', error);
        throw error;
      }
      
      console.log('Stock history display data:', data);
      return data as StockHistoryEntry[];
    },
    enabled: !!user && !!currentGroupId && isOpen,
  });

  const getMovementTypeColor = (type: string) => {
    switch (type) {
      case 'in': 
      case 'purchase': 
      case 'adjustment_in': 
        return 'bg-green-100 text-green-800';
      case 'out': 
      case 'sale': 
      case 'adjustment_out': 
        return 'bg-red-100 text-red-800';
      case 'transfer': 
        return 'bg-blue-100 text-blue-800';
      case 'adjustment': 
        return 'bg-yellow-100 text-yellow-800';
      default: 
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatMovementType = (type: string) => {
    switch (type) {
      case 'in': return 'Stock In';
      case 'out': return 'Stock Out';
      case 'purchase': return 'Purchase';
      case 'sale': return 'Sale';
      case 'transfer': return 'Transfer';
      case 'adjustment': return 'Adjustment';
      case 'adjustment_in': return 'Adjustment In';
      case 'adjustment_out': return 'Adjustment Out';
      case 'initial': return 'Initial Stock';
      case 'rollback': return 'Rollback';
      case 'manual': return 'Manual Change';
      default: return type;
    }
  };

  const isLoading = movementsLoading || historyLoading;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex-1">
          <History className="h-4 w-4 mr-1" />
          History
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Stock History - {itemName}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Stock Changes Section */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Stock Changes</h3>
            {isLoading ? (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : stockHistory && stockHistory.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Previous Stock</TableHead>
                    <TableHead>New Stock</TableHead>
                    <TableHead>Change</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockHistory.map((entry) => {
                    const change = entry.new_stock - entry.previous_stock;
                    return (
                      <TableRow key={entry.id}>
                        <TableCell>
                          {new Date(entry.created_at).toLocaleDateString()} {' '}
                          {new Date(entry.created_at).toLocaleTimeString()}
                        </TableCell>
                        <TableCell>
                          <Badge className={getMovementTypeColor(entry.change_type)}>
                            {formatMovementType(entry.change_type)}
                          </Badge>
                        </TableCell>
                        <TableCell>{entry.previous_stock}</TableCell>
                        <TableCell>{entry.new_stock}</TableCell>
                        <TableCell>
                          <span className={change > 0 ? 'text-green-600' : change < 0 ? 'text-red-600' : 'text-gray-600'}>
                            {change > 0 ? '+' : ''}{change}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {entry.reason || '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center p-8 text-gray-500">
                No stock changes recorded yet.
              </div>
            )}
          </div>

          {/* Stock Movements Section */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Stock Movements</h3>
            {isLoading ? (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : stockMovements && stockMovements.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockMovements.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell>
                        {new Date(movement.created_at).toLocaleDateString()} {' '}
                        {new Date(movement.created_at).toLocaleTimeString()}
                      </TableCell>
                      <TableCell>
                        <Badge className={getMovementTypeColor(movement.movement_type)}>
                          {formatMovementType(movement.movement_type)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className={
                          movement.movement_type === 'in' || movement.movement_type === 'purchase' ? 'text-green-600' : 
                          movement.movement_type === 'out' || movement.movement_type === 'sale' ? 'text-red-600' : 
                          'text-blue-600'
                        }>
                          {movement.movement_type === 'in' || movement.movement_type === 'purchase' ? '+' : 
                           movement.movement_type === 'out' || movement.movement_type === 'sale' ? '-' : ''}
                          {movement.quantity}
                        </span>
                      </TableCell>
                      <TableCell>
                        {movement.unit_price ? `$${movement.unit_price.toFixed(2)}` : '-'}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {movement.notes || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center p-8 text-gray-500">
                No stock movements recorded yet.
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StockHistory;
