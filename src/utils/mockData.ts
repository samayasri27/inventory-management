/**
 * Comprehensive Mock Data for Demo Mode
 * Realistic sample data to showcase all app features
 */

import { DEMO_USER_ID, DEMO_GROUP_ID } from './demoMode';

// Helper function to generate dates
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

// Mock Inventory Groups
export const mockInventoryGroups = [
  {
    id: DEMO_GROUP_ID,
    name: 'Demo Warehouse',
    description: 'Main warehouse for demo inventory',
    is_default: true,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(30),
    updated_at: daysAgo(5),
  }
];

// Mock Warehouses
export const mockWarehouses = [
  {
    id: 'warehouse-1',
    name: 'Main Warehouse',
    description: 'Primary storage facility',
    address: '123 Industrial Blvd, Tech City, TC 12345',
    is_default: true,
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(25),
    updated_at: daysAgo(10),
  },
  {
    id: 'warehouse-2',
    name: 'Overflow Storage',
    description: 'Secondary warehouse for excess inventory',
    address: '456 Storage Dr, Tech City, TC 12346',
    is_default: false,
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(20),
    updated_at: daysAgo(8),
  }
];

// Mock Suppliers
export const mockSuppliers = [
  {
    id: 'supplier-1',
    name: 'TechCorp Industries',
    contact_person: 'John Smith',
    email: 'john.smith@techcorp.com',
    phone: '+1-555-0123',
    address: '789 Innovation Ave, Silicon Valley, SV 54321',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(45),
    updated_at: daysAgo(15),
  },
  {
    id: 'supplier-2',
    name: 'Global Electronics Supply',
    contact_person: 'Sarah Johnson',
    email: 's.johnson@globalelectronics.com',
    phone: '+1-555-0456',
    address: '321 Circuit Rd, Electronics Hub, EH 98765',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(40),
    updated_at: daysAgo(12),
  },
  {
    id: 'supplier-3',
    name: 'Office Solutions Ltd',
    contact_person: 'Mike Rodriguez',
    email: 'm.rodriguez@officesolutions.com',
    phone: '+1-555-0789',
    address: '654 Business Park, Commerce City, CC 13579',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(35),
    updated_at: daysAgo(7),
  }
];

// Mock Inventory Items
export const mockInventoryItems = [
  {
    id: 'item-1',
    name: 'Wireless Bluetooth Headphones Pro',
    description: 'High-quality noise-canceling headphones with 30-hour battery life',
    category: 'Electronics',
    current_stock: 45,
    minimum_stock: 10,
    unit_price: 199.99,
    unit_of_measure: 'piece',
    sku: 'WBH-PRO-001',
    expiry_date: null,
    supplier_id: 'supplier-1',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(30),
    updated_at: daysAgo(2),
  },
  {
    id: 'item-2',
    name: 'USB-C Fast Charging Cable 6ft',
    description: '100W fast charging cable with braided design',
    category: 'Electronics',
    current_stock: 8,
    minimum_stock: 25,
    unit_price: 24.99,
    unit_of_measure: 'piece',
    sku: 'USB-C-6FT-100W',
    expiry_date: null,
    supplier_id: 'supplier-1',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(28),
    updated_at: daysAgo(1),
  },
  {
    id: 'item-3',
    name: 'Ergonomic Laptop Stand',
    description: 'Adjustable aluminum laptop stand with ventilation',
    category: 'Office Supplies',
    current_stock: 3,
    minimum_stock: 8,
    unit_price: 79.99,
    unit_of_measure: 'piece',
    sku: 'ELS-ALU-ADJ',
    expiry_date: null,
    supplier_id: 'supplier-3',
    warehouse_id: 'warehouse-2',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(25),
    updated_at: daysAgo(3),
  },
  {
    id: 'item-4',
    name: 'Hand Sanitizer 500ml',
    description: '70% alcohol-based hand sanitizer with aloe vera',
    category: 'Health & Safety',
    current_stock: 156,
    minimum_stock: 50,
    unit_price: 8.99,
    unit_of_measure: 'bottle',
    sku: 'HS-500ML-AV',
    expiry_date: '2025-12-31',
    supplier_id: 'supplier-2',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(20),
    updated_at: daysAgo(5),
  },
  {
    id: 'item-5',
    name: 'Premium A4 Printer Paper',
    description: 'High-quality multipurpose printer paper, 500 sheets',
    category: 'Office Supplies',
    current_stock: 89,
    minimum_stock: 20,
    unit_price: 12.99,
    unit_of_measure: 'ream',
    sku: 'PP-A4-PREM-500',
    expiry_date: null,
    supplier_id: 'supplier-3',
    warehouse_id: 'warehouse-2',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(18),
    updated_at: daysAgo(4),
  },
  {
    id: 'item-6',
    name: 'LED Desk Lamp with USB Charging',
    description: 'Adjustable LED desk lamp with built-in USB ports',
    category: 'Office Equipment',
    current_stock: 15,
    minimum_stock: 5,
    unit_price: 89.99,
    unit_of_measure: 'piece',
    sku: 'LED-DESK-USB-001',
    expiry_date: null,
    supplier_id: 'supplier-2',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(15),
    updated_at: daysAgo(6),
  },
  {
    id: 'item-7',
    name: 'Coffee Beans Espresso Blend 1kg',
    description: 'Premium dark roast espresso beans from Colombia',
    category: 'Beverages',
    current_stock: 24,
    minimum_stock: 12,
    unit_price: 32.99,
    unit_of_measure: 'bag',
    sku: 'CB-ESP-COL-1KG',
    expiry_date: '2024-06-15',
    supplier_id: 'supplier-3',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(12),
    updated_at: daysAgo(2),
  },
  {
    id: 'item-8',
    name: 'Wireless Gaming Mouse',
    description: 'High-precision gaming mouse with RGB lighting',
    category: 'Electronics',
    current_stock: 67,
    minimum_stock: 15,
    unit_price: 149.99,
    unit_of_measure: 'piece',
    sku: 'WGM-RGB-HP',
    expiry_date: null,
    supplier_id: 'supplier-1',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(10),
    updated_at: daysAgo(1),
  },
];

