
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { 
  AlertTriangle, 
  Package, 
  TrendingDown, 
  Download,
  FileText
} from 'lucide-react';

const SimplifiedReports = () => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const [downloading, setDownloading] = useState(false);

  const { data: reportData } = useQuery({
    queryKey: ['simplified-reports', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return null;
      
      const { data: items, error } = await supabase
        .from('inventory_items')
        .select('id, name, category, current_stock, minimum_stock, unit_of_measure')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (error) throw error;

      const totalItems = items.length;
      const lowStockItems = items.filter(item => item.current_stock <= item.minimum_stock);
      const totalStock = items.reduce((sum, item) => sum + item.current_stock, 0);
      const categories = [...new Set(items.map(item => item.category))].length;

      return {
        totalItems,
        lowStockItems,
        totalStock,
        categories,
        items
      };
    },
    enabled: !!user && !!currentGroupId,
  });

  const downloadCSV = async () => {
    if (!reportData?.items) return;
    
    setDownloading(true);
    try {
      const csvContent = [
        ['Item Name', 'Category', 'Current Stock', 'Minimum Stock', 'Unit of Measure', 'Status'],
        ...reportData.items.map(item => [
          item.name,
          item.category,
          item.current_stock,
          item.minimum_stock,
          item.unit_of_measure || 'units',
          item.current_stock <= item.minimum_stock ? 'Low Stock' : 'In Stock'
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  if (!reportData) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.totalItems}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{reportData.lowStockItems.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stock Units</CardTitle>
            <TrendingDown className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.totalStock}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <FileText className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.categories}</div>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alert */}
      {reportData.lowStockItems.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="text-orange-800 flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2" />
              Low Stock Alert
            </CardTitle>
            <CardDescription className="text-orange-700">
              The following items need restocking:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {reportData.lowStockItems.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-2 px-3 bg-white rounded border border-orange-200">
                  <div>
                    <span className="font-medium">{item.name}</span>
                    <span className="text-sm text-gray-600 ml-2">({item.category})</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-orange-600 font-medium">{item.current_stock}</span>
                    <span className="text-gray-500"> / {item.minimum_stock} min</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Reports</CardTitle>
          <CardDescription>
            Download your inventory data in different formats
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button 
              onClick={downloadCSV}
              disabled={downloading}
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              {downloading ? 'Downloading...' : 'Download CSV'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SimplifiedReports;
