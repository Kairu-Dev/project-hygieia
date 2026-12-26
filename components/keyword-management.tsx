//components/keyword-management.tsx
"use client";

    /* eslint-disable */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';

import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Tag, 
  Settings, 
  Download,
  Upload,
  AlertTriangle,
  Activity,
  HeartPulse,
  Search
} from 'lucide-react';
import { PriorityLevel } from '@prisma/client';
import { toast } from 'sonner';
import { addKeyword, bulkAddKeywords, createKeywordGroup, deleteKeyword, deleteKeywordGroup, getAdvancedSettings, getKeywordGroups, resetAdvancedSettings, updateAdvancedSettings, updateKeyword, updateKeywordGroup } from '@/lib/keyword-actions';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';



import { 
  AdvancedSettings, 
  AdvancedSettingsComponent, 
  DEFAULT_SETTINGS 
} from './AdvancedSettings';

// Import your existing interfaces and functions
interface KeywordGroup {
  id: string;
  name: string;
  department: string;
  priority: PriorityLevel;
  baseScore: number;
  description?: string;
  isActive: boolean;
  keywords: Keyword[];
  createdAt: Date;
  updatedAt: Date;
}

interface Keyword {
  id: string;
  text: string;
  weight: number;
  isPartialMatch: boolean;
  isActive: boolean;
  groupId: string;
  color?: string; // Add color property
}

const KEYWORD_COLORS = [
  { name: 'Blue', value: 'bg-blue-100 text-blue-800 border-blue-200', hex: '#3B82F6' },
  { name: 'Green', value: 'bg-green-100 text-green-800 border-green-200', hex: '#10B981' },
  { name: 'Purple', value: 'bg-purple-100 text-purple-800 border-purple-200', hex: '#8B5CF6' },
  { name: 'Pink', value: 'bg-pink-100 text-pink-800 border-pink-200', hex: '#EC4899' },
  { name: 'Orange', value: 'bg-orange-100 text-orange-800 border-orange-200', hex: '#F97316' },
  { name: 'Red', value: 'bg-red-100 text-red-800 border-red-200', hex: '#EF4444' },
  { name: 'Yellow', value: 'bg-yellow-100 text-yellow-800 border-yellow-200', hex: '#EAB308' },
  { name: 'Indigo', value: 'bg-indigo-100 text-indigo-800 border-indigo-200', hex: '#6366F1' }
];

const DEPARTMENTS = [
  "Emergency", "Urgent Care", "Cardiology", "Neurology", "Orthopedics",
  "Dermatology", "Gastroenterology", "ENT", "Pulmonology", "Endocrinology",
  "General Practice", "Psychiatry", "Ophthalmology", "Urology", "Oncology",
  "Gynecology", "Pediatrics",
  // ADDED - Missing from original DEPARTMENTS
  "Radiology", "General Surgery"
];

const PRIORITY_COLORS = {
  [PriorityLevel.EMERGENCY]: "bg-status-danger-subtle text-status-danger-foreground border-status-danger/30",
  [PriorityLevel.URGENT]: "bg-status-warning-subtle text-status-warning-foreground border-status-warning/30",
  [PriorityLevel.NORMAL]: "bg-status-success-subtle text-status-success-foreground border-status-success/30",
};

const PRIORITY_ICONS = {
  [PriorityLevel.EMERGENCY]: AlertTriangle,
  [PriorityLevel.URGENT]: Activity,
  [PriorityLevel.NORMAL]: HeartPulse,
};

export const KeywordManagement: React.FC = () => {
  const [groups, setGroups] = useState<KeywordGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<KeywordGroup | null>(null);
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false);
  const [isKeywordDialogOpen, setIsKeywordDialogOpen] = useState(false);
  const [isAdvancedSettingsOpen, setIsAdvancedSettingsOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<KeywordGroup | null>(null);
  const [editingKeyword, setEditingKeyword] = useState<Keyword | null>(null);
  const [bulkKeywords, setBulkKeywords] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Advanced Settings State
  const [settings, setSettings] = useState<AdvancedSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Form states
  const [groupForm, setGroupForm] = useState({
    name: '',
    department: '',
    priority: PriorityLevel.NORMAL as PriorityLevel,
    baseScore: 50,
    description: ''
  });

// Update the keyword form state to include color
const [keywordForm, setKeywordForm] = useState({
  text: '',
  weight: 1.0,
  isPartialMatch: false,
  color: KEYWORD_COLORS[0].value // Default color
});

  // Load keyword groups
  const loadGroups = async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    const data = await getKeywordGroups();
    const normalized: KeywordGroup[] = data.map(group => ({
      ...group,
      description: group.description ?? undefined,
      keywords: group.keywords.map(keyword => ({
        ...keyword,
        color: keyword.color ?? undefined,
      })),
    }));
    setGroups(normalized);
    setSelectedGroup((prev) =>
      prev ? normalized.find((g) => g.id === prev.id) ?? null : null
    );
    if (showSpinner) setLoading(false);
  };

  useEffect(() => {
    loadGroups(true);
  }, []);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const dbSettings = await getAdvancedSettings();
        setSettings(dbSettings);
        setSettingsLoaded(true);
      } catch (error) {
        console.error('Failed to load settings:', error);
        setSettingsLoaded(true);
      }
    };
    
    loadSettings();
  }, []);

  // Advanced Settings Handlers
  const [settingsSaveTimeout, setSettingsSaveTimeout] = useState<NodeJS.Timeout | null>(null);


