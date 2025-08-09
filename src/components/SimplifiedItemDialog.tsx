
import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Plus } from 'lucide-react';

interface SimplifiedItemDialogProps {
  categories: string[];
  onItemCreated: () => void;
}

const SimplifiedItemDialog = ({ categories, onItemCreated }: SimplifiedItemDialogProps) => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const { toast } = useToast();
  
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [initialStock, setInitialStock] = useState('0');
  const [minimumStock, setMinimumStock] = useState('0');
  const [unitOfMeasure, setUnitOfMeasure] = useState('units');

  const resetForm = () => {
    setItemName('');
    setCategory('');
    setCustomCategory('');
    setInitialStock('0');
    setMinimumStock('0');
    setUnitOfMeasure('units');
  };

  const handleSubmit = async () => {
    if (!user || !currentGroupId || !itemName) {
      toast({
        title: "Missing information",
        description: "Please fill in the item name",
        variant: "destructive",
      });
      return;
    }

    const finalCategory = category === 'custom' ? customCategory : category;
    if (!finalCategory) {
      toast({
        title: "Category required",
        description: "Please select or create a category",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('inventory_items')
        .insert({
          user_id: user.id,
          group_id: currentGroupId,
          name: itemName,
          category: finalCategory,
          current_stock: parseInt(initialStock) || 0,
          minimum_stock: parseInt(minimumStock) || 0,
          unit_of_measure: unitOfMeasure === 'units' ? null : unitOfMeasure,
        });

      if (error) throw error;

      toast({
        title: "Item created",
        description: `${itemName} has been added to your inventory`,
      });

      resetForm();
      setIsOpen(false);
      onItemCreated();

    } catch (error: any) {
      toast({
        title: "Failed to create item",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <Plus className="mr-2 h-4 w-4" />
          Add Item
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Item</DialogTitle>
          <DialogDescription>
            Create a new inventory item with basic information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="itemName">Item Name *</Label>
            <Input
              id="itemName"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Enter item name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
                <SelectItem value="custom" className="text-blue-600">
                  <Plus className="h-4 w-4 mr-2" />
                  Create New Category
                </SelectItem>
              </SelectContent>
            </Select>
            {category === 'custom' && (
              <Input
                placeholder="Enter new category name"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="mt-2"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="initialStock">Starting Quantity</Label>
              <Input
                id="initialStock"
                type="number"
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="minimumStock">Min Stock Level</Label>
              <Input
                id="minimumStock"
                type="number"
                value={minimumStock}
                onChange={(e) => setMinimumStock(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="unitOfMeasure">Unit of Measure</Label>
            <Select value={unitOfMeasure} onValueChange={setUnitOfMeasure}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="units">Units</SelectItem>
                <SelectItem value="kg">Kilograms</SelectItem>
                <SelectItem value="g">Grams</SelectItem>
                <SelectItem value="lb">Pounds</SelectItem>
                <SelectItem value="box">Boxes</SelectItem>
                <SelectItem value="piece">Pieces</SelectItem>
                <SelectItem value="liter">Liters</SelectItem>
                <SelectItem value="dozen">Dozens</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading || !itemName}>
              {loading ? 'Creating...' : 'Create Item'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SimplifiedItemDialog;
