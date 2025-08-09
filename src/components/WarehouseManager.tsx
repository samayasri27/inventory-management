
import { useState } from 'react';
import { useWarehouses } from '@/hooks/useWarehouses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Warehouse, MapPin, Edit, Trash2 } from 'lucide-react';

interface WarehouseManagerProps {
  groupId?: string;
}

const WarehouseManager = ({ groupId }: WarehouseManagerProps) => {
  const { warehouses, createWarehouse, updateWarehouse, deleteWarehouse, isCreating } = useWarehouses(groupId);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    description: '',
  });

  const handleSubmit = () => {
    if (!formData.name.trim()) return;

    if (editingWarehouse) {
      updateWarehouse({
        id: editingWarehouse.id,
        updates: formData,
      });
    } else {
      createWarehouse({
        ...formData,
        group_id: groupId,
      });
    }

    setFormData({ name: '', address: '', description: '' });
    setEditingWarehouse(null);
    setIsDialogOpen(false);
  };

  const handleEdit = (warehouse: any) => {
    setEditingWarehouse(warehouse);
    setFormData({
      name: warehouse.name,
      address: warehouse.address || '',
      description: warehouse.description || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (warehouseId: string) => {
    if (confirm('Are you sure you want to delete this warehouse?')) {
      deleteWarehouse(warehouseId);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <Warehouse className="h-6 w-6 mr-2 text-blue-600" />
            Warehouses
          </h2>
          <p className="text-gray-600">Manage your warehouse locations</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setEditingWarehouse(null);
              setFormData({ name: '', address: '', description: '' });
            }}>
              <Plus className="mr-2 h-4 w-4" />
              Add Warehouse
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingWarehouse ? 'Edit Warehouse' : 'Add New Warehouse'}
              </DialogTitle>
              <DialogDescription>
                {editingWarehouse ? 'Update warehouse details' : 'Create a new warehouse location'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Warehouse Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter warehouse name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Enter warehouse address"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter warehouse description"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={isCreating || !formData.name.trim()}>
                {isCreating ? 'Saving...' : editingWarehouse ? 'Update' : 'Create'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {warehouses.map((warehouse) => (
          <Card key={warehouse.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-lg flex items-center">
                    {warehouse.name}
                    {warehouse.is_default && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        Default
                      </Badge>
                    )}
                  </CardTitle>
                  {warehouse.address && (
                    <CardDescription className="flex items-center mt-1">
                      <MapPin className="h-3 w-3 mr-1" />
                      {warehouse.address}
                    </CardDescription>
                  )}
                </div>
                <div className="flex space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(warehouse)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  {!warehouse.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(warehouse.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            {warehouse.description && (
              <CardContent className="pt-0">
                <p className="text-sm text-gray-600">{warehouse.description}</p>
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};

export default WarehouseManager;
