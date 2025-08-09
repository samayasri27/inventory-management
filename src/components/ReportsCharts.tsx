
import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface StockMovement {
  id: string;
  movement_type: string;
  quantity: number;
  created_at: string;
  item_id: string;
  notes?: string;
}

interface InventoryItem {
  id: string;
  name: string;
  current_stock: number;
  minimum_stock: number;
  category?: string;
}

interface ReportsChartsProps {
  stockMovements: StockMovement[];
  inventoryItems: InventoryItem[];
}

const CHART_COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#f97316'];

const ReportsCharts = ({ stockMovements, inventoryItems }: ReportsChartsProps) => {
  const stockTrendsData = useMemo(() => {
    const groupedByDate = stockMovements.reduce((acc, movement) => {
      const date = new Date(movement.created_at).toLocaleDateString();
      if (!acc[date]) {
        acc[date] = { date, stockIn: 0, stockOut: 0, adjustments: 0 };
      }
      
      if (movement.movement_type === 'in' || movement.movement_type === 'purchase') {
        acc[date].stockIn += movement.quantity;
      } else if (movement.movement_type === 'out' || movement.movement_type === 'sale') {
        acc[date].stockOut += movement.quantity;
      } else if (movement.movement_type === 'adjustment') {
        acc[date].adjustments += movement.quantity;
      }
      
      return acc;
    }, {} as Record<string, any>);

    return Object.values(groupedByDate).slice(-7); // Last 7 days
  }, [stockMovements]);

  const wastageData = useMemo(() => {
    const wastageMovements = stockMovements.filter(m => 
      m.movement_type === 'damage' || 
      m.movement_type === 'loss' || 
      (m.movement_type === 'adjustment' && m.quantity < 0)
    );

    const groupedByItem = wastageMovements.reduce((acc, movement) => {
      const item = inventoryItems.find(i => i.id === movement.item_id);
      const itemName = item?.name || 'Unknown Item';
      
      if (!acc[itemName]) {
        acc[itemName] = { name: itemName, quantity: 0 };
      }
      acc[itemName].quantity += Math.abs(movement.quantity);
      return acc;
    }, {} as Record<string, any>);

    return Object.values(groupedByItem);
  }, [stockMovements, inventoryItems]);

  const categoryDistribution = useMemo(() => {
    const categoryData = inventoryItems.reduce((acc, item) => {
      const category = item.category || 'Uncategorized';
      if (!acc[category]) {
        acc[category] = { name: category, value: 0 };
      }
      acc[category].value += item.current_stock;
      return acc;
    }, {} as Record<string, any>);

    return Object.values(categoryData);
  }, [inventoryItems]);

  const lowStockItems = useMemo(() => {
    return inventoryItems.filter(item => item.current_stock <= item.minimum_stock);
  }, [inventoryItems]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Stock Movement Trends */}
      <Card className="col-span-full">
        <CardHeader>
          <CardTitle>Stock Movement Trends (Last 7 Days)</CardTitle>
          <CardDescription>Track your daily stock movements</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stockTrendsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="stockIn" fill="#10b981" name="Stock In" />
              <Bar dataKey="stockOut" fill="#ef4444" name="Stock Out" />
              <Bar dataKey="adjustments" fill="#f59e0b" name="Adjustments" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Wastage Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Wastage Analysis</CardTitle>
          <CardDescription>Items lost due to damage, loss, or adjustments</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={wastageData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="quantity" fill="#ef4444" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Category Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Stock by Category</CardTitle>
          <CardDescription>Distribution of current stock across categories</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={categoryDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {categoryDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Low Stock Summary */}
      <Card className="col-span-full">
        <CardHeader>
          <CardTitle className="flex items-center">
            Low Stock Alert Summary
            {lowStockItems.length > 0 && (
              <span className="ml-2 bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                {lowStockItems.length} items
              </span>
            )}
          </CardTitle>
          <CardDescription>Items that need restocking</CardDescription>
        </CardHeader>
        <CardContent>
          {lowStockItems.length === 0 ? (
            <p className="text-green-600 font-medium">All items are adequately stocked! 🎉</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {lowStockItems.map((item) => (
                <div key={item.id} className="border border-red-200 rounded-lg p-4 bg-red-50">
                  <h4 className="font-medium text-red-900">{item.name}</h4>
                  <div className="text-sm text-red-700 mt-1">
                    Current: {item.current_stock} | Minimum: {item.minimum_stock}
                  </div>
                  <div className="text-xs text-red-600 mt-1">
                    Need: {item.minimum_stock - item.current_stock + 5} units (recommended)
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportsCharts;
