
export const generateSKU = (itemName: string, category?: string) => {
  const timestamp = Date.now().toString().slice(-6);
  const namePrefix = itemName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  const categoryPrefix = category ? category.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2) : 'GEN';
  
  return `${categoryPrefix}-${namePrefix}-${timestamp}`;
};
