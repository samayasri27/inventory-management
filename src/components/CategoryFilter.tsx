
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Plus, Filter } from 'lucide-react';

interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string | null;
  onCategorySelect: (category: string | null) => void;
  onCategoryChange?: (category: string) => void;
  onCreateCategory?: (category: string) => void;
  showAsDropdown?: boolean;
}

const CategoryFilter = ({ 
  categories, 
  selectedCategory, 
  onCategorySelect,
  onCategoryChange,
  onCreateCategory,
  showAsDropdown = false
}: CategoryFilterProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  const handleCreateCategory = () => {
    if (newCategory.trim() && onCreateCategory) {
      onCreateCategory(newCategory.trim());
      setNewCategory('');
      setIsCreating(false);
    }
  };

  const handleCategoryClick = (category: string | null) => {
    onCategorySelect(category);
    if (onCategoryChange && category) {
      onCategoryChange(category);
    }
  };

  const handleSelectChange = (value: string) => {
    if (value === 'add-new') {
      setIsCreating(true);
    } else if (value === 'all') {
      handleCategoryClick(null);
    } else {
      handleCategoryClick(value);
    }
  };

  if (showAsDropdown) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-700">Filter by Category</h3>
        </div>

        <Select value={selectedCategory || 'all'} onValueChange={handleSelectChange}>
          <SelectTrigger className="w-full">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
            {onCreateCategory && (
              <SelectItem value="add-new" className="text-blue-600">
                <Plus className="h-4 w-4 mr-2" />
                Add New Category
              </SelectItem>
            )}
          </SelectContent>
        </Select>

        {/* Add New Category Dialog */}
        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Category</DialogTitle>
              <DialogDescription>
                Create a new category for your inventory items
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="categoryName">Category Name</Label>
                <Input
                  id="categoryName"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Enter category name"
                  onKeyPress={(e) => e.key === 'Enter' && handleCreateCategory()}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreating(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateCategory} disabled={!newCategory.trim()}>
                Add Category
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Original badge-style implementation
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700">Categories</h3>
        {onCreateCategory && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCreating(true)}
            className="h-6 px-2"
          >
            <Plus className="h-3 w-3" />
          </Button>
        )}
      </div>

      {isCreating && (
        <div className="flex space-x-2">
          <Input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Category name"
            className="h-8"
            onKeyPress={(e) => e.key === 'Enter' && handleCreateCategory()}
          />
          <Button size="sm" onClick={handleCreateCategory} className="h-8">
            Add
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setIsCreating(false)}
            className="h-8"
          >
            Cancel
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Badge
          variant={selectedCategory === null ? "default" : "outline"}
          className="cursor-pointer"
          onClick={() => handleCategoryClick(null)}
        >
          All Items
        </Badge>
        
        {categories.map((category) => (
          <Badge
            key={category}
            variant={selectedCategory === category ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => handleCategoryClick(category)}
          >
            {category}
          </Badge>
        ))}
      </div>
    </div>
  );
};

export default CategoryFilter;
