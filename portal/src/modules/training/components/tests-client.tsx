"use client";

import { useEffect, useState } from"react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Badge } from"@/components/ui/badge";
import { Button } from"@/components/ui/button";
import { Input } from"@/components/ui/input";
import { Label } from"@/components/ui/label";
import {
 Search, Filter, MoreHorizontal, FileText, Plus, Clock, Users,
 Calendar, CheckCircle2, Loader2, PlayCircle, AlertCircle,
 Pencil, Trash2, ChevronRight, BarChart3, TrendingUp, History
} from"lucide-react";
import { Checkbox } from"@/components/ui/checkbox";
import { ScrollArea } from"@/components/ui/scroll-area";
import {
 Dialog,
 DialogContent,
 DialogDescription,
 DialogFooter,
 DialogHeader,
 DialogTitle,
 DialogTrigger,
} from"@/components/ui/dialog";
import {
 Select,
 SelectContent,
 SelectItem,
 SelectTrigger,
 SelectValue,
} from"@/components/ui/select";
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuLabel,
 DropdownMenuSeparator,
 DropdownMenuTrigger,
} from"@/components/ui/dropdown-menu";
import {
 AlertDialog,
 AlertDialogAction,
 AlertDialogCancel,
 AlertDialogContent,
 AlertDialogDescription,
 AlertDialogFooter,
 AlertDialogHeader,
 AlertDialogTitle,
} from"@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from"@/components/ui/tabs";
import { PageHeader } from "@/components/layout/page-header";
import { DataTableToolbar } from "@/components/layout/dashboard/data-table-toolbar";
import { LoadingGrid } from "@/components/ui/loading-states";
import { fetchTests, createTest } from"@/services/training.client";
import { Test } from"@/types/training";
import { format, isAfter, isBefore, addMinutes } from"date-fns";
import { useToast } from"@/components/ui/use-toast";
import { API_URL } from"@/lib/api";
// import { QuestionBank } from"@/modules/training/components/question-bank";
import { TestWizard } from"@/modules/training/components/test-wizard";
import { TestResultImport } from"@/modules/training/components/test-result-import";