const handleSettingChange = async (settingName: keyof AdvancedSettings, value: any) => {
  const newSettings = {
    ...settings,
    [settingName]: value
  };
  
  setSettings(newSettings);
  
  // Debounce the save operation (wait 1 second after last change)
  if (settingsSaveTimeout) {
    clearTimeout(settingsSaveTimeout);
  }
  
  const timeout = setTimeout(async () => {
    const result = await updateAdvancedSettings(newSettings);
    if (result.success) {
      toast.success("Settings saved automatically", { duration: 2000 });
    } else {
      toast.error("Failed to save settings: " + result.error);
    }
  }, 1000);
  
  setSettingsSaveTimeout(timeout);
};

// Update the handleResetSettings function:
const handleResetSettings = async () => {
  const result = await resetAdvancedSettings();
  if (result.success) {
    setSettings(DEFAULT_SETTINGS);
    toast.success("Settings reset to defaults");
  } else {
    toast.error("Failed to reset settings: " + result.error);
  }
};

// Add cleanup for timeout:
useEffect(() => {
  return () => {
    if (settingsSaveTimeout) {
      clearTimeout(settingsSaveTimeout);
    }
  };
}, [settingsSaveTimeout]);


  // Handle group operations
  const handleCreateGroup = async () => {
    if (!groupForm.name.trim() || !groupForm.department) {
      toast.error('Please fill in all required fields');
      return;
    }

    const result = await createKeywordGroup(groupForm);
    if (result.success) {
      toast.success('Keyword group created successfully');
      setIsGroupDialogOpen(false);
      resetGroupForm();
      loadGroups();
    } else {
      toast.error(result.error || 'Failed to create group');
    }
  };

  const handleUpdateGroup = async () => {
    if (!editingGroup) return;

    const result = await updateKeywordGroup(editingGroup.id, groupForm);
    if (result.success) {
      toast.success('Group updated successfully');
      setIsGroupDialogOpen(false);
      setEditingGroup(null);
      resetGroupForm();
      loadGroups();
    } else {
      toast.error(result.error || 'Failed to update group');
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    const result = await deleteKeywordGroup(groupId);
    if (result.success) {
      toast.success('Group deleted successfully');
      loadGroups();
    } else {
      toast.error(result.error || 'Failed to delete group');
    }
  };

  // Handle keyword operations
  const handleAddKeyword = async () => {
    if (!selectedGroup || !keywordForm.text.trim()) {
      toast.error('Please enter a keyword');
      return;
    }

    const result = await addKeyword(selectedGroup.id, keywordForm);
    if (result.success) {
      toast.success('Keyword added successfully');
      setIsKeywordDialogOpen(false);
      resetKeywordForm();
      loadGroups();
    } else {
      toast.error(result.error || 'Failed to add keyword');
    }
  };

  const handleUpdateKeyword = async () => {
    if (!editingKeyword) return;

    const result = await updateKeyword(editingKeyword.id, keywordForm);
    if (result.success) {
      toast.success('Keyword updated successfully');
      setIsKeywordDialogOpen(false);
      setEditingKeyword(null);
      resetKeywordForm();
      loadGroups();
    } else {
      toast.error(result.error || 'Failed to update keyword');
    }
  };

  const handleDeleteKeyword = async (keywordId: string) => {
    const result = await deleteKeyword(keywordId);
    if (result.success) {
      toast.success('Keyword deleted successfully');
      loadGroups();
    } else {
      toast.error(result.error || 'Failed to delete keyword');
    }
  };

  const handleBulkAddKeywords = async () => {
    if (!selectedGroup || !bulkKeywords.trim()) {
      toast.error('Please enter keywords');
      return;
    }
  
    // Split by lines first, then process each line
    const lines = bulkKeywords
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
  
    const keywords: string[] = [];
  
    lines.forEach(line => {
      // Split by spaces to get individual words/phrases
      const wordsInLine = line.split(/\s+/);
      
      wordsInLine.forEach(word => {
        if (word.includes('_')) {
          // Replace underscore with space for multi-word keywords
          keywords.push(word.replace(/_/g, ' '));
        } else {
          // Single word keyword
          keywords.push(word);
        }
      });
    });
  
    // Remove duplicates
    const uniqueKeywords = [...new Set(keywords)];
  
    const result = await bulkAddKeywords(selectedGroup.id, uniqueKeywords);
    if (result.success) {
      toast.success(`Added ${uniqueKeywords.length} keywords successfully`);
      setBulkKeywords('');
      loadGroups();
    } else {
      toast.error(result.error || 'Failed to add keywords');
    }
  };

  // Form helpers
  const resetGroupForm = () => {
    setGroupForm({
      name: '',
      department: '',
      priority: PriorityLevel.NORMAL,
      baseScore: 50,
      description: ''
    });
  };

// Update resetKeywordForm function
const resetKeywordForm = () => {
  setKeywordForm({
    text: '',
    weight: 1.0,
    isPartialMatch: false,
    color: KEYWORD_COLORS[0].value
  });
};

  const openEditGroup = (group: KeywordGroup) => {
    setEditingGroup(group);
    setGroupForm({
      name: group.name,
      department: group.department,
      priority: group.priority,
      baseScore: group.baseScore,
      description: group.description || ''
    });
    setIsGroupDialogOpen(true);
  };

// Update openEditKeyword function
const openEditKeyword = (keyword: Keyword) => {
  setEditingKeyword(keyword);
  setKeywordForm({
    text: keyword.text,
    weight: keyword.weight,
    isPartialMatch: keyword.isPartialMatch,
    color: keyword.color || KEYWORD_COLORS[0].value
  });
  setIsKeywordDialogOpen(true);
};

  // Filter groups based on search term
  const filteredGroups = groups.filter(group =>
    group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.keywords.some(keyword => 
      keyword.text.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Keyword Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage symptom keywords and their priority classifications with advanced analysis settings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Dialog open={isAdvancedSettingsOpen} onOpenChange={setIsAdvancedSettingsOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Settings className="h-4 w-4" aria-hidden="true" />
                Settings
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Advanced Analysis Settings</DialogTitle>
              </DialogHeader>
              <AdvancedSettingsComponent
                settings={settings}
                onSettingChange={handleSettingChange}
                onResetSettings={handleResetSettings}
              />
            </DialogContent>
          </Dialog>

          <Dialog open={isGroupDialogOpen} onOpenChange={setIsGroupDialogOpen}>
            <DialogTrigger asChild>
              <Button
                size="sm"
                onClick={() => { resetGroupForm(); setEditingGroup(null); }}
                className="gap-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Group
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editingGroup ? 'Edit Keyword Group' : 'Create Keyword Group'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Group Name *</Label>
                    <Input
                      id="name"
                      value={groupForm.name}
                      onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                      placeholder="Emergency Symptoms"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="department">Department *</Label>
                    <Select
                      value={groupForm.department}
                      onValueChange={(value) => setGroupForm({ ...groupForm, department: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map((dept) => (
                          <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Priority Level</Label>
                    <Select
                      value={groupForm.priority}
                      onValueChange={(value: PriorityLevel) => setGroupForm({ ...groupForm, priority: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={PriorityLevel.EMERGENCY}>Emergency</SelectItem>
                        <SelectItem value={PriorityLevel.URGENT}>Urgent</SelectItem>
                        <SelectItem value={PriorityLevel.NORMAL}>Normal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Base Score: <span className="font-clinical">{groupForm.baseScore}</span></Label>
                    <Slider
                      value={[groupForm.baseScore]}
                      onValueChange={(value) => setGroupForm({ ...groupForm, baseScore: value[0] })}
                      min={10}
                      max={100}
                      step={5}
                      className="mt-3"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={groupForm.description}
                    onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                    placeholder="Optional description for this keyword group..."
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsGroupDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={editingGroup ? handleUpdateGroup : handleCreateGroup}>
                  {editingGroup ? 'Update Group' : 'Create Group'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search groups, departments, or keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-4 font-clinical text-xs text-muted-foreground">
          <span>{filteredGroups.length} of {groups.length} groups</span>
          <span>{groups.reduce((acc, group) => acc + group.keywords.length, 0)} keywords</span>
        </div>
      </div>

      <Card className="border-dashed bg-surface-subtle shadow-none">
        <CardContent className="pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
              Current Analysis Settings
            </h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsAdvancedSettingsOpen(true)}
              className="text-xs"
            >
              Modify
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <div className="rounded-md border border-border bg-card p-3 text-center">
              <div className="font-clinical text-xl font-semibold text-primary">{settings.sensitivityLevel}%</div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Sensitivity</div>
            </div>
            <div className="rounded-md border border-border bg-card p-3 text-center">
              <div className="font-clinical text-xl font-semibold text-foreground">{settings.showPartialMatches ? 'On' : 'Off'}</div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Partial Match</div>
            </div>
            <div className="rounded-md border border-border bg-card p-3 text-center">
              <div className="font-clinical text-xl font-semibold text-foreground">{settings.enableSymptomCombinations ? 'On' : 'Off'}</div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Combinations</div>
            </div>
            <div className="rounded-md border border-border bg-card p-3 text-center">
              <div className="font-clinical text-xl font-semibold text-status-warning-foreground">{settings.urgentThreshold}</div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Urgent</div>
            </div>
            <div className="rounded-md border border-border bg-card p-3 text-center">
              <div className="font-clinical text-xl font-semibold text-status-danger-foreground">{settings.emergencyThreshold}</div>
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Emergency</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {groups.length === 0 ? (
        <Card className="border-dashed bg-surface-subtle shadow-none">
          <CardContent className="py-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
              <Tag className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-foreground">No keyword groups found</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Create your first keyword group to start managing symptoms and priorities.
            </p>
            <Button size="sm" onClick={() => setIsGroupDialogOpen(true)} className="mt-4 gap-2">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create First Group
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filteredGroups.map((group) => {
            const PriorityIcon = PRIORITY_ICONS[group.priority];
            return (
              <Card key={group.id} className="shadow-none transition-colors hover:bg-surface-subtle/60">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-md border p-2 ${PRIORITY_COLORS[group.priority]}`}>
                        <PriorityIcon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <CardTitle className="text-base">{group.name}</CardTitle>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="text-xs">{group.department}</Badge>
                          <Badge variant="outline" className={`text-xs capitalize ${PRIORITY_COLORS[group.priority]}`}>
                            {group.priority.toLowerCase()}
                          </Badge>
                          <span className="font-clinical text-xs text-muted-foreground">
                            Score: {group.baseScore}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedGroup(group)}
                        className="gap-1.5 text-xs"
                      >
                        <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                        Keywords ({group.keywords.length})
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditGroup(group)}
                        aria-label={`Edit ${group.name}`}
                      >
                        <Edit className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            aria-label={`Delete ${group.name}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Keyword Group</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete &quot;{group.name}&quot;? This will permanently remove all {group.keywords.length} keywords in this group.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteGroup(group.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete Group
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  {group.description && (
                    <p className="mt-2 text-sm text-muted-foreground">{group.description}</p>
                  )}
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex flex-wrap gap-1.5">
                    {group.keywords.slice(0, 8).map((keyword) => (
                      <Badge key={keyword.id} variant="secondary" className="font-clinical text-xs">
                        {keyword.text}
                        {keyword.weight !== 1.0 && <span className="ml-1 opacity-70">({keyword.weight}x)</span>}
                      </Badge>
                    ))}
                    {group.keywords.length > 8 && (
                      <Badge variant="outline" className="font-clinical text-xs">
                        +{group.keywords.length - 8} more
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {selectedGroup && (
        <Dialog open={!!selectedGroup} onOpenChange={() => setSelectedGroup(null)}>
          <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col overflow-hidden">
            <DialogHeader className="border-b border-border pb-3">
              <DialogTitle className="flex items-center gap-2.5">
                <div className={`rounded-md border p-1.5 ${PRIORITY_COLORS[selectedGroup.priority]}`}>
                  {React.createElement(PRIORITY_ICONS[selectedGroup.priority], { className: "h-4 w-4" })}
                </div>
                Manage Keywords — {selectedGroup.name}
              </DialogTitle>
            </DialogHeader>

            <div className="flex flex-1 flex-col gap-4 overflow-hidden">
              <div className="flex flex-wrap gap-2 pt-1">
                <Dialog open={isKeywordDialogOpen} onOpenChange={setIsKeywordDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" onClick={() => { resetKeywordForm(); setEditingKeyword(null); }}>
                      <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Add Keyword
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>{editingKeyword ? 'Edit Keyword' : 'Add New Keyword'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="keyword">Keyword/Phrase *</Label>
                        <Input
                          id="keyword"
                          value={keywordForm.text}
                          onChange={(e) => setKeywordForm({ ...keywordForm, text: e.target.value })}
                          placeholder="e.g., chest pain, difficulty breathing"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Color Tag</Label>
                        <div className="grid grid-cols-4 gap-2">
                          {KEYWORD_COLORS.map((color) => (
                            <button
                              key={color.value}
                              type="button"
                              onClick={() => setKeywordForm({ ...keywordForm, color: color.value })}
                              className={`rounded-md border-2 p-2 transition-all ${
                                keywordForm.color === color.value
                                  ? 'border-primary ring-2 ring-primary/20'
                                  : 'border-border hover:border-primary/40'
                              }`}
                            >
                              <div className={`flex h-6 w-full items-center justify-center rounded text-xs font-medium ${color.value}`}>
                                Aa
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Weight: <span className="font-clinical">{keywordForm.weight}x</span></Label>
                        <Slider
                          value={[keywordForm.weight]}
                          onValueChange={(value) => setKeywordForm({ ...keywordForm, weight: value[0] })}
                          min={0.1}
                          max={2.0}
                          step={0.1}
                          className="mt-2"
                        />
                      </div>

                      <div className="flex items-center justify-between rounded-md border border-border bg-surface-subtle p-3">
                        <div>
                          <Label htmlFor="partial">Partial Matching</Label>
                          <p className="text-xs text-muted-foreground">Allow substring matches</p>
                        </div>
                        <Switch
                          id="partial"
                          checked={keywordForm.isPartialMatch}
                          onCheckedChange={(checked) => setKeywordForm({ ...keywordForm, isPartialMatch: checked })}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsKeywordDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={editingKeyword ? handleUpdateKeyword : handleAddKeyword}>
                        {editingKeyword ? 'Update Keyword' : 'Add Keyword'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Upload className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Bulk Import
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Bulk Import Keywords</DialogTitle>
                    </DialogHeader>
                    <div className="rounded-md border border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
                      <p className="mb-1.5 font-medium text-foreground">Import Rules:</p>
                      <ul className="space-y-1">
                        <li>• Use underscores for phrases: <code className="rounded bg-muted px-1">chest_pain</code> → &quot;chest pain&quot;</li>
                        <li>• Separate keywords with spaces or new lines</li>
                        <li>• Duplicates are automatically removed</li>
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bulk">Keywords</Label>
                      <Textarea
                        id="bulk"
                        value={bulkKeywords}
                        onChange={(e) => setBulkKeywords(e.target.value)}
                        placeholder="chest_pain heart_attack&#10;fever headache nausea"
                        rows={7}
                        className="font-clinical text-sm"
                      />
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setBulkKeywords('')}>
                        Clear
                      </Button>
                      <Button onClick={handleBulkAddKeywords}>Import Keywords</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="flex flex-1 flex-col overflow-hidden rounded-md border border-border">
                <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-3.5 py-2.5 text-sm">
                  <span className="font-medium text-foreground">
                    Keywords ({selectedGroup.keywords.length})
                  </span>
                  {selectedGroup.keywords.length > 0 && (
                    <span className="font-clinical text-xs text-muted-foreground">
                      Total weight: {selectedGroup.keywords.reduce((sum, k) => sum + k.weight, 0).toFixed(1)}
                    </span>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-2">
                  {selectedGroup.keywords.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Tag className="mb-2 h-6 w-6 text-muted-foreground" aria-hidden="true" />
                      <p className="text-sm font-medium text-foreground">No keywords yet</p>
                      <Button size="sm" onClick={() => setIsKeywordDialogOpen(true)} className="mt-3">
                        Add Keyword
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {selectedGroup.keywords.map((keyword) => (
                        <div
                          key={keyword.id}
                          className="group flex items-center justify-between rounded-md px-3 py-2 transition-colors hover:bg-muted/60"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary" className="font-clinical text-xs">
                              {keyword.text}
                            </Badge>
                            {keyword.weight !== 1.0 && (
                              <span className="font-clinical text-xs text-muted-foreground">
                                {keyword.weight}x
                              </span>
                            )}
                            {keyword.isPartialMatch && (
                              <span className="text-xs text-muted-foreground">partial</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEditKeyword(keyword)}
                              aria-label={`Edit ${keyword.text}`}
                            >
                              <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive"
                                  aria-label={`Delete ${keyword.text}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Keyword</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete &quot;{keyword.text}&quot;? This cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteKeyword(keyword.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
