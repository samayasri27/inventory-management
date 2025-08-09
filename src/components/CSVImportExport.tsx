
import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Upload, FileText, AlertCircle } from 'lucide-react';

const CSVImportExport = () => {
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Fetch inventory items for export
  const { data: inventoryItems } = useQuery({
    queryKey: ['inventory-items-csv', user?.id, currentGroupId],
    queryFn: async () => {
      if (!user || !currentGroupId) return [];
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('user_id', user.id)
        .eq('group_id', currentGroupId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!currentGroupId,
  });

  const handleExport = async () => {
    if (!inventoryItems || inventoryItems.length === 0) {
      toast({
        title: "No data to export",
        description: "There are no inventory items to export",
        variant: "destructive",
      });
      return;
    }

    setExporting(true);
    try {
      // Prepare CSV data
      const headers = [
        'Name',
        'Description',
        'Category',
        'Current Stock',
        'Minimum Stock',
        'Unit Price',
        'SKU',
        'Unit of Measure'
      ];

      const csvData = inventoryItems.map(item => [
        item.name,
        item.description || '',
        item.category || '',
        item.current_stock.toString(),
        item.minimum_stock.toString(),
        item.unit_price?.toString() || '',
        item.sku || '',
        item.unit_of_measure || ''
      ]);

      // Create CSV content
      const csvContent = [
        headers.join(','),
        ...csvData.map(row => row.map(field => `"${field}"`).join(','))
      ].join('\n');

      // Download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `inventory_export_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Export completed",
        description: "Inventory data has been exported successfully",
      });

      setIsExportDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    if (!importFile || !user || !currentGroupId) {
      toast({
        title: "Error",
        description: "Please select a file to import",
        variant: "destructive",
      });
      return;
    }

    setImporting(true);
    try {
      // Read file content
      const text = await importFile.text();
      const lines = text.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        throw new Error('CSV file must contain at least a header row and one data row');
      }

      // Parse header
      const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
      
      // Validate required headers
      const requiredHeaders = ['Name', 'Category', 'Current Stock', 'Minimum Stock'];
      const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
      
      if (missingHeaders.length > 0) {
        throw new Error(`Missing required columns: ${missingHeaders.join(', ')}`);
      }

      // Parse data rows
      const dataRows = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.replace(/"/g, '').trim());
        const row: any = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        return row;
      });

      // Validate and prepare items for import
      const itemsToImport = [];
      const errors = [];

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNum = i + 2; // +2 because we start from 1 and skip header

        // Validate required fields
        if (!row.Name?.trim()) {
          errors.push(`Row ${rowNum}: Name is required`);
          continue;
        }

        if (!row.Category?.trim()) {
          errors.push(`Row ${rowNum}: Category is required`);
          continue;
        }

        const currentStock = parseInt(row['Current Stock']);
        const minimumStock = parseInt(row['Minimum Stock']);

        if (isNaN(currentStock) || currentStock < 0) {
          errors.push(`Row ${rowNum}: Current Stock must be a valid number >= 0`);
          continue;
        }

        if (isNaN(minimumStock) || minimumStock < 0) {
          errors.push(`Row ${rowNum}: Minimum Stock must be a valid number >= 0`);
          continue;
        }

        const item = {
          user_id: user.id,
          group_id: currentGroupId,
          name: row.Name.trim(),
          description: row.Description?.trim() || null,
          category: row.Category.trim(),
          current_stock: currentStock,
          minimum_stock: minimumStock,
          unit_price: row['Unit Price'] ? parseFloat(row['Unit Price']) : null,
          sku: row.SKU?.trim() || null,
          unit_of_measure: row['Unit of Measure']?.trim() || 'unit',
        };

        itemsToImport.push(item);
      }

      if (errors.length > 0) {
        throw new Error(`Validation errors:\n${errors.join('\n')}`);
      }

      if (itemsToImport.length === 0) {
        throw new Error('No valid items found to import');
      }

      // Import items in batches
      const batchSize = 100;
      let imported = 0;

      for (let i = 0; i < itemsToImport.length; i += batchSize) {
        const batch = itemsToImport.slice(i, i + batchSize);
        const { error } = await supabase
          .from('inventory_items')
          .insert(batch);

        if (error) throw error;
        imported += batch.length;
      }

      toast({
        title: "Import completed",
        description: `Successfully imported ${imported} items`,
      });

      setImportFile(null);
      setIsImportDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] });

    } catch (error: any) {
      toast({
        title: "Import failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      'Name',
      'Description',
      'Category',
      'Current Stock',
      'Minimum Stock',
      'Unit Price',
      'SKU',
      'Unit of Measure'
    ];

    const sampleData = [
      'Sample Item',
      'Sample description',
      'Electronics',
      '100',
      '10',
      '25.99',
      'SMPL001',
      'unit'
    ];

    const csvContent = [
      headers.join(','),
      sampleData.map(field => `"${field}"`).join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'inventory_import_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center">
          <FileText className="h-6 w-6 mr-2 text-blue-600" />
          CSV Import/Export
        </h2>
        <p className="text-gray-600">Import and export inventory data via CSV files</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Import Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Upload className="h-5 w-5 mr-2 text-green-600" />
              Import Data
            </CardTitle>
            <CardDescription>
              Upload a CSV file to import inventory items
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-yellow-50 p-3 rounded-lg">
              <div className="flex items-start">
                <AlertCircle className="h-4 w-4 text-yellow-600 mr-2 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium">Required columns:</p>
                  <p>Name, Category, Current Stock, Minimum Stock</p>
                </div>
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Button variant="outline" onClick={downloadTemplate} className="flex-1">
                Download Template
              </Button>
              <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="flex-1">
                    <Upload className="mr-2 h-4 w-4" />
                    Import CSV
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Import Inventory Data</DialogTitle>
                    <DialogDescription>
                      Select a CSV file to import inventory items
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="csvFile">CSV File</Label>
                      <Input
                        id="csvFile"
                        type="file"
                        accept=".csv"
                        onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                      />
                    </div>

                    {importFile && (
                      <div className="bg-blue-50 p-3 rounded-lg">
                        <p className="text-sm text-blue-800">
                          <strong>File:</strong> {importFile.name}
                        </p>
                        <p className="text-sm text-blue-800">
                          <strong>Size:</strong> {(importFile.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsImportDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleImport} disabled={importing || !importFile}>
                      {importing ? 'Importing...' : 'Import'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>

        {/* Export Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Download className="h-5 w-5 mr-2 text-blue-600" />
              Export Data
            </CardTitle>
            <CardDescription>
              Download your inventory data as a CSV file
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-blue-50 p-3 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Items to export:</strong> {inventoryItems?.length || 0}
              </p>
            </div>
            
            <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full">
                  <Download className="mr-2 h-4 w-4" />
                  Export to CSV
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Export Inventory Data</DialogTitle>
                  <DialogDescription>
                    Download all inventory items as a CSV file
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-sm text-green-800">
                      Ready to export <strong>{inventoryItems?.length || 0} items</strong> from your current inventory group.
                    </p>
                  </div>

                  <div className="text-sm text-gray-600">
                    <p><strong>Export includes:</strong></p>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      <li>Item names and descriptions</li>
                      <li>Categories and stock levels</li>
                      <li>Pricing and SKU information</li>
                      <li>Units of measure</li>
                    </ul>
                  </div>
                </div>

                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsExportDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleExport} disabled={exporting}>
                    {exporting ? 'Exporting...' : 'Download CSV'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CSVImportExport;