// Mock Stock Movements
export const mockStockMovements = [
  {
    id: 'movement-1',
    item_id: 'item-1',
    movement_type: 'in',
    quantity: 50,
    unit_price: 199.99,
    notes: 'Initial stock received from supplier',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(30),
  },
  {
    id: 'movement-2',
    item_id: 'item-1',
    movement_type: 'out',
    quantity: 5,
    unit_price: 199.99,
    notes: 'Sold to corporate client',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(5),
  },
  {
    id: 'movement-3',
    item_id: 'item-2',
    movement_type: 'in',
    quantity: 100,
    unit_price: 24.99,
    notes: 'Bulk order received',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(28),
  },
  {
    id: 'movement-4',
    item_id: 'item-2',
    movement_type: 'out',
    quantity: 92,
    unit_price: 24.99,
    notes: 'High demand - multiple orders fulfilled',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(2),
  },
  {
    id: 'movement-5',
    item_id: 'item-3',
    movement_type: 'in',
    quantity: 20,
    unit_price: 79.99,
    notes: 'New product line introduction',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(25),
  },
  {
    id: 'movement-6',
    item_id: 'item-3',
    movement_type: 'out',
    quantity: 17,
    unit_price: 79.99,
    notes: 'Office equipment upgrade orders',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(10),
  },
];

// Mock Purchase Orders
export const mockPurchaseOrders = [
  {
    id: 'po-1',
    order_number: 'PO-2024-001',
    order_date: daysAgo(15),
    expected_delivery: daysAgo(5),
    received_date: daysAgo(3),
    status: 'received',
    total_amount: 4999.99,
    notes: 'Quarterly electronics restocking',
    supplier_id: 'supplier-1',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(20),
    updated_at: daysAgo(3),
  },
  {
    id: 'po-2',
    order_number: 'PO-2024-002',
    order_date: daysAgo(8),
    expected_delivery: daysFromNow(2),
    received_date: null,
    status: 'pending',
    total_amount: 1299.99,
    notes: 'Office supplies replenishment',
    supplier_id: 'supplier-3',
    warehouse_id: 'warehouse-2',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(8),
    updated_at: daysAgo(1),
  },
  {
    id: 'po-3',
    order_number: 'PO-2024-003',
    order_date: daysAgo(5),
    expected_delivery: daysFromNow(5),
    received_date: null,
    status: 'ordered',
    total_amount: 2899.99,
    notes: 'Safety equipment and sanitizers',
    supplier_id: 'supplier-2',
    warehouse_id: 'warehouse-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    created_at: daysAgo(5),
    updated_at: daysAgo(1),
  },
];

