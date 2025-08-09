/**
 * Demo Data Service
 * Provides mock data responses that mirror Supabase query patterns
 */

import { isDemoModeEnabled, DEMO_USER_ID, DEMO_GROUP_ID } from './demoMode';
import {
  mockInventoryGroups,
  mockWarehouses,
  mockSuppliers,
  mockInventoryItems,
  mockStockMovements,
  mockPurchaseOrders,
  mockStockHistory,
  mockActivityLogs,
  mockProfile,
  mockUserRoles,
  getLowStockItems,
  getExpiringItems,
  getTotalInventoryValue,
} from './mockData';

/**
 * Simulates a Supabase query response
 */
interface MockQueryResponse<T> {
  data: T;
  error: null;
}

/**
 * Simulates a Supabase error response
 */
interface MockErrorResponse {
  data: null;
  error: { message: string };
}

/**
 * Generic mock query builder that mimics Supabase's query interface
 */
class MockQueryBuilder<T> {
  private tableName: string;
  private data: T[];

  constructor(tableName: string, data: T[]) {
    this.tableName = tableName;
    this.data = data;
  }

  select(columns: string = '*'): MockQueryBuilder<T> {
    // In demo mode, we just return all data regardless of select
    return this;
  }

  eq(column: string, value: any): MockQueryBuilder<T> {
    this.data = this.data.filter((item: any) => item[column] === value);
    return this;
  }

  neq(column: string, value: any): MockQueryBuilder<T> {
    this.data = this.data.filter((item: any) => item[column] !== value);
    return this;
  }

  lt(column: string, value: any): MockQueryBuilder<T> {
    this.data = this.data.filter((item: any) => item[column] < value);
    return this;
  }

  lte(column: string, value: any): MockQueryBuilder<T> {
    this.data = this.data.filter((item: any) => item[column] <= value);
    return this;
  }

  gt(column: string, value: any): MockQueryBuilder<T> {
    this.data = this.data.filter((item: any) => item[column] > value);
    return this;
  }

  gte(column: string, value: any): MockQueryBuilder<T> {
    this.data = this.data.filter((item: any) => item[column] >= value);
    return this;
  }

  order(column: string, options?: { ascending?: boolean }): MockQueryBuilder<T> {
    const ascending = options?.ascending !== false;
    this.data = [...this.data].sort((a: any, b: any) => {
      if (ascending) {
        return a[column] > b[column] ? 1 : -1;
      } else {
        return a[column] < b[column] ? 1 : -1;
      }
    });
    return this;
  }

  limit(count: number): MockQueryBuilder<T> {
    this.data = this.data.slice(0, count);
    return this;
  }

  single(): Promise<MockQueryResponse<T> | MockErrorResponse> {
    if (this.data.length === 0) {
      return Promise.resolve({
        data: null,
        error: { message: 'No rows found' },
      });
    }
    return Promise.resolve({
      data: this.data[0],
      error: null,
    });
  }

  async then<TResult1 = MockQueryResponse<T[]>, TResult2 = never>(
    onfulfilled?: ((value: MockQueryResponse<T[]>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    const result: MockQueryResponse<T[]> = {
      data: this.data,
      error: null,
    };
    
    if (onfulfilled) {
      return onfulfilled(result);
    }
    return result as any;
  }
}

/**
 * Mock Supabase client that provides demo data
 */
export const createMockSupabaseClient = () => {
  const from = (tableName: string) => {
    switch (tableName) {
      case 'inventory_groups':
        return new MockQueryBuilder(tableName, mockInventoryGroups);
      case 'warehouses':
        return new MockQueryBuilder(tableName, mockWarehouses);
      case 'suppliers':
        return new MockQueryBuilder(tableName, mockSuppliers);
      case 'inventory_items':
        return new MockQueryBuilder(tableName, mockInventoryItems);
      case 'stock_movements':
        return new MockQueryBuilder(tableName, mockStockMovements);
      case 'purchase_orders':
        return new MockQueryBuilder(tableName, mockPurchaseOrders);
      case 'stock_history':
        return new MockQueryBuilder(tableName, mockStockHistory);
      case 'activity_logs':
        return new MockQueryBuilder(tableName, mockActivityLogs);
      case 'profiles':
        return new MockQueryBuilder(tableName, [mockProfile]);
      case 'user_roles':
        return new MockQueryBuilder(tableName, mockUserRoles);
      default:
        return new MockQueryBuilder(tableName, []);
    }
  };

  const rpc = (functionName: string, params?: any) => {
    switch (functionName) {
      case 'get_user_role':
        return Promise.resolve({
          data: 'owner',
          error: null,
        });
      default:
        return Promise.resolve({
          data: null,
          error: { message: `RPC function ${functionName} not implemented in demo mode` },
        });
    }
  };

  return { from, rpc };
};

/**
 * Demo-specific data helpers
 */
export const demoDataHelpers = {
  getLowStockAlerts: () => {
    if (!isDemoModeEnabled()) return [];
    return getLowStockItems().map(item => ({
      ...item,
      alertType: 'low_stock',
      severity: item.current_stock === 0 ? 'critical' : 'warning',
    }));
  },

  getExpiryAlerts: () => {
    if (!isDemoModeEnabled()) return [];
    return getExpiringItems().map(item => ({
      ...item,
      alertType: 'expiring',
      severity: 'warning',
    }));
  },

  getDashboardStats: () => {
    if (!isDemoModeEnabled()) return null;
    
    const totalItems = mockInventoryItems.length;
    const lowStockItems = getLowStockItems().length;
    const expiringItems = getExpiringItems().length;
    const totalValue = getTotalInventoryValue();

    return {
      totalItems,
      lowStockItems,
      expiringItems,
      totalValue,
      totalStockValue: totalValue,
      totalSuppliers: mockSuppliers.length,
      totalWarehouses: mockWarehouses.length,
      recentMovements: mockStockMovements.slice(0, 5),
      recentOrders: mockPurchaseOrders.slice(0, 3),
    };
  },

  getRecentActivity: (limit: number = 10) => {
    if (!isDemoModeEnabled()) return [];
    return mockActivityLogs
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);
  },
};

/**
 * Wrapper function to conditionally use demo data or real Supabase queries
 */
export const withDemoData = <T>(
  realQuery: () => Promise<{ data: T; error: any }>,
  demoData: T
): Promise<{ data: T; error: any }> => {
  if (isDemoModeEnabled()) {
    return Promise.resolve({ data: demoData, error: null });
  }
  return realQuery();
};
