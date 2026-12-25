"use client";

import { useState, useEffect } from"react";
import {
 Calendar,
 Plus,
 Clock,
 Users,
 MapPin,
 CheckCircle,
 MoreHorizontal,
 ChevronLeft,
 ChevronRight,
 Search,
 Filter,
 Calendar as CalendarIcon,
 AlertCircle,
 Copy,
 Trash2,
 RefreshCw
} from"lucide-react";
import { Heading } from "@/components/ui/heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { LoadingGrid } from "@/components/ui/loading-states";
import { EnhancedEmpty } from "@/components/ui/enhanced-empty";
import { Label } from"@/components/ui/label";
import {
 Dialog,
 DialogContent,
 DialogDescription,
 DialogHeader,
 DialogTitle,
 DialogFooter
} from"@/components/ui/dialog";
import {
 Select,
 SelectContent,
 SelectItem,
 SelectTrigger,
 SelectValue
} from"@/components/ui/select";
import {
 DropdownMenu,
 DropdownMenuContent,
 DropdownMenuItem,
 DropdownMenuLabel,
 DropdownMenuSeparator,
 DropdownMenuTrigger,
} from"@/components/ui/dropdown-menu";
import { Checkbox } from"@/components/ui/checkbox";
import { useToast } from"@/components/ui/use-toast";
import { api } from"@/lib/api";
import { cn } from"@/lib/utils";
import { TrainingCalendar } from"@/modules/training/components/calendar";
import { SessionWizard } from"@/app/(admin)/admin/sessions/session-wizard";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/layout/page-header";
import { DataTableToolbar } from "@/components/layout/dashboard/data-table-toolbar";
import { TRAINING_BRANCHES } from "@/data/training";

const BRANCHES = TRAINING_BRANCHES;

const getYearOptions = () => {
 const currentYear = new Date().getFullYear();
 return [
 (currentYear + 3).toString(),
 (currentYear + 2).toString(),
 (currentYear + 1).toString(),
 currentYear.toString()
 ];
};

const SESSION_TYPES = [
"Technical Core",
"Aptitude Hub",
"Verbal Hub",
"Soft Skills",
"Mock Interview",
"Assessment",
"Company Briefing"
];

const MODES = ["Offline","Online","Hybrid"];

