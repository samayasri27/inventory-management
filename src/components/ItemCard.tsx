
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQueryClient } from '@tanstack/react-query';
import StockOperations from '@/components/StockOperations';
import AdvancedStockOperations from '@/components/AdvancedStockOperations';
import StockHistory from '@/components/StockHistory';
import StockRollback from '@/components/StockRollback';
import LowStockAlert from '@/components/LowStockAlert';
import { generateQRCodeSVG } from '@/utils/qrCodeGenerator';
import { Package, History, Undo2, QrCode } from 'lucide-react';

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
  warehouse?: { name: string };
}

interface ItemCardProps {
  item: InventoryItem;
  showWarehouse?: boolean;
}

const ItemCard = ({ item, showWarehouse = true }: ItemCardProps) => {
  const [showExpandedQR, setShowExpandedQR] = useState(false);
  const queryClient = useQueryClient();

  const qrData = `ITEM:${item.id}:${item.name}`;
  const smallQR = generateQRCodeSVG(qrData, 40);
  const largeQR = generateQRCodeSVG(qrData, 120);

  return (
    <Card className="h-full bg-white border border-gray-200 hover:shadow-xl hover:border-gray-300 transition-all duration-300 overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex justify-between items-start gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold text-gray-900 leading-tight mb-2 line-clamp-2">
              {item.name}
            </CardTitle>
            
            <div className="flex flex-wrap gap-1.5">
              {item.category && (
                <Badge variant="secondary" className="text-xs">
                  {item.category}
                </Badge>
              )}
              {item.sku && (
                <Badge variant="outline" className="text-xs font-mono">
                  {item.sku}
                </Badge>
              )}
              {showWarehouse && item.warehouse && (
                <Badge variant="outline" className="text-xs">
                  📍 {item.warehouse.name}
                </Badge>
              )}
            </div>
          </div>
          
          <div className="flex items-start gap-2 flex-shrink-0">
            <LowStockAlert 
              itemName={item.name}
              currentStock={item.current_stock}
              minimumStock={item.minimum_stock}
              variant="inline"
            />
            
            <button
              onClick={() => setShowExpandedQR(!showExpandedQR)}
              className="p-1 rounded-md hover:bg-gray-100 transition-colors"
              title="Toggle QR Code"
            >
              <div 
                className="w-[40px] h-[40px] border border-gray-200 rounded-md overflow-hidden hover:border-gray-300 transition-colors bg-white"
                dangerouslySetInnerHTML={{ __html: smallQR }}
              />
            </button>
          </div>
        </div>
        
        {item.description && (
          <p className="text-sm text-gray-600 line-clamp-2">
            {item.description}
          </p>
        )}
      </CardHeader>
      
      <CardContent className="pt-0 space-y-4">
        {/* Expanded QR Code */}
        {showExpandedQR && (
          <div className="bg-gray-50 rounded-lg border p-3 transition-all duration-300">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 flex items-center">
                <QrCode className="h-4 w-4 mr-2" />
                QR Code
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowExpandedQR(false)}
                className="h-6 px-2 text-xs"
              >
                Collapse
              </Button>
            </div>
            
            <div className="flex justify-center mb-2">
              <div 
                className="w-[120px] h-[120px] border border-gray-300 rounded-md overflow-hidden bg-white"
                dangerouslySetInnerHTML={{ __html: largeQR }}
              />
            </div>
            
            <p className="text-xs text-gray-500 text-center font-mono break-all">
              {qrData}
            </p>
          </div>
        )}
        
        {/* Stock Information Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 rounded-lg border border-blue-200">
            <span className="text-blue-700 text-xs font-medium block">Current Stock</span>
            <p className="text-xl font-bold text-blue-800">{item.current_stock}</p>
            <span className="text-xs text-blue-600">{item.unit_of_measure || 'units'}</span>
          </div>
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
            <span className="text-gray-700 text-xs font-medium block">Minimum</span>
            <p className="text-xl font-bold text-gray-800">{item.minimum_stock}</p>
            <span className="text-xs text-gray-600">{item.unit_of_measure || 'units'}</span>
          </div>
        </div>
        
        {/* Price Information */}
        {item.unit_price && (
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-3 rounded-lg border border-green-200">
            <span className="text-green-700 text-xs font-medium block">Unit Price</span>
            <p className="text-lg font-bold text-green-800">${item.unit_price.toFixed(2)}</p>
            <span className="text-xs text-green-600">per {item.unit_of_measure || 'unit'}</span>
          </div>
        )}
        
        {/* Action Buttons - Redesigned with proper spacing */}
        <div className="space-y-2 pt-2">
          {/* First row - Primary operations */}
          <div className="flex gap-2">
            <StockOperations 
              itemId={item.id}
              itemName={item.name}
              currentStock={item.current_stock}
              onStockUpdate={() => queryClient.invalidateQueries({ queryKey: ['inventory-items'] })}
            />
            <StockHistory itemId={item.id} itemName={item.name} />
          </div>
          
          {/* Second row - Advanced and rollback operations */}
          <div className="flex gap-2">
            <AdvancedStockOperations 
              item={item}
              onStockUpdate={() => queryClient.invalidateQueries({ queryKey: ['inventory-items'] })}
            />
            <StockRollback 
              itemId={item.id}
              itemName={item.name}
              currentStock={item.current_stock}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ItemCard;
