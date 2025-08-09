import { useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import DashboardNav from '@/components/DashboardNav';
import SimplifiedItemCard from '@/components/SimplifiedItemCard';
import SimplifiedItemDialog from '@/components/SimplifiedItemDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Search, Package, Filter } from 'lucide-react';
import { mockInventoryItems } from '@/utils/mockData';

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  current_stock: number;
  minimum_stock: number;
  unit_of_measure: string | null;
}

const SimplifiedItems = () => {
  const { user, signOut, isDemoMode } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { currentGroupId } = useInventoryGroups();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { data: inventoryItems = [], isLoading, refetch } = useQuery({
    queryKey: ['simplified-inventory-items', user?.id, currentGroupId, isDemoMode],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];

      // Return mock data in demo mode
      if (isDemoMode) {
        return mockInventoryItems.map(item => ({
          id: item.id,
          name: item.name,
          category: item.category || 'General',
          current_stock: item.current_stock,
          minimum_stock: item.minimum_stock,
          unit_of_measure: item.unit_of_measure,
        })) as InventoryItem[];
      }

      const { data, error } = await supabase
        .from('inventory_items')
        .select('id, name, category, current_stock, minimum_stock, unit_of_measure')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('name');

      if (error) throw error;
      return data as InventoryItem[];
    },
    enabled: !!user && !!currentGroupId,
  });

  const categories = [...new Set(inventoryItems.map(item => item.category))].filter(Boolean);

  const filteredItems = useMemo(() => {
    return inventoryItems.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           item.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !selectedCategory || selectedCategory === 'all' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [inventoryItems, searchTerm, selectedCategory]);

  const lowStockCount = inventoryItems.filter(item => item.current_stock <= item.minimum_stock).length;

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNav profile={profile} onSignOut={signOut} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <Package className="h-8 w-8 mr-3 text-blue-600" />
              Your Inventory
            </h1>
            <p className="text-gray-600 mt-1">
              {inventoryItems.length} items total
              {lowStockCount > 0 && (
                <span className="ml-2 text-orange-600 font-medium">
                  • {lowStockCount} low stock
                </span>
              )}
            </p>
          </div>
          
          <SimplifiedItemDialog 
            categories={categories} 
            onItemCreated={refetch}
          />
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="sm:w-48">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {(searchTerm || (selectedCategory && selectedCategory !== 'all')) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('all');
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Items Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <SimplifiedItemCard 
                key={item.id} 
                item={item} 
                onUpdate={refetch}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">
              {searchTerm || (selectedCategory && selectedCategory !== 'all') ? 'No items found' : 'No inventory items yet'}
            </h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || (selectedCategory && selectedCategory !== 'all')
                ? 'Try adjusting your search or filter criteria.'
                : 'Start by adding your first inventory item to get organized.'
              }
            </p>
            {!searchTerm && (!selectedCategory || selectedCategory === 'all') && (
              <SimplifiedItemDialog 
                categories={categories} 
                onItemCreated={refetch}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default SimplifiedItems;
