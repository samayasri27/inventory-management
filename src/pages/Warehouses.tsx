
import DashboardNav from '@/components/DashboardNav';
import WarehouseManager from '@/components/WarehouseManager';
import WarehouseTransfers from '@/components/WarehouseTransfers';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const Warehouses = () => {
  const { signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { currentGroupId } = useInventoryGroups();

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <DashboardNav 
        profile={profile} 
        onSignOut={signOut}
      />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="warehouses" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="warehouses">Warehouse Management</TabsTrigger>
            <TabsTrigger value="transfers">Transfers</TabsTrigger>
          </TabsList>
          
          <TabsContent value="warehouses" className="space-y-6">
            <WarehouseManager groupId={currentGroupId || undefined} />
          </TabsContent>
          
          <TabsContent value="transfers" className="space-y-6">
            <WarehouseTransfers />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Warehouses;
