
import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Plus, Package, Hash, Layers } from 'lucide-react';

interface AdvancedStockOperationsProps {
  item: any;
  onStockUpdate: () => void;
}

const AdvancedStockOperations = ({ item, onStockUpdate }: AdvancedStockOperationsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form state
  const [movementType, setMovementType] = useState<'in' | 'out' | 'adjustment'>('in');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [unitOfMeasure, setUnitOfMeasure] = useState(item.unit_of_measure || 'unit');
  const [conversionFactor, setConversionFactor] = useState('1');

  // UoM conversion options
  const uomOptions = [
    { value: 'unit', label: 'Unit', factor: 1 },
    { value: 'kg', label: 'Kilogram', factor: 1 },
    { value: 'g', label: 'Gram', factor: 0.001 },
    { value: 'lb', label: 'Pound', factor: 0.453592 },
    { value: 'box', label: 'Box', factor: 1 },
    { value: 'piece', label: 'Piece', factor: 1 },
    { value: 'liter', label: 'Liter', factor: 1 },
    { value: 'ml', label: 'Milliliter', factor: 0.001 },
    { value: 'dozen', label: 'Dozen', factor: 12 },
  ];

  const handleSubmit = async () => {
    if (!user || !quantity) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Convert quantity based on UoM
      const baseQuantity = parseFloat(quantity) * parseFloat(conversionFactor);
      
      // Create stock movement record
      const { error: movementError } = await supabase
        .from('stock_movements')
        .insert({
          item_id: item.id,
          user_id: user.id,
          group_id: item.group_id,
          movement_type: movementType,
          quantity: Math.round(baseQuantity),
          unit_price: unitPrice ? parseFloat(unitPrice) : null,
          notes: notes || null,
        });

      if (movementError) throw movementError;

      // Update item's current stock
      const stockChange = movementType === 'out' ? -Math.round(baseQuantity) : Math.round(baseQuantity);
      const newStock = Math.max(0, item.current_stock + stockChange);

      const { error: updateError } = await supabase
        .from('inventory_items')
        .update({ 
          current_stock: newStock,
          updated_at: new Date().toISOString()
        })
        .eq('id', item.id);

      if (updateError) throw updateError;

      // Create batch/serial tracking records if provided
      if (batchNumber && movementType === 'in') {
        // In a real app, you'd have a separate batches table
        console.log(`Batch ${batchNumber} added for ${baseQuantity} units`);
      }

      if (serialNumber && movementType === 'in') {
        // In a real app, you'd have a separate serial_numbers table
        console.log(`Serial ${serialNumber} added`);
      }

      toast({
        title: "Stock updated successfully",
        description: `${movementType === 'out' ? 'Removed' : 'Added'} ${baseQuantity} ${unitOfMeasure}(s)`,
      });

      // Reset form
      setQuantity('');
      setUnitPrice('');
      setNotes('');
      setBatchNumber('');
      setSerialNumber('');
      setUnitOfMeasure(item.unit_of_measure || 'unit');
      setConversionFactor('1');
      setIsOpen(false);
      onStockUpdate();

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

  const selectedUom = uomOptions.find(uom => uom.value === unitOfMeasure);
  const effectiveQuantity = parseFloat(quantity || '0') * parseFloat(conversionFactor);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-1" />
          Advanced Operation
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Advanced Stock Operation</DialogTitle>
          <DialogDescription>
            Record stock movement with batch tracking, serial numbers, and unit conversions for {item.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Movement Type */}
          <div className="space-y-2">
            <Label>Operation Type</Label>
            <Select value={movementType} onValueChange={(value: any) => setMovementType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in">Stock In (Add)</SelectItem>
                <SelectItem value="out">Stock Out (Remove)</SelectItem>
                <SelectItem value="adjustment">Adjustment</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quantity and UoM */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter quantity"
              />
            </div>
            <div className="space-y-2">
              <Label>Unit of Measure</Label>
              <Select value={unitOfMeasure} onValueChange={setUnitOfMeasure}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {uomOptions.map(uom => (
                    <SelectItem key={uom.value} value={uom.value}>
                      {uom.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Conversion Factor</Label>
              <Input
                type="number"
                step="0.001"
                value={conversionFactor}
                onChange={(e) => setConversionFactor(e.target.value)}
                placeholder="1"
              />
            </div>
          </div>

          {/* Conversion Display */}
          {effectiveQuantity !== parseFloat(quantity || '0') && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-3">
                <p className="text-sm text-blue-800">
                  <strong>Conversion:</strong> {quantity} {selectedUom?.label} = {effectiveQuantity.toFixed(3)} base units
                </p>
              </CardContent>
            </Card>
          )}

          {/* Price */}
          <div className="space-y-2">
            <Label>Unit Price (optional)</Label>
            <Input
              type="number"
              step="0.01"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              placeholder="0.00"
            />
          </div>

          {/* Batch and Serial Tracking */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center">
                <Layers className="h-4 w-4 mr-1" />
                Batch Number (optional)
              </Label>
              <Input
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="e.g., BATCH001"
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center">
                <Hash className="h-4 w-4 mr-1" />
                Serial Number (optional)
              </Label>
              <Input
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="e.g., SN123456"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes about this operation..."
              rows={3}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading || !quantity}>
              {loading ? 'Processing...' : `${movementType === 'out' ? 'Remove' : 'Add'} Stock`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdvancedStockOperations;
