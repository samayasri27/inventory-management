
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calculator, TrendingUp, Package } from 'lucide-react';

interface StockValuationProps {
  inventoryItems: any[];
  stockMovements: any[];
  groupId: string;
  onValuationMethodChange: (method: 'fifo' | 'lifo' | 'average') => void;
}

const StockValuation = ({ inventoryItems, stockMovements, groupId, onValuationMethodChange }: StockValuationProps) => {
  const [valuationMethod, setValuationMethod] = useState<'fifo' | 'lifo' | 'average'>('average');

  const calculateValuation = (item: any, method: 'fifo' | 'lifo' | 'average') => {
    const itemMovements = stockMovements
      .filter(movement => movement.item_id === item.id && movement.unit_price)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    if (itemMovements.length === 0) {
      return {
        unitValue: item.unit_price || 0,
        totalValue: (item.unit_price || 0) * item.current_stock,
        method: 'current_price'
      };
    }

    let unitValue = 0;

    switch (method) {
      case 'fifo': {
        // First In, First Out - use oldest purchase prices
        const purchases = itemMovements.filter(m => m.movement_type === 'in');
        if (purchases.length > 0) {
          unitValue = purchases[0].unit_price;
        }
        break;
      }
      case 'lifo': {
        // Last In, First Out - use newest purchase prices
        const purchases = itemMovements.filter(m => m.movement_type === 'in');
        if (purchases.length > 0) {
          unitValue = purchases[purchases.length - 1].unit_price;
        }
        break;
      }
      case 'average': {
        // Weighted average cost
        const purchases = itemMovements.filter(m => m.movement_type === 'in');
        if (purchases.length > 0) {
          const totalCost = purchases.reduce((sum, p) => sum + (p.unit_price * p.quantity), 0);
          const totalQuantity = purchases.reduce((sum, p) => sum + p.quantity, 0);
          unitValue = totalQuantity > 0 ? totalCost / totalQuantity : 0;
        }
        break;
      }
    }

    return {
      unitValue: unitValue || item.unit_price || 0,
      totalValue: (unitValue || item.unit_price || 0) * item.current_stock,
      method
    };
  };

  const handleMethodChange = (method: 'fifo' | 'lifo' | 'average') => {
    setValuationMethod(method);
    onValuationMethodChange(method);
  };

  const valuatedItems = inventoryItems.map(item => ({
    ...item,
    valuation: calculateValuation(item, valuationMethod)
  }));

  const totalInventoryValue = valuatedItems.reduce((sum, item) => sum + item.valuation.totalValue, 0);
  const totalItems = valuatedItems.reduce((sum, item) => sum + item.current_stock, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Calculator className="h-5 w-5 mr-2" />
          Stock Valuation
        </CardTitle>
        <CardDescription>
          Calculate inventory value using different costing methods
        </CardDescription>
        <div className="flex items-center space-x-4">
          <label className="text-sm font-medium">Valuation Method:</label>
          <Select value={valuationMethod} onValueChange={handleMethodChange}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fifo">FIFO (First In, First Out)</SelectItem>
              <SelectItem value="lifo">LIFO (Last In, First Out)</SelectItem>
              <SelectItem value="average">Weighted Average Cost</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Total Value</p>
                <p className="text-2xl font-bold text-blue-900">${totalInventoryValue.toFixed(2)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-600" />
            </div>
          </div>
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600">Total Items</p>
                <p className="text-2xl font-bold text-green-900">{totalItems}</p>
              </div>
              <Package className="h-8 w-8 text-green-600" />
            </div>
          </div>
          <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">Avg. Unit Value</p>
                <p className="text-2xl font-bold text-purple-900">
                  ${totalItems > 0 ? (totalInventoryValue / totalItems).toFixed(2) : '0.00'}
                </p>
              </div>
              <Calculator className="h-8 w-8 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-medium">Item Valuations</h4>
          {valuatedItems.map(item => (
            <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex-1">
                <h5 className="font-medium">{item.name}</h5>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <span>Stock: {item.current_stock}</span>
                  <span>Unit Value: ${item.valuation.unitValue.toFixed(2)}</span>
                  <Badge variant="outline">{valuationMethod.toUpperCase()}</Badge>
                </div>
              </div>
              <div className="text-right">
                <p className="font-medium">${item.valuation.totalValue.toFixed(2)}</p>
                <p className="text-sm text-gray-500">Total Value</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default StockValuation;