// Mock Stock History
export const mockStockHistory = [
  {
    id: 'history-1',
    item_id: 'item-1',
    user_id: DEMO_USER_ID,
    group_id: DEMO_GROUP_ID,
    previous_stock: 0,
    new_stock: 50,
    change_type: 'stock_in',
    reason: 'Initial inventory setup',
    created_at: daysAgo(30),
  },
  {
    id: 'history-2',
    item_id: 'item-1',
    user_id: DEMO_USER_ID,
    group_id: DEMO_GROUP_ID,
    previous_stock: 50,
    new_stock: 45,
    change_type: 'stock_out',
    reason: 'Sales order fulfillment',
    created_at: daysAgo(5),
  },
  {
    id: 'history-3',
    item_id: 'item-2',
    user_id: DEMO_USER_ID,
    group_id: DEMO_GROUP_ID,
    previous_stock: 0,
    new_stock: 100,
    change_type: 'stock_in',
    reason: 'Purchase order received',
    created_at: daysAgo(28),
  },
  {
    id: 'history-4',
    item_id: 'item-2',
    user_id: DEMO_USER_ID,
    group_id: DEMO_GROUP_ID,
    previous_stock: 100,
    new_stock: 8,
    change_type: 'stock_out',
    reason: 'High demand period - multiple orders',
    created_at: daysAgo(2),
  },
];

// Mock Activity Logs
export const mockActivityLogs = [
  {
    id: 'activity-1',
    action_type: 'create',
    description: 'Demo inventory group created',
    entity_type: 'inventory_group',
    entity_id: DEMO_GROUP_ID,
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    metadata: { entity_name: 'Demo Warehouse' },
    created_at: daysAgo(30),
  },
  {
    id: 'activity-2',
    action_type: 'stock_in',
    description: 'Added 50 units of Wireless Bluetooth Headphones Pro',
    entity_type: 'inventory_item',
    entity_id: 'item-1',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    metadata: { quantity: 50, item_name: 'Wireless Bluetooth Headphones Pro' },
    created_at: daysAgo(30),
  },
  {
    id: 'activity-3',
    action_type: 'low_stock_alert',
    description: 'Low stock alert for USB-C Fast Charging Cable 6ft (8 remaining)',
    entity_type: 'inventory_item',
    entity_id: 'item-2',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    metadata: { current_stock: 8, minimum_stock: 25, item_name: 'USB-C Fast Charging Cable 6ft' },
    created_at: daysAgo(2),
  },
  {
    id: 'activity-4',
    action_type: 'critical_stock_alert',
    description: 'Critical stock alert for Ergonomic Laptop Stand (3 remaining)',
    entity_type: 'inventory_item',
    entity_id: 'item-3',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    metadata: { current_stock: 3, minimum_stock: 8, item_name: 'Ergonomic Laptop Stand' },
    created_at: daysAgo(1),
  },
  {
    id: 'activity-5',
    action_type: 'purchase_order_created',
    description: 'Purchase order PO-2024-003 created for $2,899.99',
    entity_type: 'purchase_order',
    entity_id: 'po-3',
    group_id: DEMO_GROUP_ID,
    user_id: DEMO_USER_ID,
    metadata: { order_number: 'PO-2024-003', total_amount: 2899.99 },
    created_at: daysAgo(5),
  },
];

// Mock User Profile
export const mockProfile = {
  id: DEMO_USER_ID,
  full_name: 'Demo User',
  company_name: 'Demo Company Ltd.',
  user_type: 'business',
  created_at: daysAgo(60),
  updated_at: daysAgo(10),
};

// Mock User Roles
export const mockUserRoles = [
  {
    id: 'role-1',
    user_id: DEMO_USER_ID,
    role: 'owner' as const,
    group_id: DEMO_GROUP_ID,
    created_at: daysAgo(30),
  }
];

// Helper function to get low stock items
export const getLowStockItems = () => {
  return mockInventoryItems.filter(item => item.current_stock <= item.minimum_stock);
};

// Helper function to get expiring items
export const getExpiringItems = () => {
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  
  return mockInventoryItems.filter(item => {
    if (!item.expiry_date) return false;
    return new Date(item.expiry_date) <= thirtyDaysFromNow;
  });
};

// Helper function to get total inventory value
export const getTotalInventoryValue = () => {
  return mockInventoryItems.reduce((total, item) => {
    return total + (item.current_stock * (item.unit_price || 0));
  }, 0);
};
