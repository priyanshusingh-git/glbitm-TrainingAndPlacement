"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn, getImageUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  User, GraduationCap, Briefcase, Code, Users,
  ArrowLeft, Loader2, Mail, Phone, MapPin, Award,
  ExternalLink, CheckCircle2, Home, Building,
  Lock, Unlock, ShieldAlert, Printer, Edit, Send,
  ChevronRight, Copy, Check, Sparkles, Globe, Layers, BookOpen
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { LoadingProfile } from "@/components/ui/loading-states";
import { EmptyState } from "@/components/ui/empty-state";
import { EditStudentDialog } from "@/modules/students/components/edit-student-dialog";

const BRANCH_OPTIONS = [
  { value: "CSE", label: "CSE - Computer Science & Engineering" },
  { value: "CS", label: "CS - Computer Science" },
  { value: "CSAI", label: "CSAI - Computer Science & AI" },
  { value: "CSDS", label: "CSDS - Computer Science & Data Science" },
  { value: "CSAIML", label: "CSAIML - Computer Science (AI & ML)" },
  { value: "AIML", label: "AIML - Artificial Intelligence & ML" },
  { value: "AIDS", label: "AIDS - AI & Data Science" },
  { value: "IT", label: "IT - Information Technology" },
  { value: "ECE", label: "ECE - Electronics & Communication Engineering" },
  { value: "EEE", label: "EEE - Electrical & Electronics Engineering" },
  { value: "ME", label: "ME - Mechanical Engineering" },
  { value: "CE", label: "CE - Civil Engineering" },
  { value: "MCA", label: "MCA - Master of Computer Applications" },
  { value: "MBA", label: "MBA - Master of Business Administration" },
  { value: "Computer Science and Engineering", label: "Computer Science and Engineering" },
  { value: "Information Technology", label: "Information Technology" },
  { value: "Electronics and Communication Engineering", label: "Electronics and Communication Engineering" },
  { value: "Mechanical Engineering", label: "Mechanical Engineering" },
  { value: "Civil Engineering", label: "Civil Engineering" },
  { value: "Electrical Engineering", label: "Electrical Engineering" }
];

const getYearOptions = () => {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: 6 }, (_, i) => (currentYear - 2 + i).toString());
};

const getSemesterOptions = () => Array.from({ length: 8 }, (_, i) => i + 1);

interface ProfileClientProps {
  id: string;
}

