
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Download, FileText, FileSpreadsheet } from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface ExportOptionsProps {
  onExport?: () => void;
}

// Extend jsPDF type to include autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => void;
  }
}

const ExportOptions = ({ onExport }: ExportOptionsProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [exportType, setExportType] = useState('');
  const [format, setFormat] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { currentGroupId } = useInventoryGroups();

  const exportData = async () => {
    if (!exportType || !format || !user || !currentGroupId) return;

    setLoading(true);
    try {
      let data: any[] = [];
      let filename = '';
      let headers: string[] = [];

      switch (exportType) {
        case 'items':
          const { data: items } = await supabase
            .from('inventory_items')
            .select(`
              *,
              warehouse:warehouses(name)
            `)
            .eq('user_id', user.id)
            .eq('group_id', currentGroupId);
          
          data = items || [];
          filename = 'inventory-items';
          headers = ['Name', 'Category', 'SKU', 'Current Stock', 'Minimum Stock', 'Unit Price', 'Warehouse', 'Created Date'];
          break;

        case 'stock-history':
          const { data: stockHistory } = await supabase
            .from('stock_history')
            .select(`
              *,
              item:inventory_items(name)
            `)
            .eq('user_id', user.id)
            .eq('group_id', currentGroupId)
            .order('created_at', { ascending: false });
          
          data = stockHistory || [];
          filename = 'stock-history';
          headers = ['Item', 'Previous Stock', 'New Stock', 'Change Type', 'Reason', 'Date'];
          break;

        case 'purchase-orders':
          const { data: orders } = await supabase
            .from('purchase_orders')
            .select(`
              *,
              supplier:suppliers(name),
              warehouse:warehouses(name)
            `)
            .eq('user_id', user.id)
            .eq('group_id', currentGroupId);
          
          data = orders || [];
          filename = 'purchase-orders';
          headers = ['Order Number', 'Supplier', 'Status', 'Order Date', 'Expected Delivery', 'Total Amount', 'Warehouse'];
          break;

        case 'activity-logs':
          const { data: logs } = await supabase
            .from('activity_logs')
            .select('*')
            .eq('user_id', user.id)
            .eq('group_id', currentGroupId)
            .order('created_at', { ascending: false })
            .limit(1000);
          
          data = logs || [];
          filename = 'activity-logs';
          headers = ['Action Type', 'Description', 'Entity Type', 'Date'];
          break;
      }

      if (format === 'csv') {
        exportToCSV(data, headers, filename, exportType);
      } else if (format === 'pdf') {
        exportToPDF(data, headers, filename, exportType);
      }

      toast({
        title: "Export successful",
        description: `${exportType.replace('-', ' ')} exported as ${format.toUpperCase()}`,
      });

      setIsOpen(false);
      onExport?.();

    } catch (error: any) {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = (data: any[], headers: string[], filename: string, type: string) => {
    const csvContent = [
      headers.join(','),
      ...data.map(row => {
        switch (type) {
          case 'items':
            return [
              `"${row.name}"`,
              `"${row.category || ''}"`,
              `"${row.sku || ''}"`,
              row.current_stock,
              row.minimum_stock,
              row.unit_price || 0,
              `"${row.warehouse?.name || ''}"`,
              new Date(row.created_at).toLocaleDateString()
            ].join(',');
          
          case 'stock-history':
            return [
              `"${row.item?.name || ''}"`,
              row.previous_stock,
              row.new_stock,
              `"${row.change_type}"`,
              `"${row.reason || ''}"`,
              new Date(row.created_at).toLocaleString()
            ].join(',');
          
          case 'purchase-orders':
            return [
              `"${row.order_number}"`,
              `"${row.supplier?.name || ''}"`,
              `"${row.status}"`,
              new Date(row.order_date).toLocaleDateString(),
              row.expected_delivery ? new Date(row.expected_delivery).toLocaleDateString() : '',
              row.total_amount || 0,
              `"${row.warehouse?.name || ''}"`
            ].join(',');
          
          case 'activity-logs':
            return [
              `"${row.action_type}"`,
              `"${row.description}"`,
              `"${row.entity_type || ''}"`,
              new Date(row.created_at).toLocaleString()
            ].join(',');
          
          default:
            return '';
        }
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportToPDF = (data: any[], headers: string[], filename: string, type: string) => {
    try {
      const pdf = new jsPDF();
      
      // Add title
      pdf.setFontSize(18);
      pdf.text(`${filename.replace('-', ' ').toUpperCase()} Report`, 20, 20);
      
      // Add date
      pdf.setFontSize(10);
      pdf.text(`Generated on: ${new Date().toLocaleString()}`, 20, 30);

      // Prepare table data
      const tableData = data.map(row => {
        switch (type) {
          case 'items':
            return [
              row.name,
              row.category || '',
              row.sku || '',
              row.current_stock.toString(),
              row.minimum_stock.toString(),
              row.unit_price ? `$${row.unit_price}` : '$0',
              row.warehouse?.name || '',
              new Date(row.created_at).toLocaleDateString()
            ];
          
          case 'stock-history':
            return [
              row.item?.name || '',
              row.previous_stock.toString(),
              row.new_stock.toString(),
              row.change_type,
              row.reason || '',
              new Date(row.created_at).toLocaleString()
            ];
          
          case 'purchase-orders':
            return [
              row.order_number,
              row.supplier?.name || '',
              row.status,
              new Date(row.order_date).toLocaleDateString(),
              row.expected_delivery ? new Date(row.expected_delivery).toLocaleDateString() : '',
              row.total_amount ? `$${row.total_amount}` : '$0',
              row.warehouse?.name || ''
            ];
          
          case 'activity-logs':
            return [
              row.action_type,
              row.description,
              row.entity_type || '',
              new Date(row.created_at).toLocaleString()
            ];
          
          default:
            return [];
        }
      });

      // Add table
      pdf.autoTable({
        head: [headers],
        body: tableData,
        startY: 40,
        styles: { 
          fontSize: 8,
          cellPadding: 3
        },
        headStyles: { 
          fillColor: [59, 130, 246],
          textColor: 255,
          fontStyle: 'bold'
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245]
        },
        margin: { top: 40 }
      });

      // Save the PDF
      pdf.save(`${filename}-${new Date().toISOString().split('T')[0]}.pdf`);

    } catch (error) {
      console.error('PDF generation error:', error);
      toast({
        title: "PDF Export Error",
        description: "Failed to generate PDF. Please try CSV export instead.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex items-center shadow-sm hover:shadow-md transition-shadow">
          <Download className="h-4 w-4 mr-2" />
          Export Data
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Download className="h-5 w-5 mr-2" />
            Export Data
          </DialogTitle>
          <DialogDescription>
            Choose what to export and in which format
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Export Type</label>
            <Select value={exportType} onValueChange={setExportType}>
              <SelectTrigger>
                <SelectValue placeholder="Select data to export" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="items">📦 Inventory Items</SelectItem>
                <SelectItem value="stock-history">📊 Stock History</SelectItem>
                <SelectItem value="purchase-orders">🛒 Purchase Orders</SelectItem>
                <SelectItem value="activity-logs">📋 Activity Logs</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <label className="text-sm font-medium">Format</label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger>
                <SelectValue placeholder="Select format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">
                  <div className="flex items-center">
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    CSV (Excel Compatible)
                  </div>
                </SelectItem>
                <SelectItem value="pdf">
                  <div className="flex items-center">
                    <FileText className="h-4 w-4 mr-2" />
                    PDF Report
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Button 
            onClick={exportData} 
            disabled={!exportType || !format || loading}
            className="w-full"
          >
            {loading ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExportOptions;
