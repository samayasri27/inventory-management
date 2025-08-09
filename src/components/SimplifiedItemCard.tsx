
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  Package, 
  Plus, 
  Minus, 
  Edit, 
  Trash2,
  AlertTriangle
} from 'lucide-react';

interface SimplifiedItemCardProps {
  item: {
    id: string;
    name: string;
    category: string;
    current_stock: number;
    minimum_stock: number;
    unit_of_measure: string | null;
  };
  onUpdate: () => void;
}

const SimplifiedItemCard = ({ item, onUpdate }: SimplifiedItemCardProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [stockInAmount, setStockInAmount] = useState('');
  const [stockOutAmount, setStockOutAmount] = useState('');
  const [showStockIn, setShowStockIn] = useState(false);
  const [showStockOut, setShowStockOut] = useState(false);

  const isLowStock = item.current_stock <= item.minimum_stock;
  const unitDisplay = item.unit_of_measure || 'units';

  const handleStockChange = async (type: 'in' | 'out', amount: number) => {
    if (!user || amount <= 0) return;

    setLoading(true);
    try {
      const stockChange = type === 'out' ? -amount : amount;
      const newStock = Math.max(0, item.current_stock + stockChange);

      const { error } = await supabase
        .from('inventory_items')
        .update({ 
          current_stock: newStock,
          updated_at: new Date().toISOString()
        })
        .eq('id', item.id);

      if (error) throw error;

      toast({
        title: "Stock updated",
        description: `${type === 'in' ? 'Added' : 'Removed'} ${amount} ${unitDisplay}`,
      });

      onUpdate();
      setStockInAmount('');
      setStockOutAmount('');
      setShowStockIn(false);
      setShowStockOut(false);

    } catch (error: any) {
      toast({
        title: "Error updating stock",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !confirm('Are you sure you want to delete this item?')) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('inventory_items')
        .delete()
        .eq('id', item.id);

      if (error) throw error;

      toast({
        title: "Item deleted",
        description: `${item.name} has been removed from your inventory`,
      });

      onUpdate();
    } catch (error: any) {
      toast({
        title: "Error deleting item",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className={`hover:shadow-lg transition-all duration-200 ${isLowStock ? 'ring-2 ring-orange-200 bg-orange-50/30' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
              {item.name}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {item.category}
              </Badge>
              {isLowStock && (
                <Badge variant="destructive" className="text-xs flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Low Stock
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Stock Display */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-600">Current Stock</span>
            <span className="text-sm text-gray-500">Min: {item.minimum_stock}</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className={`text-2xl font-bold ${isLowStock ? 'text-orange-600' : 'text-gray-900'}`}>
              {item.current_stock}
            </span>
            <span className="text-sm text-gray-500">{unitDisplay}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-4 gap-2">
          <Dialog open={showStockIn} onOpenChange={setShowStockIn}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="flex items-center gap-1">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">In</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Add Stock</DialogTitle>
                <DialogDescription>How much would you like to add?</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    value={stockInAmount}
                    onChange={(e) => setStockInAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => handleStockChange('in', parseInt(stockInAmount))}
                    disabled={loading || !stockInAmount}
                    className="flex-1"
                  >
                    {loading ? 'Adding...' : 'Add Stock'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowStockIn(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showStockOut} onOpenChange={setShowStockOut}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="flex items-center gap-1">
                <Minus className="h-4 w-4" />
                <span className="hidden sm:inline">Out</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Remove Stock</DialogTitle>
                <DialogDescription>How much would you like to remove?</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    value={stockOutAmount}
                    onChange={(e) => setStockOutAmount(e.target.value)}
                    placeholder="Enter amount"
                    max={item.current_stock}
                  />
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => handleStockChange('out', parseInt(stockOutAmount))}
                    disabled={loading || !stockOutAmount}
                    className="flex-1"
                  >
                    {loading ? 'Removing...' : 'Remove Stock'}
                  </Button>
                  <Button variant="outline" onClick={() => setShowStockOut(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Button size="sm" variant="outline" className="flex items-center gap-1">
            <Edit className="h-4 w-4" />
            <span className="hidden sm:inline">Edit</span>
          </Button>

          <Button 
            size="sm" 
            variant="outline" 
            onClick={handleDelete}
            disabled={loading}
            className="flex items-center gap-1 text-red-600 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">Delete</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default SimplifiedItemCard;