export default function ProfileClient({ id }: ProfileClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<any>(null);
  const [trainingGroups, setTrainingGroups] = useState<any[]>([]);

  // Edit Modal State
  const [editOpen, setEditOpen] = useState(false);

  // Lock Management State
  const [manageLocksOpen, setManageLocksOpen] = useState(false);
  const [lockingAction, setLockingAction] = useState<string | null>(null);

  // Password Reset State
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);

  useEffect(() => {
    fetchStudentData();
    fetchTrainingGroups();
  }, [id]);

  useEffect(() => {
    if (student) {
      if (searchParams?.get("edit") === "true") {
        setEditOpen(true);
      } else if (searchParams?.get("generate") === "true") {
        const timer = setTimeout(() => {
          handlePrint();
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [student, searchParams]);

  // Overall aggregate percentage calculated across valid completed semesters
  const overallAggregatePercentage = useMemo(() => {
    if (!student) return null;
    const validSemsWithMarks = (student.semesterResults || []).filter(
      (r: any) => r.totalMarks && r.obtainedMarks && Number(r.totalMarks) > 0
    );
    if (validSemsWithMarks.length > 0) {
      const obt = validSemsWithMarks.reduce((sum: number, r: any) => sum + (Number(r.obtainedMarks) || 0), 0);
      const tot = validSemsWithMarks.reduce((sum: number, r: any) => sum + (Number(r.totalMarks) || 0), 0);
      if (tot > 0) return ((obt / tot) * 100).toFixed(2);
    }
    if (student.cgpa && Number(student.cgpa) > 0) {
      return (Number(student.cgpa) * 10).toFixed(2);
    }
    return null;
  }, [student]);

  const fetchStudentData = async () => {
    try {
      setLoading(true);
      const data = await api.get(`/students/${id}`);
      setStudent(data);
    } catch (error: any) {
      console.error("Failed to fetch student data", error);
      toast({
        title: "Error Loading Profile",
        description: error?.message || "Failed to load student profile details from the database.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTrainingGroups = async () => {
    try {
      const groups = await api.get("/training/groups");
      if (Array.isArray(groups)) {
        setTrainingGroups(groups);
      }
    } catch (err) {
      console.error("Failed to fetch training groups", err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Lock Management Handlers
  const handleToggleProfileLock = async () => {
    if (!student) return;
    const newStatus = !student.isProfileLocked;
    const action = newStatus ? "Locked" : "Unlocked";
    setLockingAction(`profile-${student.id}`);
    try {
      const updated = await api.put(`/students/${student.id}`, { isProfileLocked: newStatus });
      setStudent(updated);
      toast({ title: "Success", description: `${action} profile for ${student.name}.` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || `Failed to ${action.toLowerCase()} profile`, variant: "destructive" });
    } finally {
      setLockingAction(null);
    }
  };

  const handleToggleSectionLock = async (section: string, isCurrentlyLocked: boolean) => {
    if (!student) return;
    setLockingAction(`section-${section}`);
    try {
      if (isCurrentlyLocked) {
        await api.post(`/students/${student.id}/unlock-section`, { section });
        toast({ title: "Success", description: `${section} section unlocked.` });
      } else {
        await api.post(`/students/${student.id}/lock-section`, { section });
        toast({ title: "Success", description: `${section} section locked.` });
      }
      fetchStudentData();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to toggle section lock", variant: "destructive" });
    } finally {
      setLockingAction(null);
    }
  };

  // Reset Password Handler
  const confirmResetPassword = async () => {
    if (!student) return;
    setResetPasswordLoading(true);
    try {
      await api.post(`/students/${student.id}/reset-password`, {});
      toast({ title: "Password Reset Dispatched", description: `Temporary credentials emailed to ${student.user?.email || student.personalEmail}.` });
      setResetPasswordOpen(false);
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to reset password", variant: "destructive" });
    } finally {
      setResetPasswordLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.push("/admin/students")} className="gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </Button>
        <LoadingProfile />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => router.push("/admin/students")} className="gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </Button>
        <EmptyState
          icon={Users}
          title="Student Profile Not Found"
          description="The requested student profile could not be located in the database."
          action={{
            label: "Back to Students Directory",
            onClick: () => router.push("/admin/students"),
            icon: ArrowLeft
          }}
        />
      </div>
    );
  }

  const totalBacklogs = student.semesterResults?.reduce((acc: number, r: any) => acc + (r.backlogs || 0), 0) || 0;
  const completedSemestersCount = student.semesterResults?.filter((r: any) => r.sgpa && Number(r.sgpa) > 0).length || 0;

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-4 print:hidden">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Link href="/admin/students" className="hover:text-foreground transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Manage Students
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" />
          <span className="text-foreground font-bold">{student.name || "Student Profile"}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="h-9 gap-1.5 font-bold text-xs"
          >
            <Printer className="h-3.5 w-3.5" /> Print Dossier
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setManageLocksOpen(true)}
            className="h-9 gap-1.5 font-bold text-xs"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-rose-500" /> Lock Management
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setResetPasswordOpen(true)}
            className="h-9 gap-1.5 font-bold text-xs text-brown-800 hover:text-brown-900 dark:text-amber-300 border-border"
          >
            <Send className="h-3.5 w-3.5" /> Reset Password
          </Button>

          <Button
            size="sm"
            onClick={() => setEditOpen(true)}
            className="h-9 gap-1.5 font-bold text-xs shadow-md shadow-primary/20"
          >
            <Edit className="h-3.5 w-3.5" /> Edit Record
          </Button>
        </div>
      </div>

      {/* Hero Profile Banner Card */}
      <div className="relative overflow-hidden rounded-md bg-gradient-to-br from-brown-900 via-brown-850 to-brown-950 p-6 sm:p-8 text-white border border-brown-700/50 shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative">
              <Avatar className="h-24 w-24 sm:h-28 sm:w-28 border-2 border-white/20 shadow-xl bg-brown-800">
                <AvatarImage src={getImageUrl(student.photoUrl)} className="object-cover" />
                <AvatarFallback className="bg-brown-800 text-amber-300 text-2xl font-bold">
                  {getInitials(student.name || "Student")}
                </AvatarFallback>
              </Avatar>
              <div
                className={cn(
                  "absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-brown-900 shadow-md",
                  student.isProfileLocked ? "bg-emerald-500" : "bg-amber-400"
                )}
                title={student.isProfileLocked ? "Profile Verified & Locked" : "Profile Open for Edits"}
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  {student.name || "Unnamed Student"}
                </h1>
                <Badge
                  variant="outline"
                  className={cn(
                    "font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 border",
                    student.isProfileLocked
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "bg-amber-500/20 text-amber-200 border-amber-500/40"
                  )}
                >
                  {student.isProfileLocked ? "Verified Profile" : "Awaiting Verification"}
                </Badge>
                {student.studentType && (
                  <Badge variant="outline" className="bg-white/10 text-white/90 border-white/20 text-[10px] font-semibold">
                    {student.studentType}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-white/90 font-medium">
                <code className="rounded bg-white/15 px-2 py-0.5 font-mono text-amber-300 font-bold">
                  ID: {student.admissionId || "N/A"}
                </code>
                {student.rollNo && (
                  <code className="rounded bg-white/15 px-2 py-0.5 font-mono text-white">
                    Roll: {student.rollNo}
                  </code>
                )}
                <span className="text-white/40">•</span>
                <span className="font-semibold">{student.branch || "General Branch"}</span>
                <span className="text-white/40">•</span>
                <span>Graduating {student.year || "N/A"}</span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-white/80 pt-1">
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-amber-300" />
                  <span>{student.user?.email || "No institution email"}</span>
                </div>
                {student.mobileNo && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-amber-300" />
                    <span>{student.mobileNo}</span>
                  </div>
                )}
                {student.presentCity && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-amber-300" />
                    <span>{student.presentCity}, {student.presentState}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2 w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-white/10">
            <div className="text-left sm:text-right">
              <span className="text-[10px] uppercase font-bold tracking-widest text-white/70">Cumulative CGPA</span>
              <div className="text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight font-mono">
                {student.cgpa !== null && student.cgpa !== undefined && Number(student.cgpa) > 0
                  ? Number(student.cgpa).toFixed(2)
                  : "0.00"}
              </div>
              {overallAggregatePercentage && (
                <span className="text-xs font-mono font-bold text-amber-300 block">
                  {overallAggregatePercentage}% Aggregate Score
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Key Academic & Training Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Current Standing</span>
              <GraduationCap className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            </div>
            <div className="text-xl font-bold tracking-tight text-foreground font-mono">
              Semester {student.currentSemester || "—"}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {completedSemestersCount} semester{completedSemestersCount !== 1 ? "s" : ""} recorded
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Academic Backlogs</span>
              <Award className={cn("h-4 w-4", totalBacklogs > 0 ? "text-rose-500" : "text-emerald-500")} />
            </div>
            <div className={cn("text-xl font-bold tracking-tight font-mono", totalBacklogs > 0 ? "text-rose-600" : "text-emerald-600")}>
              {totalBacklogs === 0 ? "0 Active" : `${totalBacklogs} Backlogs`}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {totalBacklogs === 0 ? "Clean Academic Record" : "Pending Cleared Subjects"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Training Attendance</span>
              <CheckCircle2 className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            </div>
            <div className="text-xl font-bold tracking-tight text-foreground font-mono">
              {student.attendancePercentage !== null && student.attendancePercentage !== undefined
                ? `${Number(student.attendancePercentage).toFixed(0)}%`
                : "0%"}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {student.attendances?.length || 0} sessions logged
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Technical Portfolio</span>
              <Briefcase className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            </div>
            <div className="text-xl font-bold tracking-tight text-foreground font-mono">
              {(student.projects?.length || 0) + (student.certifications?.length || 0)} Assets
            </div>
            <p className="text-[11px] text-muted-foreground">
              {student.projects?.length || 0} projects, {student.certifications?.length || 0} certs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Modern Tabbed Detail Sections */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full sm:w-auto grid grid-cols-2 sm:flex bg-muted/40 p-1 rounded-md border border-border/60">
          <TabsTrigger value="overview" className="gap-2 text-xs font-bold px-4 py-2">
            <User className="h-3.5 w-3.5" /> Overview
          </TabsTrigger>
          <TabsTrigger value="academics" className="gap-2 text-xs font-bold px-4 py-2">
            <GraduationCap className="h-3.5 w-3.5" /> Academics & Semesters
          </TabsTrigger>
          <TabsTrigger value="portfolio" className="gap-2 text-xs font-bold px-4 py-2">
            <Briefcase className="h-3.5 w-3.5" /> Portfolio & Certs
          </TabsTrigger>
          <TabsTrigger value="coding" className="gap-2 text-xs font-bold px-4 py-2">
            <Code className="h-3.5 w-3.5" /> Coding Profiles
          </TabsTrigger>
          <TabsTrigger value="training" className="gap-2 text-xs font-bold px-4 py-2">
            <Users className="h-3.5 w-3.5" /> Training & Placements
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Personal Details */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <User className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Personal Identification
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Full Name</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.name || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Date of Birth</Label>
                  <p className="font-semibold text-foreground mt-0.5">
                    {student.dob ? new Date(student.dob).toLocaleDateString() : "—"}
                  </p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Gender</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.gender || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Course</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.course || "B.Tech"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Admission ID</Label>
                  <p className="font-mono font-bold text-foreground mt-0.5">{student.admissionId || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">University Roll No</Label>
                  <p className="font-mono font-bold text-foreground mt-0.5">{student.rollNo || "—"}</p>
                </div>
                {student.section && (
                  <div>
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Section</Label>
                    <p className="font-semibold text-foreground mt-0.5">{student.section}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Contact Channels */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Mail className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Contact & Communication
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3.5 text-xs">
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Official Institution Email</Label>
                  <p className="font-semibold text-foreground mt-0.5 select-all">{student.user?.email || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Personal Email</Label>
                  <p className="font-semibold text-foreground mt-0.5 select-all">{student.personalEmail || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Primary Mobile Number</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.mobileNo || "—"}</p>
                </div>
              </CardContent>
            </Card>

            {/* Family Details */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Users className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Guardian & Family Information
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2 p-3 rounded-md bg-muted/20 border border-border/40">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Father</span>
                  <p className="font-bold text-sm text-foreground">{student.fatherName || "—"}</p>
                  <div className="text-muted-foreground space-y-0.5 text-[11px]">
                    <p>Phone: <span className="font-semibold text-foreground">{student.fatherMobile || "—"}</span></p>
                    <p>Occupation: <span className="font-semibold text-foreground">{student.fatherOccupation || "—"}</span></p>
                  </div>
                </div>

                <div className="space-y-2 p-3 rounded-md bg-muted/20 border border-border/40">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Mother</span>
                  <p className="font-bold text-sm text-foreground">{student.motherName || "—"}</p>
                  <div className="text-muted-foreground space-y-0.5 text-[11px]">
                    <p>Phone: <span className="font-semibold text-foreground">{student.motherMobile || "—"}</span></p>
                    <p>Occupation: <span className="font-semibold text-foreground">{student.motherOccupation || "—"}</span></p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Residential Addresses */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Residential Address
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5 p-3 rounded-md bg-muted/20 border border-border/40">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-foreground">Present Address</span>
                  <p className="text-foreground leading-relaxed">
                    {[
                      student.presentHouseNo,
                      student.presentLocality,
                      student.presentCity,
                      student.presentDistrict,
                      student.presentState,
                      student.presentPincode
                    ].filter(Boolean).join(", ") || "No present address recorded."}
                  </p>
                </div>

                <div className="space-y-1.5 p-3 rounded-md bg-muted/20 border border-border/40">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Permanent Address</span>
                  <p className="text-foreground leading-relaxed">
                    {[
                      student.permanentHouseNo,
                      student.permanentLocality,
                      student.permanentCity,
                      student.permanentDistrict,
                      student.permanentState,
                      student.permanentPincode
                    ].filter(Boolean).join(", ") || "No permanent address recorded."}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Academics & Semesters */}
        <TabsContent value="academics" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Secondary Education */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Class 10th (Secondary)
                  </span>
                  <Badge variant="outline" className="font-bold text-xs font-mono bg-muted/80 text-foreground border-border/80">
                    {student.class10Percentage ? `${student.class10Percentage}%` : "N/A"}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-2 gap-4 text-xs">
                <div className="col-span-2">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">School / Institution</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.class10School || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Board</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.class10Board || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Passing Year</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.class10Year || "—"}</p>
                </div>
              </CardContent>
            </Card>

            {/* Senior Secondary or Diploma */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-brown-800 dark:text-amber-400" />
                    {student.studentType === "Lateral Entry" ? "Diploma Details" : "Class 12th (Higher Secondary)"}
                  </span>
                  <Badge variant="outline" className="font-bold text-xs font-mono bg-muted/80 text-foreground border-border/80">
                    {student.studentType === "Lateral Entry"
                      ? (student.diplomaPercentage ? `${student.diplomaPercentage}%` : "N/A")
                      : (student.class12Percentage ? `${student.class12Percentage}%` : "N/A")}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-2 gap-4 text-xs">
                {student.studentType === "Lateral Entry" ? (
                  <>
                    <div className="col-span-2">
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Institute</Label>
                      <p className="font-semibold text-foreground mt-0.5">{student.diplomaInstitute || "—"}</p>
                    </div>
                    <div>
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Branch</Label>
                      <p className="font-semibold text-foreground mt-0.5">{student.diplomaBranch || "—"}</p>
                    </div>
                    <div>
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Passing Year</Label>
                      <p className="font-semibold text-foreground mt-0.5">{student.diplomaYear || "—"}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="col-span-2">
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">School / College</Label>
                      <p className="font-semibold text-foreground mt-0.5">{student.class12School || "—"}</p>
                    </div>
                    <div>
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Board</Label>
                      <p className="font-semibold text-foreground mt-0.5">{student.class12Board || "—"}</p>
                    </div>
                    <div>
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Passing Year</Label>
                      <p className="font-semibold text-foreground mt-0.5">{student.class12Year || "—"}</p>
                    </div>
                    {student.class12PcmPercentage && (
                      <div>
                        <Label className="text-[10px] uppercase font-bold text-muted-foreground">PCM %</Label>
                        <p className="font-semibold text-foreground mt-0.5">{student.class12PcmPercentage}%</p>
                      </div>
                    )}
                    {student.class12MathPercentage && (
                      <div>
                        <Label className="text-[10px] uppercase font-bold text-muted-foreground">Math %</Label>
                        <p className="font-semibold text-foreground mt-0.5">{student.class12MathPercentage}%</p>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 8-Semester Progression Grid */}
          <Card className="border-border/60 shadow-xs overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Semester-by-Semester Progression
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Detailed progression tracking SGPA, Percentage (%), Marks, and Backlogs
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-xs font-bold font-mono px-3 py-1 bg-brown-900 text-white border-brown-800">
                    CGPA: {student.cgpa ? Number(student.cgpa).toFixed(2) : "0.00"}
                  </Badge>
                  {overallAggregatePercentage && (
                    <Badge variant="outline" className="text-xs font-bold font-mono px-3 py-1 bg-muted/80 text-foreground border-border/80">
                      {overallAggregatePercentage}% Aggregate
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 gap-px bg-border/40">
                {Array.from({ length: 8 }, (_, i) => {
                  const semNum = i + 1;
                  const semResult = student.semesterResults?.find((r: any) => r.semester === semNum);
                  const isFuture = (student.currentSemester || 1) < semNum;
                  const semPct = semResult?.percentage || (semResult?.obtainedMarks && semResult?.totalMarks && Number(semResult.totalMarks) > 0 ? ((Number(semResult.obtainedMarks) / Number(semResult.totalMarks)) * 100).toFixed(2) : (semResult?.sgpa ? (Number(semResult.sgpa) * 10).toFixed(2) : null));

                  return (
                    <div
                      key={semNum}
                      className={cn(
                        "p-4 flex flex-col justify-between transition-colors bg-card",
                        isFuture ? "opacity-60 bg-muted/10" : "hover:bg-muted/20"
                      )}
                    >
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/30">
                        <div className="flex items-center gap-1.5">
                          <span className="flex h-5 w-5 items-center justify-center rounded bg-brown-900 text-white text-[10px] font-bold font-mono">
                            S{semNum}
                          </span>
                          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                            Semester {semNum}
                          </span>
                        </div>
                        {semResult?.sgpa >= 8.5 && (
                          <Badge className="text-[9px] font-black bg-amber-600 text-white px-1.5 py-0">
                            ★ Top
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-2 py-1">
                        <div className="flex items-baseline justify-between">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-muted-foreground block">SGPA</span>
                            <div className={cn(
                              "text-2xl font-black tabular-nums tracking-tight font-mono",
                              semResult?.sgpa ? "text-foreground" : "text-muted-foreground/30"
                            )}>
                              {semResult?.sgpa ? Number(semResult.sgpa).toFixed(2) : "—"}
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] font-bold uppercase text-muted-foreground block">Score %</span>
                            {semPct ? (
                              <Badge variant="outline" className="text-xs font-mono font-bold bg-muted/80 text-foreground border-border/80">
                                {semPct}%
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground/40 font-mono">—</span>
                            )}
                          </div>
                        </div>

                        <div className="pt-1.5 border-t border-border/20 text-[11px]">
                          <span className="text-[9px] uppercase font-bold text-muted-foreground block">Obtained / Max Marks</span>
                          <span className="font-semibold text-foreground font-mono">
                            {semResult?.obtainedMarks !== null && semResult?.obtainedMarks !== undefined && semResult?.totalMarks
                              ? `${semResult.obtainedMarks} / ${semResult.totalMarks}`
                              : "—"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-border/30 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-muted-foreground">Status</span>
                        {semResult?.backlogs > 0 ? (
                          <Badge variant="destructive" className="text-[10px] font-bold px-1.5 py-0">
                            {semResult.backlogs} Backlog{semResult.backlogs > 1 ? "s" : ""}
                          </Badge>
                        ) : semResult?.sgpa && Number(semResult.sgpa) > 0 ? (
                          <Badge className="text-[10px] font-bold bg-emerald-600 text-white hover:bg-emerald-600 px-1.5 py-0">
                            Passed
                          </Badge>
                        ) : (
                          <span className="text-[10px] text-muted-foreground/50 font-semibold">—</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Technical Portfolio */}
        <TabsContent value="portfolio" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Projects */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Technical Projects
                  </CardTitle>
                  <Badge variant="secondary" className="font-bold text-xs">
                    {student.projects?.length || 0}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {student.projects && student.projects.length > 0 ? (
                  student.projects.map((proj: any) => (
                    <div key={proj.id} className="p-4 rounded-md border border-border/50 bg-muted/10 space-y-2 hover:border-border transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-foreground">{proj.title}</h4>
                        {proj.status && (
                          <Badge variant="outline" className="text-[9px] font-bold uppercase">
                            {proj.status}
                          </Badge>
                        )}
                      </div>
                      {proj.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">{proj.description}</p>
                      )}
                      {proj.techStack && proj.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {proj.techStack.map((tech: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-[9px] font-medium bg-muted text-muted-foreground">
                              #{tech}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-3 pt-2">
                        {proj.githubLink && (
                          <a
                            href={proj.githubLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-bold text-brown-800 dark:text-amber-300 hover:underline flex items-center gap-1"
                          >
                            <Code className="h-3 w-3" /> GitHub Repo <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                        {proj.liveUrl && (
                          <a
                            href={proj.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-bold text-brown-800 dark:text-amber-300 hover:underline flex items-center gap-1"
                          >
                            <Globe className="h-3 w-3" /> Live Demo <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No technical projects recorded.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Certifications */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Award className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Verified Certifications
                  </CardTitle>
                  <Badge variant="secondary" className="font-bold text-xs">
                    {student.certifications?.length || 0}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {student.certifications && student.certifications.length > 0 ? (
                  student.certifications.map((cert: any) => (
                    <div key={cert.id} className="p-3.5 rounded-md border border-border/50 bg-card hover:bg-muted/20 transition-colors flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h5 className="font-bold text-xs text-foreground">{cert.name}</h5>
                        <p className="text-[11px] text-muted-foreground">{cert.issuer}</p>
                        {cert.credentialUrl && (
                          <a
                            href={cert.credentialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-bold text-brown-800 dark:text-amber-300 hover:underline inline-flex items-center gap-1 pt-1"
                          >
                            Verify Credential <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      {cert.issueDate && (
                        <span className="text-[10px] font-bold text-muted-foreground whitespace-nowrap">
                          {new Date(cert.issueDate).getFullYear()}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No certifications recorded.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 4: Coding Profiles */}
        <TabsContent value="coding" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                platform: "LeetCode",
                handle: student.leetcodeId,
                url: student.leetcodeId ? `https://leetcode.com/${student.leetcodeId}` : null,
                icon: "LC",
                badgeClass: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-700"
              },
              {
                platform: "GitHub",
                handle: student.githubId,
                url: student.githubId ? `https://github.com/${student.githubId}` : null,
                icon: "GH",
                badgeClass: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700"
              },
              {
                platform: "CodeChef",
                handle: student.codechefId,
                url: student.codechefId ? `https://www.codechef.com/users/${student.codechefId}` : null,
                icon: "CC",
                badgeClass: "bg-amber-100/80 text-amber-950 dark:bg-amber-900/30 dark:text-amber-200 border-amber-800/30"
              }
            ].map((prof) => (
              <Card key={prof.platform} className="border-border/60 shadow-xs hover:border-border transition-colors">
                <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
                  <div className={cn("h-14 w-14 rounded-md flex items-center justify-center font-black text-lg border", prof.badgeClass)}>
                    {prof.icon}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-foreground">{prof.platform}</h4>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">
                      {prof.handle || "Not Linked"}
                    </p>
                  </div>
                  {prof.url && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs font-bold gap-1 mt-2">
                      <a href={prof.url} target="_blank" rel="noreferrer">
                        Audit Profile <ExternalLink className="h-3 w-3" />
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Tab 5: Training & Placements */}
        <TabsContent value="training" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Training Group & Logistics */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Users className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Training Group & Sessions
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-xs">
                <div className="p-4 rounded-md bg-muted/40 border border-border flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Assigned Training Group</span>
                    <p className="font-bold text-base text-foreground mt-0.5">
                      {student.trainingGroup?.name || "Unassigned"}
                    </p>
                  </div>
                  {student.trainingGroupId && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs font-bold">
                      <Link href={`/admin/training`}>View Groups</Link>
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Recent Session Attendance</Label>
                  {student.attendances && student.attendances.length > 0 ? (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {student.attendances.slice(0, 5).map((att: any) => (
                        <div key={att.id} className="p-2.5 rounded-md border border-border/50 bg-muted/10 flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-foreground text-xs">{att.session?.topic || "Training Session"}</p>
                            <span className="text-[10px] text-muted-foreground">
                              {att.session?.date ? new Date(att.session.date).toLocaleDateString() : "Recent"}
                            </span>
                          </div>
                          <Badge variant={att.status === "PRESENT" ? "success" : "destructive"} className="text-[9px] font-bold">
                            {att.status || "PRESENT"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-xs italic py-3">No attendance records logged.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Placement Drive Applications */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Placement Applications
                  </CardTitle>
                  <Badge variant="secondary" className="font-bold text-xs">
                    {student.applications?.length || 0}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {student.applications && student.applications.length > 0 ? (
                  student.applications.map((app: any) => {
                    const drive = app.drive || app.placementDrive;
                    return (
                      <div key={app.id} className="p-3.5 rounded-md border border-border/50 bg-card flex items-start justify-between gap-3">
                        <div>
                          <h5 className="font-bold text-xs text-foreground">
                            {drive?.company?.name || "Company Drive"}
                          </h5>
                          <p className="text-[11px] text-muted-foreground">{drive?.role || "Software Engineer"}</p>
                          {drive?.ctc && (
                            <span className="text-[10px] font-mono font-bold text-brown-800 dark:text-amber-300">
                              CTC: {drive.ctc} LPA
                            </span>
                          )}
                        </div>
                        <Badge
                          variant={["offered", "OFFERED", "placed", "PLACED"].includes(app.status) ? "success" : "secondary"}
                          className="text-[10px] font-bold uppercase"
                        >
                          {app.status || "APPLIED"}
                        </Badge>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No placement applications submitted yet.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Comprehensive 6-Tab Edit Student Dialog */}
      <EditStudentDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        studentId={id}
        initialStudent={student}
        onSuccess={(updatedStudent) => {
          setStudent(updatedStudent);
        }}
      />

      {/* Manage Locks Dialog */}
      <Dialog open={manageLocksOpen} onOpenChange={setManageLocksOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <ShieldAlert className="h-5 w-5 text-rose-500" /> Profile Access Permissions
            </DialogTitle>
            <DialogDescription>
              Control global and section-level edit locks for this student.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            <div className="flex items-center justify-between p-4 bg-muted/40 rounded-md border border-border/60">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-full", student.isProfileLocked ? "bg-rose-500/10 text-rose-600" : "bg-emerald-500/10 text-emerald-600")}>
                  {student.isProfileLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider">Master Profile Lock</p>
                  <p className="text-[11px] text-muted-foreground">{student.isProfileLocked ? "Edits restricted" : "Full edit access"}</p>
                </div>
              </div>
              <Button
                size="sm"
                variant={student.isProfileLocked ? "outline" : "destructive"}
                onClick={handleToggleProfileLock}
                disabled={lockingAction === `profile-${student.id}`}
                className="font-bold text-xs h-8"
              >
                {lockingAction === `profile-${student.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : student.isProfileLocked ? "Unlock Profile" : "Lock Profile"}
              </Button>
            </div>

            <div className="space-y-2">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Section Locks</h4>
              {[
                { id: "basic", label: "Basic Personal Info", locked: student.isBasicInfoLocked },
                { id: "class10", label: "Class 10th Record", locked: student.isClass10Locked },
                { id: "class12", label: "Class 12th Record", locked: student.isClass12Locked },
                { id: "diploma", label: "Diploma Record", locked: student.isDiplomaLocked }
              ].map(sec => (
                <div key={sec.id} className="flex items-center justify-between p-3 rounded-md border border-border/50 bg-card">
                  <div className="flex items-center gap-2.5">
                    <div className={cn("h-2 w-2 rounded-full", sec.locked ? "bg-rose-500" : "bg-emerald-500")} />
                    <span className="text-xs font-semibold">{sec.label}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className={cn("h-7 px-2.5 text-[10px] font-bold uppercase", sec.locked ? "text-emerald-600" : "text-rose-600")}
                    onClick={() => handleToggleSectionLock(sec.id, sec.locked || false)}
                    disabled={lockingAction === `section-${sec.id}`}
                  >
                    {lockingAction === `section-${sec.id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : sec.locked ? "Unlock" : "Lock"}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reset Password Confirmation Dialog */}
      <AlertDialog open={resetPasswordOpen} onOpenChange={setResetPasswordOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-foreground font-bold">
              <Lock className="h-5 w-5 text-brown-800 dark:text-amber-400" /> Reset Student Password?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will generate a new strong temporary password for <strong>{student.name}</strong> and email the credentials to <strong>{student.user?.email || student.personalEmail}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetPasswordLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); confirmResetPassword(); }}
              className="bg-brown-900 hover:bg-brown-850 text-white font-bold"
              disabled={resetPasswordLoading}
            >
              {resetPasswordLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Resetting...</> : "Reset & Send Email"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
