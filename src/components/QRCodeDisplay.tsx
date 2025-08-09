
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Eye, Download, QrCode } from 'lucide-react';
import { generateQRCodeData, generateQRCodeSVG, downloadQRCode } from '@/utils/qrCodeGenerator';

interface QRCodeDisplayProps {
  itemId: string;
  itemName: string;
  sku?: string;
  value?: string;
}

const QRCodeDisplay = ({ itemId, itemName, sku, value }: QRCodeDisplayProps) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const qrData = generateQRCodeData(itemId, itemName);
  const qrSvg = generateQRCodeSVG(qrData);

  const handleDownload = () => {
    downloadQRCode(qrData, sku || itemName);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="p-1">
          <QrCode className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code - {itemName}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center space-y-4">
          <div 
            className="border rounded-lg p-4 bg-white"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="text-center">
            <p className="text-sm text-gray-600">SKU: {sku}</p>
            <p className="text-xs text-gray-500 mt-1">Scan to view item details</p>
          </div>
          <Button onClick={handleDownload} className="w-full">
            <Download className="mr-2 h-4 w-4" />
            Download QR Code
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QRCodeDisplay;
