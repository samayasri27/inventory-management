
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowUpDown } from 'lucide-react';

export type SortOption = 'alphabetical' | 'stock_high' | 'stock_low' | 'updated' | 'expiry';

interface ItemSortOptionsProps {
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
}

const ItemSortOptions = ({ sortBy, onSortChange }: ItemSortOptionsProps) => {
  return (
    <div className="flex items-center space-x-2">
      <ArrowUpDown className="h-4 w-4 text-gray-500" />
      <Select value={sortBy} onValueChange={onSortChange}>
        <SelectTrigger className="w-48">
          <SelectValue placeholder="Sort by..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="alphabetical">Alphabetical</SelectItem>
          <SelectItem value="stock_high">Most Stock</SelectItem>
          <SelectItem value="stock_low">Low Stock First</SelectItem>
          <SelectItem value="updated">Recently Updated</SelectItem>
          <SelectItem value="expiry">Expiry Date</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default ItemSortOptions;
