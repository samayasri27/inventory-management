
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import DashboardNav from '@/components/DashboardNav';
import GroupSelector from '@/components/GroupSelector';
import ReportsCharts from '@/components/ReportsCharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, TrendingUp, AlertTriangle, Download } from 'lucide-react';

const Reports = () => {
  const { user, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { currentGroupId } = useInventoryGroups();
  const [dateRange, setDateRange] = useState('7');

  const { data: inventoryItems, isLoading: itemsLoading } = useQuery({
    queryKey: ['inventory-items', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!currentGroupId,
  });

  const { data: stockMovements, isLoading: movementsLoading } = useQuery({
    queryKey: ['stock-movements-reports', user?.id, currentGroupId, dateRange],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      
      const daysAgo = parseInt(dateRange);
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - daysAgo);
      
      const { data, error } = await supabase
        .from('stock_movements')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId)
        .gte('created_at', fromDate.toISOString())
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!currentGroupId,
  });

  const lowStockItems = inventoryItems?.filter(item => item.current_stock <= item.minimum_stock) || [];
  const totalStockValue = inventoryItems?.reduce((sum, item) => sum + (item.current_stock * (item.unit_price || 0)), 0) || 0;
  const totalItems = inventoryItems?.length || 0;
  const totalMovements = stockMovements?.length || 0;

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <DashboardNav profile={profile} onSignOut={signOut} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Reports & Analytics
            </h1>
            <p className="text-gray-600 mt-2">Insights into your inventory performance and trends</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <GroupSelector />
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 3 months</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" className="hover:bg-blue-50 transition-colors">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {!currentGroupId ? (
          <Card className="shadow-lg">
            <CardContent className="text-center p-8">
              <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No group selected</h3>
              <p className="text-gray-600 mb-4">
                Please select an inventory group to view reports and analytics.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg hover:shadow-xl transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Total Items</CardTitle>
                  <BarChart3 className="h-4 w-4 opacity-90" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalItems}</div>
                  <p className="text-xs opacity-90">Active inventory items</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg hover:shadow-xl transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Stock Value</CardTitle>
                  <TrendingUp className="h-4 w-4 opacity-90" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${totalStockValue.toFixed(2)}</div>
                  <p className="text-xs opacity-90">Total inventory value</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg hover:shadow-xl transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Stock Movements</CardTitle>
                  <BarChart3 className="h-4 w-4 opacity-90" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalMovements}</div>
                  <p className="text-xs opacity-90">In selected period</p>
                </CardContent>
              </Card>

              <Card className={`${lowStockItems.length > 0 ? 'bg-gradient-to-r from-red-500 to-red-600' : 'bg-gradient-to-r from-gray-500 to-gray-600'} text-white shadow-lg hover:shadow-xl transition-shadow`}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium opacity-90">Low Stock Alerts</CardTitle>
                  <AlertTriangle className="h-4 w-4 opacity-90" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{lowStockItems.length}</div>
                  <p className="text-xs opacity-90">Items need restocking</p>
                </CardContent>
              </Card>
            </div>

            {/* Charts and Analytics */}
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3 bg-white shadow-sm">
                <TabsTrigger value="overview" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">Overview</TabsTrigger>
                <TabsTrigger value="movements" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">Stock Movements</TabsTrigger>
                <TabsTrigger value="alerts" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">Alerts</TabsTrigger>
              </TabsList>
              
              <TabsContent value="overview">
                {(itemsLoading || movementsLoading) ? (
                  <div className="flex items-center justify-center p-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : (
                  <ReportsCharts 
                    stockMovements={stockMovements || []} 
                    inventoryItems={inventoryItems || []} 
                  />
                )}
              </TabsContent>
              
              <TabsContent value="movements">
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>Recent Stock Movements</CardTitle>
                    <CardDescription>Latest transactions in your inventory</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {stockMovements && stockMovements.length > 0 ? (
                      <div className="space-y-4 max-h-96 overflow-y-auto">
                        {stockMovements.slice(0, 20).map((movement) => {
                          const item = inventoryItems?.find(i => i.id === movement.item_id);
                          return (
                            <div key={movement.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                              <div>
                                <h4 className="font-medium">{item?.name || 'Unknown Item'}</h4>
                                <p className="text-sm text-gray-600">
                                  {movement.movement_type.charAt(0).toUpperCase() + movement.movement_type.slice(1)} - {movement.quantity} units
                                </p>
                                {movement.notes && (
                                  <p className="text-xs text-gray-500 mt-1">{movement.notes}</p>
                                )}
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-gray-600">
                                  {new Date(movement.created_at).toLocaleDateString()}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {new Date(movement.created_at).toLocaleTimeString()}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-center text-gray-500 py-8">No stock movements recorded yet.</p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="alerts">
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <AlertTriangle className="mr-2 h-5 w-5 text-red-500" />
                      Low Stock Alerts
                    </CardTitle>
                    <CardDescription>Items that require immediate attention</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {lowStockItems.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="text-green-600 text-lg font-medium mb-2">All Good! 🎉</div>
                        <p className="text-gray-600">No items are currently running low on stock.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {lowStockItems.map((item) => (
                          <div key={item.id} className="border-l-4 border-red-500 bg-red-50 p-4 rounded-r-lg hover:bg-red-100 transition-colors">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-medium text-red-900">{item.name}</h4>
                                <p className="text-sm text-red-700">Current Stock: {item.current_stock}</p>
                                <p className="text-sm text-red-700">Minimum Required: {item.minimum_stock}</p>
                                {item.category && (
                                  <p className="text-xs text-red-600 mt-1">Category: {item.category}</p>
                                )}
                              </div>
                              <div className="bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs font-medium">
                                Need {item.minimum_stock - item.current_stock + 5}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </div>
  );
};

export default Reports;
