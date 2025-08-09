
import { useState } from 'react';
import { useStockHistory } from '@/hooks/useStockHistory';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { History, RotateCcw, Clock, TrendingUp, TrendingDown } from 'lucide-react';

interface StockRollbackProps {
  itemId: string;
  itemName: string;
  currentStock: number;
}

const StockRollback = ({ itemId, itemName, currentStock }: StockRollbackProps) => {
  const { currentGroupId } = useInventoryGroups();
  const { stockHistory, rollbackStock, isRollingBack } = useStockHistory(itemId);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<any>(null);
  const [rollbackReason, setRollbackReason] = useState('');

  console.log('StockRollback render:', { itemId, currentGroupId, stockHistoryLength: stockHistory.length });

  const handleRollback = () => {
    if (!selectedHistory || !rollbackReason.trim()) return;

    rollbackStock({
      itemId,
      targetStock: selectedHistory.previous_stock,
      reason: rollbackReason,
    });

    setRollbackReason('');
    setSelectedHistory(null);
    setIsDialogOpen(false);
  };

  const getChangeIcon = (previous: number, current: number) => {
    if (current > previous) {
      return <TrendingUp className="h-3 w-3 text-green-600" />;
    } else if (current < previous) {
      return <TrendingDown className="h-3 w-3 text-red-600" />;
    }
    return null;
  };

  const getChangeColor = (changeType: string) => {
    switch (changeType) {
      case 'manual':
        return 'bg-blue-100 text-blue-800';
      case 'transfer':
        return 'bg-purple-100 text-purple-800';
      case 'purchase_order':
        return 'bg-green-100 text-green-800';
      case 'rollback':
        return 'bg-orange-100 text-orange-800';
      case 'initial':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex-1">
          <History className="h-4 w-4 mr-1" />
          History & Rollback
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Stock History - {itemName}</DialogTitle>
          <DialogDescription>
            View recent stock changes and rollback to a previous state
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-blue-50 p-3 rounded-lg">
            <p className="text-sm font-medium text-blue-900">Current Stock: {currentStock}</p>
          </div>

          {stockHistory.length > 0 ? (
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {stockHistory.map((entry) => (
                <Card 
                  key={entry.id} 
                  className={`cursor-pointer transition-colors ${
                    selectedHistory?.id === entry.id ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setSelectedHistory(entry)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-1">
                          {getChangeIcon(entry.previous_stock, entry.new_stock)}
                          <span className="font-medium">
                            {entry.previous_stock} → {entry.new_stock}
                          </span>
                        </div>
                        <Badge variant="outline" className={getChangeColor(entry.change_type)}>
                          {entry.change_type.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="flex items-center text-xs text-gray-500">
                        <Clock className="h-3 w-3 mr-1" />
                        {new Date(entry.created_at).toLocaleString()}
                      </div>
                    </div>
                    {entry.reason && (
                      <p className="text-sm text-gray-600 mt-1">{entry.reason}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <History className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No stock history available</p>
              <p className="text-xs text-gray-400 mt-1">
                Stock changes will appear here once you make modifications
              </p>
            </div>
          )}

          {selectedHistory && (
            <div className="border-t pt-4">
              <h4 className="font-medium mb-3">Rollback to {selectedHistory.previous_stock} units</h4>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="rollbackReason">Reason for rollback</Label>
                  <Input
                    id="rollbackReason"
                    value={rollbackReason}
                    onChange={(e) => setRollbackReason(e.target.value)}
                    placeholder="Enter reason for rolling back"
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setSelectedHistory(null)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleRollback} 
                    disabled={isRollingBack || !rollbackReason.trim()}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    {isRollingBack ? 'Rolling back...' : 'Rollback Stock'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StockRollback;