export default function AdminTestsPage() {
 const [tests, setTests] = useState<Test[]>([]);
 const [loading, setLoading] = useState(true);
 const [isWizardOpen, setIsWizardOpen] = useState(false);
 const [isSubmitting, setIsSubmitting] = useState(false);
 const [searchQuery, setSearchQuery] = useState("");
 const [typeFilter, setTypeFilter] = useState("all");
 const [groupSearchQuery, setGroupSearchQuery] = useState("");
 const { toast } = useToast();

 // Form State
 const [editingTest, setEditingTest] = useState<Test | null>(null);
 const [deletingTest, setDeletingTest] = useState<Test | null>(null);
 const [importingTest, setImportingTest] = useState<Test | null>(null);
 const [groups, setGroups] = useState<{ id: string, name: string }[]>([]);
 const [formData, setFormData] = useState({
 title:"",
 type:"Aptitude",
 date:"",
 duration: 60,
 totalMarks: 100,
 testUrl:"",
 platform:"",
 groupIds: [] as string[]
 });

 useEffect(() => {
 loadTests();
 loadGroups();
 }, []);

 const loadGroups = async () => {
 try {
 const res = await fetch(`${API_URL}/training/groups`, {
 credentials: 'include'
 });
 if (res.ok) {
 const data = await res.json();
 setGroups(data);
 }
 } catch (error) {
 console.error("Failed to load groups:", error);
 }
 };

 const loadTests = async () => {
 setLoading(true);
 try {
 const data = await fetchTests();
 setTests(data);
 } catch (error) {
 console.error(error);
 toast({
 variant:"destructive",
 title:"Error",
 description:"Failed to load assessments",
 });
 } finally {
 setLoading(false);
 }
 };

 const handleFormSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setIsSubmitting(true);
 try {
 const url = editingTest
 ? `${API_URL}/tests/${editingTest.id}`
 : `${API_URL}/tests`;

 const method = editingTest ? 'PUT' : 'POST';

 const res = await fetch(url, {
 method,
 headers: {
 'Content-Type': 'application/json',
 },
 credentials: 'include',
 body: JSON.stringify({
 ...formData,
 date: new Date(formData.date).toISOString()
 })
 });

 if (!res.ok) throw new Error("Operation failed");

 toast({
 title:"Success",
 description: editingTest ?"Test updated successfully" :"Test created successfully",
 });

 setIsWizardOpen(false);
 setEditingTest(null);
 setGroupSearchQuery("");
 resetForm();
 loadTests();
 } catch (error) {
 toast({
 variant:"destructive",
 title:"Error",
 description:"Failed to process request",
 });
 } finally {
 setIsSubmitting(false);
 }
 };

 const handleDelete = async () => {
 if (!deletingTest) return;
 try {
 const res = await fetch(`${API_URL}/tests/${deletingTest.id}`, {
 method: 'DELETE',
 credentials: 'include'
 });

 if (!res.ok) throw new Error("Deletion failed");

 toast({
 title:"Deleted",
 description:"Assessment has been removed",
 });
 loadTests();
 } catch (error) {
 toast({
 variant:"destructive",
 title:"Error",
 description:"Failed to delete test",
 });
 } finally {
 setDeletingTest(null);
 }
 };

 const resetForm = () => {
 setFormData({
 title:"",
 type:"Aptitude",
 date:"",
 duration: 60,
 totalMarks: 100,
 testUrl:"",
 platform:"",
 groupIds: []
 });
 setGroupSearchQuery("");
 setEditingTest(null);
 };

 const openEditDialog = (test: Test) => {
 setEditingTest(test);
 setIsWizardOpen(true);
 };

 const getTestStatus = (test: Test) => {
 const now = new Date();
 const testDate = new Date(test.date);
 const endDate = addMinutes(testDate, test.duration);

 if (isAfter(testDate, now)) return"Scheduled";
 if (isBefore(endDate, now)) return"Completed";
 return"Ongoing";
 };

 const filteredTests = tests.filter(test => {
 const matchesSearch = test.title.toLowerCase().includes(searchQuery.toLowerCase());
 const matchesType = typeFilter ==="all" || test.type === typeFilter;
 return matchesSearch && matchesType;
 });

 const stats = {
 total: tests.length,
 upcoming: tests.filter(t => getTestStatus(t) ==="Scheduled").length,
 completed: tests.filter(t => getTestStatus(t) ==="Completed").length,
 ongoing: tests.filter(t => getTestStatus(t) ==="Ongoing").length,
 };

 return (
 <div className="space-y-4 pb-8">
 <PageHeader
   title="Tests"
   className="mb-4"
   action={
     <Button
       size="sm"
       onClick={() => { setEditingTest(null); setIsWizardOpen(true); }}
       className="h-8 gap-1.5 px-3 text-xs font-semibold cursor-pointer"
     >
       <Plus className="h-3.5 w-3.5" /> New Assessment
     </Button>
   }
 />

 {/* Compact 4-Card KPI Strip */}
 <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Tests</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.total}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
       <BarChart3 className="h-4 w-4" />
     </div>
   </div>
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Scheduled</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.upcoming}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
       <Calendar className="h-4 w-4" />
     </div>
   </div>
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Active Now</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.ongoing}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-warning/10 text-warning">
       <PlayCircle className="h-4 w-4" />
     </div>
   </div>
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Completed</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{stats.completed}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
       <CheckCircle2 className="h-4 w-4" />
     </div>
   </div>
 </div>

 <Tabs defaultValue="all" className="space-y-4">
   <div className="border-b border-border/60 pb-2.5">
     <TabsList className="w-full sm:w-auto h-auto min-h-0 justify-start flex overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-0.5 gap-1">
       <TabsTrigger value="all" className="px-3 text-xs font-semibold">All Tests</TabsTrigger>
       <TabsTrigger value="scheduled" className="px-3 text-xs font-semibold">Scheduled</TabsTrigger>
       <TabsTrigger value="active" className="px-3 text-xs font-semibold">Active</TabsTrigger>
       <TabsTrigger value="completed" className="px-3 text-xs font-semibold">Completed</TabsTrigger>
     </TabsList>
   </div>

   <DataTableToolbar
     searchQuery={searchQuery}
     onSearchChange={setSearchQuery}
     searchPlaceholder="Search assessments..."
     inlineFacets={[
       {
         id: "type",
         title: "Type",
         options: [
           { label: "All Types", value: "all" },
           { label: "Aptitude", value: "Aptitude" },
           { label: "Technical", value: "Technical" },
           { label: "Coding", value: "Coding" },
           { label: "Verbal", value: "Verbal" },
         ],
         value: typeFilter,
         onChange: setTypeFilter,
       },
     ]}
     onClear={() => {
       setSearchQuery("");
       setTypeFilter("all");
     }}
   />

 {["all","scheduled","active","completed"].map((tab) => (
 <TabsContent key={tab} value={tab} className="mt-0">
 {loading ? (
 <LoadingGrid items={6} />
 ) : (
 <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
 {filteredTests
 .filter(t => tab ==="all" || getTestStatus(t).toLowerCase() === (tab ==="active" ?"ongoing" : tab))
 .length === 0 ? (
 <Card className="col-span-full py-12 border-dashed bg-muted/10">
 <CardContent className="flex flex-col items-center justify-center text-center space-y-3">
 <div className="p-4 bg-muted/50 rounded-full">
 <FileText className="h-8 w-8 text-muted-foreground" />
 </div>
 <div>
 <Heading variant="card-title" as="h3">No assessments found</Heading>
 <p className="text-muted-foreground max-w-xs mx-auto">
 There are no tests matching your current filters or in this category.
 </p>
 </div>
 <Button variant="outline" onClick={() => { setSearchQuery(""); setTypeFilter("all"); }}>
 Clear Filters
 </Button>
 </CardContent>
 </Card>
 ) : (
 filteredTests
 .filter(t => tab ==="all" || getTestStatus(t).toLowerCase() === (tab ==="active" ?"ongoing" : tab))
 .map((test) => (
 <TestCard
 key={test.id}
 test={test}
 status={getTestStatus(test)}
 onEdit={() => openEditDialog(test)}
 onDelete={() => setDeletingTest(test)}
 onImport={() => setImportingTest(test)}
 />
 ))
 )}
 </div>
 )}
 </TabsContent>
 ))}
 </Tabs>

 <TestWizard
 isOpen={isWizardOpen}
 onClose={() => setIsWizardOpen(false)}
 onSuccess={() => { loadTests(); setIsWizardOpen(false); }}
 initialData={editingTest}
 />

 {importingTest && (
 <TestResultImport
 isOpen={!!importingTest}
 testId={importingTest.id}
 testTitle={importingTest.title}
 onClose={() => setImportingTest(null)}
 onSuccess={() => loadTests()}
 />
 )}

 {/* Delete Alert */}
 <AlertDialog open={!!deletingTest} onOpenChange={(val) => !val && setDeletingTest(null)}>
 <AlertDialogContent>
 <AlertDialogHeader>
 <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
 <AlertDialogDescription>
 This will permanently delete the assessment <strong>{deletingTest?.title}</strong> and all recorded student results for this test. This action cannot be undone.
 </AlertDialogDescription>
 </AlertDialogHeader>
 <AlertDialogFooter>
 <AlertDialogCancel>Cancel</AlertDialogCancel>
 <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
 Delete Assessment
 </AlertDialogAction>
 </AlertDialogFooter>
 </AlertDialogContent>
 </AlertDialog>
 </div >
 );
}

