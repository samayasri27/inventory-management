
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Printer, Download } from 'lucide-react';
import QRCodeDisplay from '@/components/QRCodeDisplay';

interface PrintableItemSheetProps {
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
}

const PrintableItemSheet = ({ item }: PrintableItemSheetProps) => {
  const handlePrint = () => {
    const printContent = document.getElementById('printable-item-sheet');
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Item Sheet - ${item.name}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              margin: 20px; 
              color: #333;
            }
            .item-sheet {
              max-width: 600px;
              border: 2px solid #ddd;
              border-radius: 8px;
              padding: 20px;
              background: white;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #eee;
              padding-bottom: 15px;
              margin-bottom: 20px;
            }
            .item-name {
              font-size: 24px;
              font-weight: bold;
              margin-bottom: 5px;
            }
            .item-sku {
              font-size: 14px;
              color: #666;
            }
            .content {
              display: grid;
              grid-template-columns: 1fr 120px;
              gap: 20px;
              align-items: start;
            }
            .details {
              display: grid;
              gap: 12px;
            }
            .detail-row {
              display: flex;
              justify-content: space-between;
              padding: 8px 0;
              border-bottom: 1px solid #f0f0f0;
            }
            .detail-label {
              font-weight: 600;
              color: #555;
            }
            .detail-value {
              color: #333;
            }
            .qr-section {
              text-align: center;
              border: 1px solid #ddd;
              border-radius: 4px;
              padding: 10px;
            }
            .qr-label {
              font-size: 12px;
              color: #666;
              margin-bottom: 5px;
            }
            .footer {
              margin-top: 20px;
              padding-top: 15px;
              border-top: 1px solid #eee;
              text-align: center;
              font-size: 12px;
              color: #888;
            }
            @media print {
              body { margin: 0; }
              .item-sheet { 
                border: none; 
                box-shadow: none;
                max-width: none;
              }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex-1">
          <Printer className="h-4 w-4 mr-1" />
          Print Sheet
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Print Item Sheet</DialogTitle>
        </DialogHeader>
        
        <div id="printable-item-sheet" className="item-sheet">
          <div className="header">
            <div className="item-name">{item.name}</div>
            {item.sku && <div className="item-sku">SKU: {item.sku}</div>}
          </div>
          
          <div className="content">
            <div className="details">
              <div className="detail-row">
                <span className="detail-label">Category:</span>
                <span className="detail-value">{item.category}</span>
              </div>
              
              <div className="detail-row">
                <span className="detail-label">Current Stock:</span>
                <span className="detail-value">{item.current_stock} {item.unit_of_measure || 'units'}</span>
              </div>
              
              <div className="detail-row">
                <span className="detail-label">Minimum Stock:</span>
                <span className="detail-value">{item.minimum_stock} {item.unit_of_measure || 'units'}</span>
              </div>
              
              {item.unit_price && (
                <div className="detail-row">
                  <span className="detail-label">Unit Price:</span>
                  <span className="detail-value">${item.unit_price.toFixed(2)}</span>
                </div>
              )}
              
              {item.expiry_date && (
                <div className="detail-row">
                  <span className="detail-label">Expiry Date:</span>
                  <span className="detail-value">{new Date(item.expiry_date).toLocaleDateString()}</span>
                </div>
              )}
              
              {item.warehouse && (
                <div className="detail-row">
                  <span className="detail-label">Warehouse:</span>
                  <span className="detail-value">{item.warehouse.name}</span>
                </div>
              )}
              
              {item.description && (
                <div className="detail-row">
                  <span className="detail-label">Description:</span>
                  <span className="detail-value">{item.description}</span>
                </div>
              )}
            </div>
            
            <div className="qr-section">
              <div className="qr-label">Scan for Details</div>
              <QRCodeDisplay itemId={item.id} itemName={item.name} />
            </div>
          </div>
          
          <div className="footer">
            Generated on {new Date().toLocaleDateString()} • Item ID: {item.id}
          </div>
        </div>
        
        <div className="flex justify-end space-x-2 mt-4">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PrintableItemSheet;
