import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { useWarehouses } from '@/hooks/useWarehouses';
import { useActivityLogs } from '@/hooks/useActivityLogs';
import { useStockHistory } from '@/hooks/useStockHistory';
import DashboardNav from '@/components/DashboardNav';
import CategoryFilter from '@/components/CategoryFilter';
import EnhancedItemCard from '@/components/EnhancedItemCard';
import ExportOptions from '@/components/ExportOptions';
import ItemSortOptions from '@/components/ItemSortOptions';
import { generateSKU } from '@/utils/skuGenerator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  Package, 
  Plus, 
  Search, 
  Warehouse,
  AlertTriangle
} from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;
  description: string | null;
  category: string;
  current_stock: number;
  minimum_stock: number;
  unit_price: number | null;
  sku: string | null;
  unit_of_measure: string | null;
  warehouse_id: string | null;
  expiry_date: string | null;
  updated_at: string;
  created_at: string;
}

const Items = () => {
  const { user, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { currentGroup, currentGroupId } = useInventoryGroups();
  const { warehouses } = useWarehouses(currentGroupId || undefined);
  const { logActivity } = useActivityLogs();
  const { recordStockChange } = useStockHistory();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Local state for item creation dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form state for adding new items
  const [itemName, setItemName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [initialStock, setInitialStock] = useState('0');
  const [minimumStock, setMinimumStock] = useState('0');
  const [unitPrice, setUnitPrice] = useState('');
  const [unitOfMeasure, setUnitOfMeasure] = useState('unit');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  // Search, filter and sort state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState<'alphabetical' | 'stock_high' | 'stock_low' | 'updated' | 'expiry'>('alphabetical');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);

  // Determine if user needs warehouse features
  const isBusinessUser = profile?.user_type === 'business';
  const needsWarehouses = isBusinessUser && warehouses.length > 1;

  const { data: inventoryItems, isLoading } = useQuery({
    queryKey: ['inventory-items', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('inventory_items')
        .select(`
          *,
          warehouse:warehouses(name)
        `)
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as (InventoryItem & { warehouse?: { name: string } })[];
    },
    enabled: !!user && !!currentGroupId,
  });

  // Set default warehouse when warehouses load (only for business users)
  useEffect(() => {
    if (isBusinessUser && warehouses.length > 0 && !selectedWarehouseId) {
      const defaultWarehouse = warehouses.find(w => w.is_default) || warehouses[0];
      setSelectedWarehouseId(defaultWarehouse.id);
    }
  }, [warehouses, selectedWarehouseId, isBusinessUser]);

  const categories = [...new Set(inventoryItems?.map(item => item.category) || [])].filter(Boolean);

  // Enhanced filtering and sorting
  const filteredAndSortedItems = useMemo(() => {
    if (!inventoryItems) return [];
    
    let filtered = inventoryItems.filter(item => {
      const searchRegex = new RegExp(searchTerm, 'i');
      const matchesSearch = searchRegex.test(item.name) || 
                           searchRegex.test(item.description || '') ||
                           searchRegex.test(item.sku || '');

      const matchesCategory = !selectedCategory || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'alphabetical':
          return a.name.localeCompare(b.name);
        case 'stock_high':
          return b.current_stock - a.current_stock;
        case 'stock_low':
          return a.current_stock - b.current_stock;
        case 'updated':
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        case 'expiry':
          if (!a.expiry_date && !b.expiry_date) return 0;
          if (!a.expiry_date) return 1;
          if (!b.expiry_date) return -1;
          return new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime();
        default:
          return 0;
      }
    });

    return filtered;
  }, [inventoryItems, searchTerm, selectedCategory, sortBy]);

  const handleAddItem = async () => {
    if (!user || !currentGroupId || !itemName) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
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

    // Check if warehouses exist for business users
    if (isBusinessUser && warehouses.length === 0) {
      toast({
        title: "No warehouses found",
        description: "Please create a warehouse first before adding items.",
        variant: "destructive",
      });
      return;
    }

    // For business users, require warehouse selection
    if (isBusinessUser && !selectedWarehouseId) {
      toast({
        title: "Warehouse required",
        description: "Please select a warehouse",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const newSKU = generateSKU(finalCategory);
      const initialStockNum = parseInt(initialStock) || 0;
      
      const { data, error } = await supabase
        .from('inventory_items')
        .insert({
          user_id: user.id,
          group_id: currentGroupId,
          name: itemName,
          description: description || null,
          category: finalCategory,
          current_stock: initialStockNum,
          minimum_stock: parseInt(minimumStock) || 0,
          unit_price: parseFloat(unitPrice) || null,
          sku: newSKU,
          unit_of_measure: unitOfMeasure || 'unit',
          warehouse_id: isBusinessUser ? selectedWarehouseId : null,
          expiry_date: expiryDate || null,
        })
        .select()
        .single();

      if (error) throw error;

      // Record initial stock if > 0
      if (initialStockNum > 0) {
        recordStockChange({
          item_id: data.id,
          previous_stock: 0,
          new_stock: initialStockNum,
          change_type: 'initial',
          reason: 'Initial stock entry',
          group_id: currentGroupId,
        });
      }

      // Log activity
      logActivity({
        action_type: 'item_created',
        description: `Created new item: ${itemName}`,
        entity_type: 'item',
        entity_id: data.id,
        group_id: currentGroupId,
        metadata: {
          category: finalCategory,
          initial_stock: initialStockNum,
          warehouse: isBusinessUser && selectedWarehouseId ? warehouses.find(w => w.id === selectedWarehouseId)?.name : null,
          expiry_date: expiryDate || null,
        },
      });

      toast({
        title: "Item created successfully",
        description: `${itemName} has been added to your inventory`,
      });

      // Reset form
      setItemName('');
      setDescription('');
      setCategory('');
      setCustomCategory('');
      setInitialStock('0');
      setMinimumStock('0');
      setUnitPrice('');
      setUnitOfMeasure('unit');
      setExpiryDate('');
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] });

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

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <DashboardNav 
        profile={profile} 
        onSignOut={signOut}
      />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <Package className="h-8 w-8 mr-3 text-blue-600" />
              Inventory Items
            </h1>
            <p className="text-gray-600 mt-2">
              Manage your inventory with modern tracking and QR codes
            </p>
          </div>
          
          <div className="flex gap-3">
            <ExportOptions />
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-md hover:shadow-lg transition-all">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Item
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Inventory Item</DialogTitle>
                  <DialogDescription>
                    Create a new item with automatic SKU generation and QR code
                  </DialogDescription>
                </DialogHeader>

                {isBusinessUser && warehouses.length === 0 && (
                  <Alert className="border-orange-200 bg-orange-50">
                    <Warehouse className="h-4 w-4 text-orange-600" />
                    <AlertDescription className="text-orange-800">
                      <strong>No warehouses found.</strong> You need to create a warehouse first.
                      <Button 
                        variant="link" 
                        className="p-0 h-auto ml-2 text-orange-600 underline"
                        onClick={() => {
                          setIsDialogOpen(false);
                          window.location.href = '/warehouses';
                        }}
                      >
                        Create Warehouse
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                  {isBusinessUser && needsWarehouses && (
                    <div className="space-y-2">
                      <Label htmlFor="warehouse">Warehouse *</Label>
                      <Select value={selectedWarehouseId} onValueChange={setSelectedWarehouseId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select warehouse" />
                        </SelectTrigger>
                        <SelectContent>
                          {warehouses.map((warehouse) => (
                            <SelectItem key={warehouse.id} value={warehouse.id}>
                              {warehouse.name} {warehouse.is_default && '(Default)'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="initialStock">Initial Stock</Label>
                    <Input
                      id="initialStock"
                      type="number"
                      value={initialStock}
                      onChange={(e) => setInitialStock(e.target.value)}
                      placeholder="0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minimumStock">Minimum Stock</Label>
                    <Input
                      id="minimumStock"
                      type="number"
                      value={minimumStock}
                      onChange={(e) => setMinimumStock(e.target.value)}
                      placeholder="0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="unitPrice">Unit Price</Label>
                    <Input
                      id="unitPrice"
                      type="number"
                      step="0.01"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="unitOfMeasure">Unit of Measure</Label>
                    <Select value={unitOfMeasure} onValueChange={setUnitOfMeasure}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select UoM" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unit">Unit</SelectItem>
                        <SelectItem value="kg">Kilogram</SelectItem>
                        <SelectItem value="g">Gram</SelectItem>
                        <SelectItem value="lb">Pound</SelectItem>
                        <SelectItem value="box">Box</SelectItem>
                        <SelectItem value="piece">Piece</SelectItem>
                        <SelectItem value="liter">Liter</SelectItem>
                        <SelectItem value="ml">Milliliter</SelectItem>
                        <SelectItem value="dozen">Dozen</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expiryDate">Expiry Date (Optional)</Label>
                    <Input
                      id="expiryDate"
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter item description"
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAddItem} 
                    disabled={loading || (isBusinessUser && warehouses.length === 0) || !itemName}
                  >
                    {loading ? 'Creating...' : 'Create Item'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Enhanced Search, Filter and Sort Section */}
        <Card className="mb-8 shadow-sm border-0 bg-white/70 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search items by name, description, or SKU..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 border-gray-200 focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
              
              <div className="flex gap-2 flex-wrap">
                <CategoryFilter 
                  categories={categories}
                  selectedCategory={selectedCategory}
                  onCategorySelect={setSelectedCategory}
                  showAsDropdown={true}
                />
                
                <ItemSortOptions sortBy={sortBy} onSortChange={setSortBy} />
                
                <Button
                  variant={showBookmarkedOnly ? "default" : "outline"}
                  onClick={() => setShowBookmarkedOnly(!showBookmarkedOnly)}
                  className="whitespace-nowrap"
                >
                  ⭐ Starred
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Items Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredAndSortedItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredAndSortedItems.map((item: any) => (
              <div key={item.id} className="animate-fade-in">
                <EnhancedItemCard 
                  item={item} 
                  showWarehouse={needsWarehouses}
                  showBookmarkedOnly={showBookmarkedOnly}
                />
              </div>
            ))}
          </div>
        ) : (
          <Card className="shadow-sm">
            <CardContent className="text-center p-12">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-900 mb-2">
                {searchTerm || selectedCategory || showBookmarkedOnly ? 'No items found' : 'No inventory items yet'}
              </h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || selectedCategory || showBookmarkedOnly
                  ? 'Try adjusting your search, filter, or bookmark criteria.'
                  : 'Start by adding your first inventory item to get started.'
                }
              </p>
              {!searchTerm && !selectedCategory && !showBookmarkedOnly && (
                <Button 
                  onClick={() => setIsDialogOpen(true)}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Item
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Items;
