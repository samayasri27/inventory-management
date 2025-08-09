
export type ExpiryStatus = 'good' | 'warning' | 'expired' | 'none';

export const getExpiryStatus = (expiryDate: string | null): ExpiryStatus => {
  if (!expiryDate) return 'none';
  
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 7) return 'warning';
  return 'good';
};

export const getExpiryColor = (status: ExpiryStatus): string => {
  switch (status) {
    case 'expired': return 'border-red-500 bg-red-50';
    case 'warning': return 'border-yellow-500 bg-yellow-50';
    case 'good': return 'border-green-200';
    case 'none': return '';
  }
};

export const getExpiryIcon = (status: ExpiryStatus): string => {
  switch (status) {
    case 'expired': return '🔴';
    case 'warning': return '🟡';
    case 'good': return '🟢';
    case 'none': return '';
  }
};
