
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus, BarChart3 } from 'lucide-react';

interface ForecastData {
  itemId: string;
  itemName: string;
  currentStock: number;
  averageMonthlyUsage: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  forecastedDemand: number;
  recommendedReorderPoint: number;
  stockoutRisk: 'low' | 'medium' | 'high';
}

interface DemandForecastingProps {
  inventoryItems: any[];
  stockMovements: any[];
}

const DemandForecasting = ({ inventoryItems, stockMovements }: DemandForecastingProps) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState<'30' | '60' | '90'>('30');

  // Calculate demand forecasting data
  const calculateForecastData = (): ForecastData[] => {
    return inventoryItems.map(item => {
      // Get stock movements for this item in the selected timeframe
      const itemMovements = stockMovements.filter(movement => 
        movement.item_id === item.id && 
        movement.movement_type === 'out' &&
        new Date(movement.created_at) >= new Date(Date.now() - parseInt(selectedTimeframe) * 24 * 60 * 60 * 1000)
      );

      const totalUsage = itemMovements.reduce((sum, movement) => sum + movement.quantity, 0);
      const averageMonthlyUsage = (totalUsage / parseInt(selectedTimeframe)) * 30;
      
      // Simple trend calculation based on first half vs second half usage
      const halfPoint = new Date(Date.now() - (parseInt(selectedTimeframe) / 2) * 24 * 60 * 60 * 1000);
      const recentUsage = itemMovements
        .filter(movement => new Date(movement.created_at) >= halfPoint)
        .reduce((sum, movement) => sum + movement.quantity, 0);
      const olderUsage = totalUsage - recentUsage;
      
      let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
      if (recentUsage > olderUsage * 1.2) trend = 'increasing';
      else if (recentUsage < olderUsage * 0.8) trend = 'decreasing';

      // Forecast next month's demand with trend adjustment
      let forecastedDemand = averageMonthlyUsage;
      if (trend === 'increasing') forecastedDemand *= 1.3;
      else if (trend === 'decreasing') forecastedDemand *= 0.7;

      // Calculate recommended reorder point (forecast + safety stock)
      const recommendedReorderPoint = Math.ceil(forecastedDemand * 1.5);

      // Determine stockout risk
      let stockoutRisk: 'low' | 'medium' | 'high' = 'low';
      if (item.current_stock <= averageMonthlyUsage * 0.5) stockoutRisk = 'high';
      else if (item.current_stock <= averageMonthlyUsage) stockoutRisk = 'medium';

      return {
        itemId: item.id,
        itemName: item.name,
        currentStock: item.current_stock,
        averageMonthlyUsage: Math.round(averageMonthlyUsage),
        trend,
        forecastedDemand: Math.round(forecastedDemand),
        recommendedReorderPoint,
        stockoutRisk
      };
    }).filter(item => item.averageMonthlyUsage > 0);
  };

  const forecastData = calculateForecastData();

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing': return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'decreasing': return <TrendingDown className="h-4 w-4 text-red-600" />;
      default: return <Minus className="h-4 w-4 text-gray-600" />;
    }
  };

  const getRiskBadge = (risk: string) => {
    const variants = {
      low: 'default',
      medium: 'secondary',
      high: 'destructive'
    } as const;
    return <Badge variant={variants[risk as keyof typeof variants]}>{risk.toUpperCase()}</Badge>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <BarChart3 className="h-5 w-5 mr-2" />
          Demand Forecasting
        </CardTitle>
        <CardDescription>
          Predictive analysis based on usage patterns
        </CardDescription>
        <div className="flex space-x-2">
          {['30', '60', '90'].map(days => (
            <button
              key={days}
              onClick={() => setSelectedTimeframe(days as any)}
              className={`px-3 py-1 text-sm rounded ${
                selectedTimeframe === days 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {days} days
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {forecastData.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            No usage data available for forecasting. Start tracking stock movements to see predictions.
          </p>
        ) : (
          <div className="space-y-4">
            {forecastData.slice(0, 10).map(item => (
              <div key={item.itemId} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <h4 className="font-medium">{item.itemName}</h4>
                  <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                    <span>Current: {item.currentStock}</span>
                    <span>Avg Monthly: {item.averageMonthlyUsage}</span>
                    <span>Forecast: {item.forecastedDemand}</span>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-1">
                    {getTrendIcon(item.trend)}
                    <span className="text-sm capitalize">{item.trend}</span>
                  </div>
                  {getRiskBadge(item.stockoutRisk)}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DemandForecasting;