function TestCard({ test, status, onEdit, onDelete, onImport }: { test: Test, status: string, onEdit: () => void, onDelete: () => void, onImport: () => void }) {
 const statusConfig = {
 Scheduled: { class: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25", icon: Clock },
 Ongoing: { class: "bg-warning/10 text-warning border-warning/25", icon: PlayCircle },
 Completed: { class: "bg-success/10 text-success border-success/25", icon: CheckCircle2 }
 };

 const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Scheduled;
 const StatusIcon = config.icon;

 return (
 <Card className="group flex flex-col overflow-hidden py-0 gap-0 border-border/70 hover:border-primary/40 transition-colors">
 <CardHeader className="px-4 py-3 border-b border-border/50 bg-muted/15 space-y-2">
 <div className="flex justify-between items-center gap-2">
 <Badge variant="outline" className="font-semibold uppercase text-[10px] tracking-wider px-2 py-0">
 {test.type}
 </Badge>
 <Badge variant="outline" className={`${config.class} text-[10px] font-semibold uppercase flex items-center gap-1 px-2 py-0`}>
 <StatusIcon className="h-3 w-3" />
 {status}
 </Badge>
 </div>
 <div className="space-y-0.5">
 <CardTitle className="text-sm font-bold text-foreground line-clamp-1">{test.title}</CardTitle>
 <CardDescription className="flex items-center gap-2 text-xs">
 <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {test.duration} mins</span>
 <span>·</span>
 <span className="font-semibold text-foreground">{test.totalMarks} Marks</span>
 </CardDescription>
 </div>
 </CardHeader>

 <CardContent className="flex-1 px-4 py-3 space-y-3">
 <div className="space-y-1.5 text-xs">
 <div className="flex items-center justify-between">
 <span className="text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" /> Date</span>
 <span className="font-medium text-foreground">{format(new Date(test.date), "MMM d, yyyy · h:mm a")}</span>
 </div>
 <div className="flex items-center justify-between">
 <span className="text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3" /> Submissions</span>
 <span className="font-semibold text-foreground tabular-nums">{(test as any)._count?.results || 0}</span>
 </div>
 <div className="flex items-center justify-between">
 <span className="text-muted-foreground flex items-center gap-1"><AlertCircle className="h-3 w-3" /> Created By</span>
 <span className="font-medium truncate max-w-[140px]">{test.creator?.name || "T&P Admin"}</span>
 </div>
 </div>

 <div className="flex flex-wrap gap-1 pt-2 border-t border-border/50">
 {!test.assignedGroups || test.assignedGroups.length === 0 ? (
 <Badge variant="outline" className="text-[10px] bg-success/10 text-success border-success/25 font-semibold">Global</Badge>
 ) : (
 test.assignedGroups.map(g => (
 <Badge key={g.id} variant="secondary" className="text-[10px] font-medium px-2 py-0">
 {g.name}
 </Badge>
 ))
 )}
 </div>

 {test.testUrl && (
 <a
 href={test.testUrl}
 target="_blank"
 rel="noopener noreferrer"
 className="flex items-center justify-center gap-1.5 w-full h-8 bg-muted/60 hover:bg-muted text-foreground rounded-sm text-xs font-medium border border-border/70 transition-colors"
 >
 <FileText className="h-3.5 w-3.5 text-muted-foreground" />
 {test.platform || "Open Test Link"}
 </a>
 )}

 <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2">
 <div className="flex gap-1">
 <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer" onClick={onEdit} aria-label="Edit test">
 <Pencil className="h-3.5 w-3.5" />
 </Button>
 <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer" onClick={onDelete} aria-label="Delete test">
 <Trash2 className="h-3.5 w-3.5" />
 </Button>
 </div>
 <Button size="sm" variant="outline" onClick={onImport} className="h-8 gap-1.5 text-xs font-semibold cursor-pointer">
 <FileText className="h-3.5 w-3.5" /> Import Results
 </Button>
 </div>
 </CardContent>
 </Card>
 );
}
