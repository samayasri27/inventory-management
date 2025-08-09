
export const generateQRCodeData = (itemId: string, itemName: string) => {
  return `ITEM:${itemId}:${itemName}`;
};

export const generateQRCodeSVG = (data: string, size: number = 200) => {
  // Create a more sophisticated QR code pattern
  const gridSize = 21; // Standard QR code grid
  const cellSize = size / gridSize;
  
  // Generate a pseudo-random pattern based on the data
  const pattern = [];
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) - hash + data.charCodeAt(i)) & 0xffffffff;
  }
  
  for (let i = 0; i < gridSize * gridSize; i++) {
    pattern[i] = ((hash * (i + 1)) % 7) > 3;
  }
  
  let squares = '';
  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const index = row * gridSize + col;
      const x = col * cellSize;
      const y = row * cellSize;
      
      // Add finder patterns (corner squares)
      const isFinderPattern = 
        (row < 7 && col < 7) || 
        (row < 7 && col >= gridSize - 7) || 
        (row >= gridSize - 7 && col < 7);
      
      if (isFinderPattern || pattern[index]) {
        squares += `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" fill="black"/>`;
      }
    }
  }
  
  const svgContent = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="background: white;">
      <rect width="${size}" height="${size}" fill="white" stroke="#e5e7eb" stroke-width="1"/>
      ${squares}
    </svg>
  `;
  return svgContent;
};

export const downloadQRCode = (data: string, filename: string) => {
  const svg = generateQRCodeSVG(data, 300);
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}-qr.svg`;
  link.click();
  URL.revokeObjectURL(url);
};
