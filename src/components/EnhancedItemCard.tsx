
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Package, 
  AlertTriangle, 
  Star,
  StarOff,
  Boxes
} from 'lucide-react';
import QRCodeDisplay from '@/components/QRCodeDisplay';
import StockOperations from '@/components/StockOperations';
import AdvancedStockOperations from '@/components/AdvancedStockOperations';
import StockRollback from '@/components/StockRollback';
import StockHistory from '@/components/StockHistory';
import PrintableItemSheet from '@/components/PrintableItemSheet';
import ExpiryIndicator from '@/components/ExpiryIndicator';
import { useUserRole } from '@/hooks/useUserRole';
import { useItemBookmarks } from '@/hooks/useItemBookmarks';
import { useProfile } from '@/hooks/useProfile';
import { getExpiryStatus, getExpiryColor } from '@/utils/expiryStatus';
import { useQueryClient } from '@tanstack/react-query';

interface EnhancedItemCardProps {
  item: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    current_stock: number;
    minimum_stock: number;
    unit_price: number | null;
    sku: string | null;
    unit_of_measure: string | null;
    expiry_date: string | null;
    warehouse?: { name: string };
  };
  showWarehouse?: boolean;
  showBookmarkedOnly?: boolean;
}

const EnhancedItemCard = ({ item, showWarehouse = false, showBookmarkedOnly = false }: EnhancedItemCardProps) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { canViewPricing, canViewQRCode, canManageItems } = useUserRole();
  const { isBookmarked, toggleBookmark, isToggling } = useItemBookmarks();
  const { profile } = useProfile();
  const queryClient = useQueryClient();
  
  const isLowStock = item.current_stock <= item.minimum_stock;
  const expiryStatus = getExpiryStatus(item.expiry_date);
  const expiryColorClass = getExpiryColor(expiryStatus);
  const itemIsBookmarked = isBookmarked(item.id);
  
  // Hide warehouse features for individual users
  const shouldShowWarehouse = showWarehouse && profile?.user_type === 'business';

  // Filter out non-bookmarked items when showBookmarkedOnly is true
  if (showBookmarkedOnly && !itemIsBookmarked) {
    return null;
  }

  const handleStockUpdate = () => {
    queryClient.invalidateQueries({ queryKey: ['inventory-items'] });
  };

  return (
    <Card className={`relative hover:shadow-lg transition-all duration-300 ${expiryColorClass} ${isLowStock ? 'ring-2 ring-orange-200' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-600 flex-shrink-0" />
              <span className="truncate">{item.name}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleBookmark(item.id)}
                disabled={isToggling}
                className="ml-auto p-1 h-6 w-6"
              >
                {itemIsBookmarked ? (
                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                ) : (
                  <StarOff className="h-4 w-4 text-gray-400" />
                )}
              </Button>
            </CardTitle>
            
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-xs">
                {item.category}
              </Badge>
              
              {item.sku && (
                <Badge variant="outline" className="text-xs">
                  {item.sku}
                </Badge>
              )}
              
              <ExpiryIndicator expiryDate={item.expiry_date} />
            </div>
          </div>
          
          {canViewQRCode && (
            <div className="ml-3 flex-shrink-0">
              <QRCodeDisplay itemId={item.id} itemName={item.name} />
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Stock Information */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-gray-500">Current Stock</p>
            <p className={`font-semibold ${isLowStock ? 'text-orange-600' : 'text-green-600'}`}>
              {item.current_stock} {item.unit_of_measure || 'units'}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-500">Minimum Stock</p>
            <p className="font-medium text-gray-900">
              {item.minimum_stock} {item.unit_of_measure || 'units'}
            </p>
          </div>
        </div>

        {/* Price and Warehouse Info */}
        <div className="space-y-2">
          {canViewPricing && item.unit_price && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Unit Price:</span>
              <span className="font-medium text-gray-900">${item.unit_price.toFixed(2)}</span>
            </div>
          )}
          
          {shouldShowWarehouse && item.warehouse && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Warehouse:</span>
              <span className="text-sm text-gray-900">{item.warehouse.name}</span>
            </div>
          )}
        </div>

        {/* Description */}
        {item.description && (
          <p className="text-sm text-gray-600 line-clamp-2">{item.description}</p>
        )}

        {/* Alerts */}
        {isLowStock && (
          <div className="flex items-center gap-2 p-2 bg-orange-50 border border-orange-200 rounded-md">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <span className="text-sm text-orange-800">Low Stock Alert</span>
          </div>
        )}

        {/* Action Buttons */}
        {canManageItems && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <StockOperations 
                itemId={item.id}
                itemName={item.name}
                currentStock={item.current_stock}
                onStockUpdate={handleStockUpdate}
              />
              <StockHistory itemId={item.id} itemName={item.name} />
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <StockRollback 
                itemId={item.id} 
                itemName={item.name} 
                currentStock={item.current_stock} 
              />
              <PrintableItemSheet item={item} />
            </div>
            
            <div className="flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="text-xs"
              >
                {showAdvanced ? 'Hide' : 'Show'} Advanced Options
              </Button>
            </div>
            
            {showAdvanced && (
              <div className="pt-2 border-t border-gray-200">
                <AdvancedStockOperations 
                  item={item} 
                  onStockUpdate={handleStockUpdate}
                />
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EnhancedItemCard;
