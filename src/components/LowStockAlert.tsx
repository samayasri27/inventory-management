
import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

interface LowStockAlertProps {
  itemName: string;
  currentStock: number;
  minimumStock: number;
  variant?: 'inline' | 'card';
}

const LowStockAlert = ({ itemName, currentStock, minimumStock, variant = 'inline' }: LowStockAlertProps) => {
  if (currentStock > minimumStock) return null;

  if (variant === 'inline') {
    return (
      <Badge variant="destructive" className="text-xs animate-pulse">
        <AlertTriangle className="h-3 w-3 mr-1" />
        Low Stock
      </Badge>
    );
  }

  return (
    <Alert variant="destructive" className="mb-4">
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription>
        <strong>{itemName}</strong> is running low on stock. 
        Current: {currentStock}, Minimum: {minimumStock}
      </AlertDescription>
    </Alert>
  );
};

export default LowStockAlert;
