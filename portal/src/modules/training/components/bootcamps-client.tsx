"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus, Calendar as CalendarIcon, Loader2,
  Trash2, Edit, MoreHorizontal,
  Users, Info, AlertTriangle
} from "lucide-react";
import { fetchBootcamps } from "@/services/training.client";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { Bootcamp } from "@/types/training";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/layout/page-header";
import { DataTableToolbar } from "@/components/layout/dashboard/data-table-toolbar";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminBootcampsPage() {
  const [bootcamps, setBootcamps] = useState<Bootcamp[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [editingBootcamp, setEditingBootcamp] = useState<any>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadBootcamps();
    loadGroups();
  }, []);

  const loadGroups = async () => {
    try {
      const data = await api.get('/training/groups');
      setGroups(data);
    } catch (error) {
      console.error(error);
    }
  };

  const loadBootcamps = async () => {
    try {
      const data = await fetchBootcamps();
      setBootcamps(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        title,
        description,
        date,
        groupIds: selectedGroupIds
      };

      if (editingBootcamp) {
        await api.put(`/bootcamps/${editingBootcamp.id}`, payload);
        toast({ title: "Success", description: "Bootcamp updated successfully" });
      } else {
        await api.post('/bootcamps', payload);
        toast({ title: "Success", description: "Bootcamp scheduled successfully" });
      }

      setIsOpen(false);
      resetForm();
      loadBootcamps();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save bootcamp",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/bootcamps/${deleteTargetId}`);
      toast({ title: "Deleted", description: "Bootcamp removed successfully" });
      setDeleteTargetId(null);
      loadBootcamps();
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete bootcamp" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEdit = (bootcamp: any) => {
    setEditingBootcamp(bootcamp);
    setTitle(bootcamp.title);
    setDescription(bootcamp.description);
    setDate(new Date(bootcamp.date).toISOString().split('T')[0]);
    setSelectedGroupIds(bootcamp.assignedGroups?.map((g: any) => g.id) || []);
    setIsOpen(true);
  };

  const handleCreateNew = () => {
    setEditingBootcamp(null);
    resetForm();
    setIsOpen(true);
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDate("");
    setSelectedGroupIds([]);
  };

  const filteredBootcamps = bootcamps.filter((b: any) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.title?.toLowerCase().includes(q) ||
      b.description?.toLowerCase().includes(q) ||
      b.assignedGroups?.some((g: any) => g.name?.toLowerCase().includes(q))
    );
  });

  const upcomingCount = bootcamps.filter((b) => new Date(b.date) >= new Date()).length;

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Bootcamps"
        className="mb-4"
        action={
          <Button size="sm" onClick={handleCreateNew} className="h-8 gap-1.5 px-3 text-xs font-semibold cursor-pointer">
            <Plus className="h-3.5 w-3.5" /> New Bootcamp
          </Button>
        }
      />

      {/* Compact KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Bootcamps</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{bootcamps.length}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
            <CalendarIcon className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Upcoming</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{upcomingCount}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <CalendarIcon className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs col-span-2 lg:col-span-1">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Completed</p>
            <p className="text-xl font-bold font-display tabular-nums mt-0.5">{Math.max(0, bootcamps.length - upcomingCount)}</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
            <Users className="h-4 w-4" />
          </div>
        </div>
      </div>

      <DataTableToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search bootcamp, cohort, or scope..."
        onClear={() => setSearchQuery("")}
      />

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto p-0 gap-0 border-border/80 shadow-xl">
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 border border-brown-800/20 shrink-0">
                <CalendarIcon className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold font-display text-foreground">
                  {editingBootcamp ? "Edit Bootcamp" : "Schedule New Bootcamp"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {editingBootcamp ? "Update intensive training details." : "Add details for the new intensive training session."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="title" className="text-xs font-bold uppercase tracking-wider text-foreground">Title <span className="text-destructive">*</span></Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Full Stack Development"
                required
                className="h-10 rounded-sm bg-card border-border/80 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="date" className="text-xs font-bold uppercase tracking-wider text-foreground">Start Date <span className="text-destructive">*</span></Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="h-10 rounded-sm bg-card border-border/80 text-sm"
                />
              </div>
              <div className="space-y-1.5 col-span-2">
                <div className="space-y-2 rounded-md border border-border/60 bg-muted/20 p-4">
                  <Label className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    Assigned Groups
                    {selectedGroupIds.length > 0 && (
                      <span className="bg-brown-800/10 text-brown-800 px-2 py-0.5 rounded-sm text-[10px] font-bold border border-brown-800/20">
                        {selectedGroupIds.length} Selected
                      </span>
                    )}
                  </Label>
                  <div className="border border-border/80 rounded-sm p-3 space-y-2 max-h-[150px] overflow-y-auto bg-card">
                    {groups.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic">No groups available</p>
                    ) : (
                      groups.map(g => (
                        <div key={g.id} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={`group-${g.id}`}
                            checked={selectedGroupIds.includes(g.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedGroupIds(prev => [...prev, g.id]);
                              } else {
                                setSelectedGroupIds(prev => prev.filter(id => id !== g.id));
                              }
                            }}
                            className="h-4 w-4 rounded border-border text-brown-800 focus:ring-amber-500 cursor-pointer"
                          />
                          <label
                            htmlFor={`group-${g.id}`}
                            className="text-sm font-medium leading-none cursor-pointer"
                          >
                            {g.name}
                          </label>
                        </div>
                      ))
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Info className="h-3 w-3" /> Select one or more groups to link with this bootcamp.
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-xs font-bold uppercase tracking-wider text-foreground">Description <span className="text-destructive">*</span></Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Bootcamp objectives & curriculum..."
                className="min-h-[100px] rounded-sm bg-card border-border/80 text-sm"
                required
              />
            </div>
            <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting} className="cursor-pointer">
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="min-w-[140px] font-semibold cursor-pointer">
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                  </span>
                ) : (
                  editingBootcamp ? "Save Changes" : "Schedule Bootcamp"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Card className="overflow-hidden py-0 gap-0">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Bootcamp Program</TableHead>
                <TableHead>Start Date</TableHead>
                <TableHead>Aligned Cohorts</TableHead>
                <TableHead>Scope &amp; Objectives</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx}>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-7 w-7 rounded-md ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : filteredBootcamps.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-36 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CalendarIcon className="h-7 w-7 text-muted-foreground/30" />
                      <p className="text-xs font-medium text-muted-foreground">
                        {searchQuery ? "No bootcamps match your search." : "No bootcamps scheduled for the current cycle."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredBootcamps.map((bootcamp: any) => (
                  <TableRow key={bootcamp.id}>
                    <TableCell className="font-semibold text-foreground">{bootcamp.title}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {format(new Date(bootcamp.date), "PPP")}
                      </div>
                    </TableCell>
                    <TableCell>
                      {bootcamp.assignedGroups?.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {bootcamp.assignedGroups.map((g: any) => (
                            <div key={g.id} className="flex items-center gap-1 bg-muted px-2 py-0.5 rounded-sm text-[10px] font-semibold border border-border/60 text-foreground">
                              <Users className="h-2.5 w-2.5 text-muted-foreground" />
                              {g.name}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic text-xs">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[300px] text-xs text-muted-foreground" title={bootcamp.description}>
                      <div className="line-clamp-2">{bootcamp.description}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => handleEdit(bootcamp)} className="text-xs font-medium cursor-pointer gap-2">
                            <Edit className="h-3.5 w-3.5 text-muted-foreground" /> Edit Program
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive text-xs font-medium cursor-pointer gap-2"
                            onClick={() => handleDelete(bootcamp.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteTargetId} onOpenChange={(open) => { if (!open && !isDeleting) setDeleteTargetId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Bootcamp?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the bootcamp program.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} onClick={() => setDeleteTargetId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              {isDeleting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Deleting...
                </span>
              ) : (
                "Delete Bootcamp"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
