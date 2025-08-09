
import { useState } from 'react';
import { useInventoryGroups } from '@/hooks/useInventoryGroups';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Settings, Trash2 } from 'lucide-react';

const GroupSelector = () => {
  const { 
    groups, 
    currentGroup, 
    currentGroupId, 
    setCurrentGroupId, 
    createGroup, 
    updateGroup, 
    deleteGroup,
    isCreating 
  } = useInventoryGroups();
  
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');

  const handleCreateGroup = () => {
    if (newGroupName.trim()) {
      createGroup({
        name: newGroupName.trim(),
        description: newGroupDescription.trim() || undefined
      });
      setNewGroupName('');
      setNewGroupDescription('');
      setIsCreateDialogOpen(false);
    }
  };

  const handleDeleteGroup = (groupId: string) => {
    if (confirm('Are you sure you want to delete this group? All items in this group will be deleted.')) {
      deleteGroup(groupId);
      if (currentGroupId === groupId && groups.length > 1) {
        const remainingGroups = groups.filter(g => g.id !== groupId);
        setCurrentGroupId(remainingGroups[0]?.id);
      }
    }
  };

  return (
    <div className="flex items-center space-x-2">
      <Select value={currentGroupId || ''} onValueChange={setCurrentGroupId}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Select group" />
        </SelectTrigger>
        <SelectContent>
          {groups.map((group) => (
            <SelectItem key={group.id} value={group.id}>
              {group.name} {group.is_default && '(Default)'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Plus className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Group</DialogTitle>
            <DialogDescription>
              Create a new inventory group to organize your items
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="group-name">Group Name</Label>
              <Input
                id="group-name"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Enter group name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="group-description">Description (Optional)</Label>
              <Textarea
                id="group-description"
                value={newGroupDescription}
                onChange={(e) => setNewGroupDescription(e.target.value)}
                placeholder="Enter group description"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateGroup} disabled={!newGroupName.trim() || isCreating}>
              Create Group
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isManageDialogOpen} onOpenChange={setIsManageDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage Groups</DialogTitle>
            <DialogDescription>
              Manage your inventory groups
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.id} className="flex items-center justify-between p-3 border rounded">
                <div>
                  <h4 className="font-medium">{group.name}</h4>
                  {group.description && (
                    <p className="text-sm text-gray-600">{group.description}</p>
                  )}
                  {group.is_default && (
                    <span className="text-xs text-blue-600">Default Group</span>
                  )}
                </div>
                {!group.is_default && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteGroup(group.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          
          <DialogFooter>
            <Button onClick={() => setIsManageDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default GroupSelector;
