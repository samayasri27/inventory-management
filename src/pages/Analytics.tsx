
import DashboardNav from '@/components/DashboardNav';
import ActivityLogs from '@/components/ActivityLogs';
import CSVImportExport from '@/components/CSVImportExport';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const Analytics = () => {
  const { signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile();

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
        <Tabs defaultValue="activity" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="activity">Activity Logs</TabsTrigger>
            <TabsTrigger value="import-export">Import/Export</TabsTrigger>
          </TabsList>
          
          <TabsContent value="activity" className="space-y-6">
            <ActivityLogs />
          </TabsContent>
          
          <TabsContent value="import-export" className="space-y-6">
            <CSVImportExport />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Analytics;
