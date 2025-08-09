
import { useState } from 'react';
import { useActivityLogs } from '@/hooks/useActivityLogs';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Activity, Calendar, User, Package, ArrowRight, FileText, Settings } from 'lucide-react';

const ActivityLogs = () => {
  const { currentGroupId } = useInventoryGroups();
  const { activityLogs, isLoading } = useActivityLogs(currentGroupId || undefined);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = activityLogs.filter(log =>
    log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedLogs = filteredLogs.reduce((groups: any, log) => {
    const date = new Date(log.created_at).toDateString();
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(log);
    return groups;
  }, {});

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'item_created':
      case 'item_updated':
        return <Package className="h-4 w-4" />;
      case 'stock_updated':
        return <Activity className="h-4 w-4" />;
      case 'warehouse_transfer':
        return <ArrowRight className="h-4 w-4" />;
      case 'purchase_order':
        return <FileText className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case 'item_created':
        return 'bg-green-100 text-green-800';
      case 'item_updated':
        return 'bg-blue-100 text-blue-800';
      case 'stock_updated':
        return 'bg-yellow-100 text-yellow-800';
      case 'warehouse_transfer':
        return 'bg-purple-100 text-purple-800';
      case 'purchase_order':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <Activity className="h-6 w-6 mr-2 text-blue-600" />
            Activity Logs
          </h2>
          <p className="text-gray-600">Track all inventory and system activities</p>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search activities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Activity Timeline */}
      <div className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : Object.keys(groupedLogs).length > 0 ? (
          Object.entries(groupedLogs).map(([date, logs]: [string, any]) => (
            <Card key={date}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Calendar className="h-5 w-5 mr-2 text-gray-500" />
                  {date}
                </CardTitle>
                <CardDescription>{logs.length} activities</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {logs.map((log: any) => (
                  <div key={log.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                    <div className={`p-2 rounded-full ${getActionColor(log.action_type)}`}>
                      {getActionIcon(log.action_type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900">
                          {log.description}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(log.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {log.action_type.replace('_', ' ')}
                        </Badge>
                        {log.entity_type && (
                          <Badge variant="secondary" className="text-xs">
                            {log.entity_type}
                          </Badge>
                        )}
                      </div>
                      {log.metadata && (
                        <div className="mt-2 text-xs text-gray-600">
                          {Object.entries(log.metadata).map(([key, value]: [string, any]) => (
                            <span key={key} className="mr-3">
                              <strong>{key}:</strong> {value}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="text-center p-8">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No activities found</h3>
              <p className="text-gray-600">
                {searchTerm ? 'Try adjusting your search criteria.' : 'Activities will appear here as you use the system.'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ActivityLogs;
