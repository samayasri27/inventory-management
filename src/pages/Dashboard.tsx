
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { useWarehouses } from '@/hooks/useWarehouses';
import { useActivityLogs } from '@/hooks/useActivityLogs';
import DashboardNav from '@/components/DashboardNav';
import GroupSelector from '@/components/GroupSelector';
import DemandForecasting from '@/components/DemandForecasting';
import AutoReorderSuggestions from '@/components/AutoReorderSuggestions';
import StockValuation from '@/components/StockValuation';
import LowStockAlert from '@/components/LowStockAlert';
import CSVImportExport from '@/components/CSVImportExport';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Package, AlertTriangle, TrendingUp, ShoppingCart, Plus, BarChart3, Brain, Target, Warehouse, Upload, Download, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';

interface InventoryItem {
  id: string;
  name: string;
  current_stock: number;
  minimum_stock: number;
  unit_price: number;
  category: string;
  description: string;
  group_id: string;
  supplier_id: string;
  warehouse_id: string;
}

interface Supplier {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  contact_person: string;
  user_id: string;
  group_id: string;
}

interface ReorderSuggestion {
  itemId: string;
  suggestedQuantity: number;
  estimatedCost: number;
  supplierId?: string;
}

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { currentGroup, currentGroupId } = useInventoryGroups();
  const { warehouses } = useWarehouses(currentGroupId || undefined);
  const { activityLogs } = useActivityLogs(currentGroupId || undefined);
  const [valuationMethod, setValuationMethod] = useState<'fifo' | 'lifo' | 'average'>('average');

  const { data: inventoryItems, isLoading } = useQuery({
    queryKey: ['inventory-items', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as InventoryItem[];
    },
    enabled: !!user && !!currentGroupId,
  });

  const { data: stockMovements } = useQuery({
    queryKey: ['stock-movements', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('stock_movements')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!currentGroupId,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (error) throw error;
      return data as Supplier[];
    },
    enabled: !!user && !!currentGroupId,
  });

  const handleCreateDraftOrder = async (suggestions: ReorderSuggestion[]) => {
    // Group suggestions by supplier
    const supplierGroups = suggestions.reduce((groups: Record<string, ReorderSuggestion[]>, suggestion) => {
      const supplierId = suggestion.supplierId || 'no-supplier';
      if (!groups[supplierId]) {
        groups[supplierId] = [];
      }
      groups[supplierId].push(suggestion);
      return groups;
    }, {} as Record<string, ReorderSuggestion[]>);

    // Create draft purchase orders for each supplier
    for (const [supplierId, items] of Object.entries(supplierGroups)) {
      try {
        const orderNumber = `AUTO-${Date.now()}`;
        const totalAmount = items.reduce((sum, item) => sum + item.estimatedCost, 0);

        const { data: orderData, error: orderError } = await supabase
          .from('purchase_orders')
          .insert({
            user_id: user?.id,
            group_id: currentGroupId,
            supplier_id: supplierId === 'no-supplier' ? null : supplierId,
            order_number: orderNumber,
            status: 'draft',
            total_amount: totalAmount,
            notes: 'Auto-generated reorder suggestion',
          })
          .select()
          .single();

        if (orderError) throw orderError;

        // Add items to the purchase order
        const orderItems = items.map(item => ({
          purchase_order_id: orderData.id,
          item_id: item.itemId,
          quantity: item.suggestedQuantity,
          unit_price: item.estimatedCost / item.suggestedQuantity,
        }));

        const { error: itemsError } = await supabase
          .from('purchase_order_items')
          .insert(orderItems);

        if (itemsError) throw itemsError;
      } catch (error) {
        console.error('Error creating draft order:', error);
      }
    }
  };

  const lowStockItems = inventoryItems?.filter(item => item.current_stock <= item.minimum_stock) || [];
  const totalItems = inventoryItems?.length || 0;
  const totalValue = inventoryItems?.reduce((sum, item) => sum + (item.current_stock * (item.unit_price || 0)), 0) || 0;
  const totalWarehouses = warehouses?.length || 0;

  // Calculate stock per warehouse
  const stockPerWarehouse = warehouses?.map(warehouse => {
    const warehouseItems = inventoryItems?.filter(item => item.warehouse_id === warehouse.id) || [];
    const stockCount = warehouseItems.reduce((sum, item) => sum + item.current_stock, 0);
    return { name: warehouse.name, stock: stockCount };
  }) || [];

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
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
        {/* Welcome Section */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Welcome back, {profile?.full_name || user?.email}!
            </h1>
            <p className="text-gray-600 mt-2">
              {profile?.user_type === 'business' 
                ? `Managing inventory for ${profile.company_name}`
                : 'Managing your personal inventory'
              }
              {currentGroup && (
                <span className="block text-sm mt-1">
                  Current group: <span className="font-medium">{currentGroup.name}</span>
                </span>
              )}
            </p>
          </div>
          <GroupSelector />
        </div>

        {/* Low Stock Alerts Section */}
        {lowStockItems.length > 0 && (
          <Card className="mb-6 border-orange-200 bg-orange-50">
            <CardHeader className="pb-4">
              <CardTitle className="text-orange-800 flex items-center">
                <AlertTriangle className="h-5 w-5 mr-2" />
                Low Stock Alerts
              </CardTitle>
              <CardDescription className="text-orange-700">
                {lowStockItems.length} item(s) need immediate attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {lowStockItems.slice(0, 5).map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-orange-200">
                    <div>
                      <h4 className="font-medium text-gray-900">{item.name}</h4>
                      <p className="text-sm text-gray-600">
                        Current: {item.current_stock} | Minimum: {item.minimum_stock}
                      </p>
                    </div>
                    <Badge variant="destructive">Critical</Badge>
                  </div>
                ))}
                {lowStockItems.length > 5 && (
                  <div className="text-center pt-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/items">
                        View All {lowStockItems.length} Alerts
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {!currentGroupId ? (
          <Card>
            <CardContent className="text-center p-8">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No group selected</h3>
              <p className="text-gray-600 mb-4">
                Please select or create an inventory group to view your dashboard.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Items</CardTitle>
                  <Package className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalItems}</div>
                  <p className="text-xs opacity-80">Items in inventory</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
                  <AlertTriangle className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{lowStockItems.length}</div>
                  <p className="text-xs opacity-80">Items need restocking</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                  <TrendingUp className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${totalValue.toFixed(2)}</div>
                  <p className="text-xs opacity-80">Current inventory value</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Warehouses</CardTitle>
                  <Warehouse className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalWarehouses}</div>
                  <p className="text-xs opacity-80">Active locations</p>
                </CardContent>
              </Card>
            </div>

            {/* Warehouse Stock Overview */}
            {stockPerWarehouse.length > 0 && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>Stock Distribution by Warehouse</CardTitle>
                  <CardDescription>Current stock levels across all warehouses</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stockPerWarehouse.map((warehouse, index) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-medium text-gray-900">{warehouse.name}</h4>
                        <p className="text-2xl font-bold text-blue-600">{warehouse.stock}</p>
                        <p className="text-sm text-gray-600">total units</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common tasks and data management</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Button asChild className="h-auto p-4 flex-col space-y-2">
                    <Link to="/items">
                      <Plus className="h-6 w-6" />
                      <span>Add Item</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto p-4 flex-col space-y-2">
                    <Link to="/warehouses">
                      <Warehouse className="h-6 w-6" />
                      <span>Manage Warehouses</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto p-4 flex-col space-y-2">
                    <Link to="/orders">
                      <ShoppingCart className="h-6 w-6" />
                      <span>Purchase Orders</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto p-4 flex-col space-y-2">
                    <Link to="/analytics">
                      <Upload className="h-6 w-6" />
                      <span>Import/Export</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2" />
                  Recent Activity
                </CardTitle>
                <CardDescription>Last 5 actions in your inventory</CardDescription>
              </CardHeader>
              <CardContent>
                {activityLogs.length > 0 ? (
                  <div className="space-y-3">
                    {activityLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">{log.description}</p>
                          <p className="text-sm text-gray-600">
                            {new Date(log.created_at).toLocaleDateString()} at{' '}
                            {new Date(log.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                        <Badge variant="outline">{log.action_type}</Badge>
                      </div>
                    ))}
                    <div className="text-center pt-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/analytics">View All Activity</Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-4">No recent activity</p>
                )}
              </CardContent>
            </Card>

            {/* Smart Features Tabs */}
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview" className="flex items-center">
                  <Package className="h-4 w-4 mr-2" />
                  Overview
                </TabsTrigger>
                <TabsTrigger value="forecasting" className="flex items-center">
                  <Brain className="h-4 w-4 mr-2" />
                  Forecasting
                </TabsTrigger>
                <TabsTrigger value="reordering" className="flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  Auto-Reorder
                </TabsTrigger>
                <TabsTrigger value="valuation" className="flex items-center">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Valuation
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                {/* Recent Items */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Recent Inventory Items</CardTitle>
                      <CardDescription>
                        Your latest inventory additions and updates
                      </CardDescription>
                    </div>
                    <Button asChild>
                      <Link to="/items">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Item
                      </Link>
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="flex items-center justify-center p-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      </div>
                    ) : inventoryItems && inventoryItems.length > 0 ? (
                      <div className="space-y-4">
                        {inventoryItems.slice(0, 5).map((item) => (
                          <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <h3 className="font-medium">{item.name}</h3>
                                <LowStockAlert 
                                  itemName={item.name}
                                  currentStock={item.current_stock}
                                  minimumStock={item.minimum_stock}
                                  variant="inline"
                                />
                                {item.category && (
                                  <Badge variant="secondary">{item.category}</Badge>
                                )}
                              </div>
                              {item.description && (
                                <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="font-medium">Stock: {item.current_stock}</p>
                              <p className="text-sm text-gray-600">Min: {item.minimum_stock}</p>
                              {item.unit_price && (
                                <p className="text-sm text-gray-600">${item.unit_price.toFixed(2)}/unit</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center p-8">
                        <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No inventory items yet</h3>
                        <p className="text-gray-600 mb-4">
                          Start by adding your first inventory item to track your stock levels.
                        </p>
                        <Button asChild>
                          <Link to="/items">
                            <Plus className="mr-2 h-4 w-4" />
                            Add Your First Item
                          </Link>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="forecasting">
                <DemandForecasting 
                  inventoryItems={inventoryItems || []}
                  stockMovements={stockMovements || []}
                />
              </TabsContent>

              <TabsContent value="reordering">
                <AutoReorderSuggestions 
                  inventoryItems={inventoryItems || []}
                  suppliers={suppliers || []}
                  onCreateDraftOrder={handleCreateDraftOrder}
                />
              </TabsContent>

              <TabsContent value="valuation">
                <StockValuation 
                  inventoryItems={inventoryItems || []}
                  stockMovements={stockMovements || []}
                  groupId={currentGroupId || ''}
                  onValuationMethodChange={setValuationMethod}
                />
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
