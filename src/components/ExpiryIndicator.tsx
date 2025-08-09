
import { Calendar, AlertTriangle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getExpiryStatus, ExpiryStatus } from '@/utils/expiryStatus';

interface ExpiryIndicatorProps {
  expiryDate: string | null;
  size?: 'sm' | 'md';
}

const ExpiryIndicator = ({ expiryDate, size = 'sm' }: ExpiryIndicatorProps) => {
  if (!expiryDate) return null;
  
  const status = getExpiryStatus(expiryDate);
  const expiry = new Date(expiryDate);
  const today = new Date();
  const daysUntilExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  const getStatusConfig = (status: ExpiryStatus) => {
    switch (status) {
      case 'expired':
        return {
          icon: AlertTriangle,
          text: `Expired ${Math.abs(daysUntilExpiry)} days ago`,
          variant: 'destructive' as const,
          className: 'text-red-700 bg-red-100',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          text: `Expires in ${daysUntilExpiry} days`,
          variant: 'secondary' as const,
          className: 'text-yellow-700 bg-yellow-100',
        };
      case 'good':
        return {
          icon: CheckCircle,
          text: `Expires ${expiry.toLocaleDateString()}`,
          variant: 'secondary' as const,
          className: 'text-green-700 bg-green-100',
        };
      default:
        return null;
    }
  };

  const config = getStatusConfig(status);
  if (!config) return null;

  const { icon: Icon, text, className } = config;
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';

  return (
    <Badge variant="outline" className={`${className} text-xs ${size === 'sm' ? 'px-1 py-0' : 'px-2 py-1'}`}>
      <Icon className={`${iconSize} mr-1`} />
      {size === 'md' ? text : status === 'expired' ? 'Expired' : `${daysUntilExpiry}d`}
    </Badge>
  );
};

export default ExpiryIndicator;
