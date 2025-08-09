
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, ShoppingCart, AlertTriangle, Check, X } from 'lucide-react';

interface ReorderSuggestion {
  itemId: string;
  itemName: string;
  currentStock: number;
  minimumStock: number;
  suggestedQuantity: number;
  estimatedCost: number;
  priority: 'urgent' | 'medium' | 'low';
  reason: string;
  supplierId?: string;
  supplierName?: string;
}

interface AutoReorderSuggestionsProps {
  inventoryItems: any[];
  suppliers: any[];
  onCreateDraftOrder: (suggestions: ReorderSuggestion[]) => void;
}

const AutoReorderSuggestions = ({ inventoryItems, suppliers, onCreateDraftOrder }: AutoReorderSuggestionsProps) => {
  const [approvedSuggestions, setApprovedSuggestions] = useState<Set<string>>(new Set());

  // Calculate reorder suggestions
  const generateSuggestions = (): ReorderSuggestion[] => {
    return inventoryItems
      .filter(item => item.current_stock <= item.minimum_stock)
      .map(item => {
        const shortage = item.minimum_stock - item.current_stock;
        const safetyStock = Math.ceil(item.minimum_stock * 0.5);
        const suggestedQuantity = shortage + safetyStock;
        
        let priority: 'urgent' | 'medium' | 'low' = 'low';
        if (item.current_stock === 0) priority = 'urgent';
        else if (item.current_stock <= item.minimum_stock * 0.5) priority = 'medium';

        let reason = 'Below minimum stock level';
        if (item.current_stock === 0) reason = 'Out of stock';
        else if (item.current_stock <= item.minimum_stock * 0.3) reason = 'Critically low stock';

        const supplier = suppliers.find(s => s.id === item.supplier_id);

        return {
          itemId: item.id,
          itemName: item.name,
          currentStock: item.current_stock,
          minimumStock: item.minimum_stock,
          suggestedQuantity,
          estimatedCost: (item.unit_price || 0) * suggestedQuantity,
          priority,
          reason,
          supplierId: supplier?.id,
          supplierName: supplier?.name || 'No supplier assigned'
        };
      })
      .sort((a, b) => {
        const priorityOrder = { urgent: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });
  };

  const suggestions = generateSuggestions();

  const handleToggleApproval = (itemId: string) => {
    const newApproved = new Set(approvedSuggestions);
    if (newApproved.has(itemId)) {
      newApproved.delete(itemId);
    } else {
      newApproved.add(itemId);
    }
    setApprovedSuggestions(newApproved);
  };

  const handleCreateDraftOrders = () => {
    const approved = suggestions.filter(s => approvedSuggestions.has(s.itemId));
    onCreateDraftOrder(approved);
    setApprovedSuggestions(new Set());
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      urgent: 'destructive',
      medium: 'secondary',
      low: 'default'
    } as const;
    return <Badge variant={variants[priority as keyof typeof variants]}>{priority.toUpperCase()}</Badge>;
  };

  const totalEstimatedCost = suggestions
    .filter(s => approvedSuggestions.has(s.itemId))
    .reduce((sum, s) => sum + s.estimatedCost, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <RefreshCw className="h-5 w-5 mr-2" />
          Auto-Reorder Suggestions
        </CardTitle>
        <CardDescription>
          Smart recommendations based on stock levels and usage patterns
        </CardDescription>
      </CardHeader>
      <CardContent>
        {suggestions.length === 0 ? (
          <div className="text-center py-8">
            <Check className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">All items well stocked!</h3>
            <p className="text-gray-600">No reorder suggestions at this time.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {suggestions.length} item(s) need reordering. Review and approve suggestions to create draft purchase orders.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              {suggestions.map(suggestion => (
                <div 
                  key={suggestion.itemId} 
                  className={`p-4 border rounded-lg transition-colors ${
                    approvedSuggestions.has(suggestion.itemId) 
                      ? 'border-blue-200 bg-blue-50' 
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-medium">{suggestion.itemName}</h4>
                        {getPriorityBadge(suggestion.priority)}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">Current:</span> {suggestion.currentStock}
                        </div>
                        <div>
                          <span className="font-medium">Minimum:</span> {suggestion.minimumStock}
                        </div>
                        <div>
                          <span className="font-medium">Suggested:</span> {suggestion.suggestedQuantity}
                        </div>
                        <div>
                          <span className="font-medium">Est. Cost:</span> ${suggestion.estimatedCost.toFixed(2)}
                        </div>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{suggestion.reason}</p>
                      <p className="text-sm text-gray-500">Supplier: {suggestion.supplierName}</p>
                    </div>
                    <Button
                      variant={approvedSuggestions.has(suggestion.itemId) ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleToggleApproval(suggestion.itemId)}
                      className="ml-4"
                    >
                      {approvedSuggestions.has(suggestion.itemId) ? (
                        <><Check className="h-4 w-4 mr-1" /> Approved</>
                      ) : (
                        <><ShoppingCart className="h-4 w-4 mr-1" /> Approve</>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {approvedSuggestions.size > 0 && (
              <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div>
                  <h4 className="font-medium text-blue-900">
                    {approvedSuggestions.size} suggestion(s) approved
                  </h4>
                  <p className="text-sm text-blue-700">
                    Total estimated cost: ${totalEstimatedCost.toFixed(2)}
                  </p>
                </div>
                <Button onClick={handleCreateDraftOrders}>
                  Create Draft Orders
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AutoReorderSuggestions;