export default function AdminSessionsPage() {
 const { toast } = useToast();
 const [activeTab, setActiveTab] = useState("list");
 const [selectedYear, setSelectedYear] = useState(() => localStorage.getItem('training_selectedYear') || getYearOptions()[0]);
 const [selectedBranch, setSelectedBranch] = useState(() => localStorage.getItem('training_selectedBranch') ||"ALL");
 const [sessions, setSessions] = useState<any[]>([]);
 const [groups, setGroups] = useState<any[]>([]);
 const [groupMasters, setGroupMasters] = useState<any[]>([]);
 const [loading, setLoading] = useState(true);
 const [searchQuery, setSearchQuery] = useState("");
 const [selectedGroupForWeekly, setSelectedGroupForWeekly] = useState<any>(null);
 const [weeklyDialogOpen, setWeeklyDialogOpen] = useState(false);

 // Track selected module per group card
 const [cardModules, setCardModules] = useState<Record<string, string>>({});

 // Create Session States
 const [createDialogOpen, setCreateDialogOpen] = useState(false);

 useEffect(() => {
 fetchData();
 }, []);

 const fetchData = async (silent = false) => {
 if (!silent) setLoading(true);
 try {
 const [sessionsData, groupsData, mastersData] = await Promise.all([
 api.get("/training/sessions", { fresh: silent }),
 api.get("/training/groups", { fresh: silent }),
 api.get("/training/group-masters", { fresh: silent })
 ]);
 setSessions(sessionsData);
 setGroups(groupsData);
 setGroupMasters(mastersData);
 } catch (error) {
 toast({
 title:"Fetch Failed",
 description:"Critical failure in retrieving operational data.",
 variant:"destructive"
 });
 } finally {
 if (!silent) setLoading(false);
 }
 };

 const onYearChange = (year: string) => {
 setSelectedYear(year);
 localStorage.setItem('training_selectedYear', year);
 };

 const filteredSessions = sessions.filter(s => {
 const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
 s.sessionGroups?.some((g: any) => g.name.toLowerCase().includes(searchQuery.toLowerCase()));

 // Batch filtering (session.date year matches selectedYear)
 const sessionYear = new Date(s.date).getFullYear().toString();
 // Since we don't have a specific 'year' field on sessions, we check groups or date.
 // Actually, sessions often follow the group's year. Let's check groups first.
 const groupYears = s.sessionGroups?.map((g: any) => g.year) || [];
 const matchesYear = groupYears.includes(selectedYear) || (groupYears.length === 0 && sessionYear === selectedYear);

 // Branch filtering
 const groupBranches = s.sessionGroups?.map((g: any) => g.branch) || [];
 const matchesBranch = selectedBranch ==="ALL" || groupBranches.includes(selectedBranch) || groupBranches.includes("ALL");

 return matchesSearch && matchesYear && matchesBranch;
 });

 return (
 <div className="space-y-4 pb-8">
   <PageHeader
     title="Sessions"
     className="mb-4"
     action={
       <Button
         size="sm"
         onClick={() => setCreateDialogOpen(true)}
         className="h-8 gap-1.5 px-3 text-xs font-semibold cursor-pointer"
       >
         <Plus className="h-3.5 w-3.5" /> Create Session
       </Button>
     }
   />

   {/* Compact 4-Card KPI Strip */}
   <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
     <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
       <div>
         <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Sessions</p>
         <p className="text-xl font-bold font-display tabular-nums mt-0.5">{sessions.length}</p>
       </div>
       <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
         <CalendarIcon className="h-4 w-4" />
       </div>
     </div>
     <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
       <div>
         <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Filtered</p>
         <p className="text-xl font-bold font-display tabular-nums mt-0.5">{filteredSessions.length}</p>
       </div>
       <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
         <Clock className="h-4 w-4" />
       </div>
     </div>
     <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
       <div>
         <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Batch Cohorts</p>
         <p className="text-xl font-bold font-display tabular-nums mt-0.5">
           {groups.filter((g) => g.year === selectedYear).length}
         </p>
       </div>
       <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
         <Users className="h-4 w-4" />
       </div>
     </div>
     <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
       <div>
         <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Today</p>
         <p className="text-xl font-bold font-display tabular-nums mt-0.5">
           {sessions.filter((s) => {
             const d = new Date(s.date)
             const now = new Date()
             return d.toDateString() === now.toDateString()
           }).length}
         </p>
       </div>
       <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
         <CheckCircle className="h-4 w-4" />
       </div>
     </div>
   </div>

   {/* View Tabs */}
   <div className="border-b border-border/60 pb-2.5">
     <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
       <TabsList className="h-auto min-h-0 p-0.5 gap-1">
         <TabsTrigger value="list" className="px-3 text-xs font-semibold">
           Cohort Schedule
         </TabsTrigger>
         <TabsTrigger value="calendar" className="px-3 text-xs font-semibold">
           Calendar View
         </TabsTrigger>
       </TabsList>
     </Tabs>
   </div>

   {/* Unified Toolbar */}
   <DataTableToolbar
     searchQuery={searchQuery}
     onSearchChange={setSearchQuery}
     searchPlaceholder="Search session title or cohort..."
     filterTitle="Session Filters"
     filterDescription="Filter scheduled sessions by graduation batch and branch."
     inlineFacets={[
       {
         id: "batch",
         title: "Batch",
         allValue: getYearOptions()[0],
         options: getYearOptions().map((year) => ({
           label: `Batch ${year}`,
           value: year,
         })),
         value: selectedYear.toString(),
         onChange: onYearChange,
       },
     ]}
     facets={[
       {
         id: "branch",
         title: "Branch",
         allValue: "ALL",
         options: [
           { label: "All Branches", value: "ALL" },
           ...BRANCHES.map((branch) => ({ label: branch, value: branch })),
         ],
         value: selectedBranch,
         onChange: (val) => {
           setSelectedBranch(val);
           localStorage.setItem("training_selectedBranch", val);
         },
       },
     ]}
     onClear={() => {
       setSearchQuery("");
       setSelectedBranch("ALL");
       localStorage.setItem("training_selectedBranch", "ALL");
       onYearChange(getYearOptions()[0]);
     }}
   />

   {activeTab === 'list' ? (
     <div className="space-y-6">
       {loading ? (
         <LoadingGrid items={6} />
       ) : groups.filter(g => g.year === selectedYear).length === 0 ? (
         <EnhancedEmpty
           icon={Users}
           title="No Active Cohorts"
           description={`Create training groups for the Batch of ${selectedYear} to start scheduling sessions.`}
           action={{ label: "Schedule Session", onClick: () => setCreateDialogOpen(true) }}
           variant="illustrated"
         />
       ) : (
         groupMasters.map((master) => {
           const masterGroups = groups.filter(g =>
             g.name === master.name &&
             g.year === selectedYear &&
             (selectedBranch === "ALL" || g.branch === selectedBranch || g.branch === "ALL")
           );

           if (masterGroups.length === 0) return null;

           return (
             <div key={master.id} className="space-y-3 pb-4 border-b border-border/60 last:border-0">
               <div className="flex items-center gap-3">
                 <div className="h-7 w-7 rounded-sm bg-brown-800/10 flex items-center justify-center border border-brown-800/20">
                   <Users className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />
                 </div>
                 <h3 className="text-sm font-bold text-foreground">{master.name}</h3>
                 <div className="h-px flex-1 bg-border/60" />
                 <Badge variant="outline" className="text-[10px] font-semibold">
                   {masterGroups.length} {masterGroups.length === 1 ? 'Cohort' : 'Cohorts'}
                 </Badge>
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                 {masterGroups.map((group) => {
                   const currentModule = cardModules[group.id] || "Technical";
                   const today = new Date();
                   today.setHours(0, 0, 0, 0);

                   const todaySession = sessions.find(s => {
                     const sDate = new Date(s.date);
                     sDate.setHours(0, 0, 0, 0);
                     return sDate.getTime() === today.getTime() &&
                       s.type === currentModule &&
                       s.sessionGroups?.some((sg: any) => sg.id === group.id);
                   });

                   return (
                     <Card key={group.id} className="flex flex-col overflow-hidden py-3.5 gap-3 bg-card border-border/70 hover:border-primary/40 transition-colors rounded-md shadow-xs">
                       <CardHeader className="px-3.5 py-0 space-y-2.5">
                         <div className="flex items-center justify-between gap-2">
                           <h4 className="text-sm font-bold tracking-tight text-foreground truncate">
                             {group.branch} <span className="text-muted-foreground font-medium">· {master.name}</span>
                           </h4>
                           <Badge variant="outline" className="text-[9px] font-bold uppercase shrink-0 border-success/30 bg-success/10 text-success">
                             Active
                           </Badge>
                         </div>

                         <div className="flex bg-muted/50 p-0.5 rounded-sm border border-border/50">
                           {['Technical', 'Aptitude', 'Verbal'].map(mod => (
                             <button
                               key={mod}
                               type="button"
                               onClick={() => setCardModules(prev => ({ ...prev, [group.id]: mod }))}
                               className={cn(
                                 "flex-1 h-6 text-[10px] font-semibold rounded-sm transition-all cursor-pointer",
                                 currentModule === mod
                                   ? "bg-background text-foreground shadow-xs"
                                   : "text-muted-foreground hover:text-foreground"
                               )}
                             >
                               {mod}
                             </button>
                           ))}
                         </div>
                       </CardHeader>

                       <CardContent className="flex-1 px-3.5 py-0">
                         <div className="p-3 rounded-sm bg-muted/30 border border-border/50 min-h-[84px] flex flex-col justify-center">
                           {todaySession ? (
                             <div className="space-y-1.5">
                               <span className="text-[10px] font-bold text-success uppercase tracking-wider">Live Today</span>
                               <h5 className="text-xs font-semibold leading-snug line-clamp-2 text-foreground">{todaySession.title}</h5>
                               <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                 <span className="flex items-center gap-1 font-medium">
                                   <Clock className="h-3 w-3" /> {todaySession.duration}m
                                 </span>
                                 <span className="truncate max-w-[110px]">{todaySession.trainer?.name}</span>
                               </div>
                             </div>
                           ) : (
                             <div className="text-center space-y-1 py-2">
                               <CalendarIcon className="h-4 w-4 mx-auto text-muted-foreground/40" />
                               <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">No Session Today</p>
                             </div>
                           )}
                         </div>
                       </CardContent>

                       <div className="px-3.5 pt-0">
                         <Button
                           variant="outline"
                           size="sm"
                           onClick={() => {
                             setSelectedGroupForWeekly(group);
                             setWeeklyDialogOpen(true);
                           }}
                           className="w-full h-8 text-xs font-semibold cursor-pointer"
                         >
                           Weekly Schedule
                         </Button>
                       </div>
                     </Card>
                   );
                 })}
               </div>
             </div>
           );
         })
       )}
     </div>
   ) : (
     <Card className="overflow-hidden py-0 gap-0">
       <CardContent className="p-2">
         <TrainingCalendar sessions={sessions} />
       </CardContent>
     </Card>
   )}

 {/* Weekly Schedule Dialog */}
 <Dialog open={weeklyDialogOpen} onOpenChange={setWeeklyDialogOpen}>
 <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0 border-border/80 shadow-xl">
 <DialogHeader className="p-6 pb-4 bg-muted/20 border-b border-border/50">
 <div className="flex items-center gap-3">
 <div className="h-10 w-10 rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 flex items-center justify-center border border-brown-800/20 dark:border-amber-400/20 shrink-0">
 <CalendarIcon className="h-6 w-6 text-brown-800" />
 </div>
 <div>
 <DialogTitle className="text-2xl font-bold tracking-tight">
 {selectedGroupForWeekly?.branch} | <span className="text-brown-800 italic">{selectedGroupForWeekly?.name}</span>
 </DialogTitle>
 <DialogDescription className="text-sm font-medium">Operational Manifest for the Current Training Cycle</DialogDescription>
 </div>
 </div>
 </DialogHeader>

 <div className="flex-1 overflow-y-auto p-6">
 <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
 {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
 // Find sessions for this day of week (simplified - just showing logic)
 const daySessions = sessions.filter(s => {
 const date = new Date(s.date);
 const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
 return dayName === day && s.sessionGroups?.some((sg: any) => sg.id === selectedGroupForWeekly?.id);
 });

 return (
 <div key={day} className="space-y-3">
 <div className="text-center p-2 rounded-md bg-muted/50 border border-border/50">
 <span className="text-[10px] font-black uppercase text-brown-800 tracking-widest">{day}</span>
 </div>
 <div className="min-h-[200px] flex flex-col gap-2">
 {daySessions.length > 0 ? (
 daySessions.map(s => (
 <div key={s.id} className="p-3 rounded-md bg-card border border-border hover:border-brown-800/40 transition-all group">
 <Badge variant="outline" className="text-[8px] px-1 py-0 mb-1 border-brown-800/20 bg-brown-800/5 text-brown-800">
 {s.type}
 </Badge>
 <p className="text-[11px] font-bold line-clamp-2 leading-tight">{s.title}</p>
 <div className="mt-2 flex items-center justify-between text-[9px] text-muted-foreground font-medium">
 <span>{s.trainer.name.split(' ')[0]}</span>
 <span>{s.duration}m</span>
 </div>
 </div>
 ))
 ) : (
 <div className="flex-1 rounded-md border border-dashed border-border/60 flex items-center justify-center opacity-30">
 <span className="text-[9px] font-bold uppercase tracking-tighter">Empty</span>
 </div>
 )}
 </div>
 </div>
 );
 })}
 </div>
 </div>

 <DialogFooter className="p-4 bg-muted/50 border-t">
 <Button variant="outline" className="h-10 rounded-md font-bold text-xs uppercase" onClick={() => setWeeklyDialogOpen(false)}>Close Manifest</Button>
 </DialogFooter>
 </DialogContent>
 </Dialog>

 {/* CREATE DIALOG WIZARD */}
 <SessionWizard
 isOpen={createDialogOpen}
 onClose={() => setCreateDialogOpen(false)}
 onSuccess={() => fetchData(true)}
 groups={groups}
 />
 </div>
 );
}
