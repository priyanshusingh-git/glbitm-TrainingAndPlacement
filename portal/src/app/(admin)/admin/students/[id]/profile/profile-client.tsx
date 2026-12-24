"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn, getImageUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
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
  PrestigeDialogHeader,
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
  ExternalLink, CheckCircle2,
  Lock, ShieldAlert, Printer, Edit, Send,
  ChevronRight, Globe, Trophy, FileText, Building2,
  Ban, UserX, UserCheck, ClipboardCheck, AlertTriangle,
  Calendar, Clock, ShieldCheck, Link2
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { LoadingProfile } from "@/components/ui/loading-states";
import { EmptyState } from "@/components/ui/empty-state";
import { EditStudentDialog } from "@/modules/students/components/edit-student-dialog";
import { PROGRAM_BRANCH_OPTIONS, LEGACY_BRANCH_OPTIONS, inferDegreeFromBranch } from "@/data/programs";

const BRANCH_OPTIONS = [
  ...PROGRAM_BRANCH_OPTIONS.map((b) => ({ value: b.value, label: b.label })),
  ...LEGACY_BRANCH_OPTIONS,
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

  const formatCtc = (val?: string | null) => {
    if (!val) return null;
    const trimmed = String(val).trim();
    if (!trimmed) return null;
    return /[a-zA-Z]/.test(trimmed) ? trimmed : `${trimmed} LPA`;
  };

  const formatOfferType = (val?: string | null) => {
    switch (val) {
      case "INTERNSHIP_PPO": return "Intern + PPO";
      case "INTERNSHIP": return "Internship";
      case "PPO": return "PPO";
      case "FTE": return "FTE";
      default: return val || "FTE";
    }
  };

  const isOfferApplication = (app: any) => {
    const status = String(app?.status || "").toLowerCase();
    return (
      ["offered", "placed", "selected", "accepted"].includes(status) ||
      Boolean(app?.offerLetterUrl || app?.offeredCtc || app?.offerStatus)
    );
  };

  const getAppStatusVariant = (status?: string | null): "success" | "destructive" | "secondary" | "outline" => {
    const s = String(status || "").toLowerCase();
    if (["offered", "placed", "selected", "accepted"].includes(s)) return "success";
    if (["rejected", "declined", "withdrawn", "no_show", "noshow"].includes(s)) return "destructive";
    if (["shortlisted", "interview", "interviewing", "round1", "round2", "hr"].includes(s)) return "outline";
    return "secondary";
  };

  const parseStatsJson = (raw?: string | null): Record<string, any> | null => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  };

  const formatDate = (val?: string | Date | null) => {
    if (!val) return "—";
    const d = new Date(val);
    return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  const formatUrl = (val?: string | null, prefix?: string) => {
    if (!val) return null;
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return prefix ? `${prefix}${trimmed.replace(/^\/+/, "")}` : `https://${trimmed}`;
  };

  const renderAddressBlock = (
    title: string,
    isPresent: boolean,
    addr: {
      houseNo?: string | null;
      locality?: string | null;
      block?: string | null;
      tehsil?: string | null;
      city?: string | null;
      district?: string | null;
      state?: string | null;
      country?: string | null;
      pincode?: string | null;
    }
  ) => {
    const hasAny = Object.values(addr).some((v) => v && String(v).trim() !== "");
    const lines = [
      { label: "House / Flat / Room No.", value: addr.houseNo },
      { label: "City / Town", value: addr.city },
      { label: addr.city ? "Sector / Locality" : "Village / Locality", value: addr.locality },
      { label: "Block", value: addr.block },
      { label: addr.city ? "Landmark" : "Tehsil", value: addr.tehsil },
      { label: "District", value: addr.district },
      { label: "State", value: addr.state },
      { label: "Pincode", value: addr.pincode },
      { label: "Country", value: addr.country },
    ].filter((item) => item.value && String(item.value).trim() !== "");

    return (
      <div className="space-y-2 p-3.5 rounded-md bg-muted/20 border border-border/40">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("text-[10px] uppercase font-bold tracking-wider", isPresent ? "text-foreground" : "text-muted-foreground")}>
            {title}
          </span>
          {!isPresent && (
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-bold">
              {student.isAddressInfoLocked ? "Locked" : "Editable"}
            </Badge>
          )}
        </div>
        {hasAny ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            {lines.map((item) => (
              <div key={item.label} className={item.label.includes("House") ? "col-span-2" : ""}>
                <span className="text-[9px] uppercase font-bold text-muted-foreground block">{item.label}</span>
                <span className="font-semibold text-foreground">{item.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground italic text-[11px]">No {isPresent ? "present" : "permanent"} address recorded.</p>
        )}
      </div>
    );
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
  const applications = Array.isArray(student.applications) ? student.applications : [];
  const offerApplications = applications.filter(isOfferApplication);
  const shortlistedCount = applications.filter((a: any) =>
    ["shortlisted", "interview", "interviewing", "round1", "round2", "hr"].includes(String(a.status || "").toLowerCase())
  ).length;
  const rejectedCount = applications.filter((a: any) =>
    ["rejected", "declined", "withdrawn"].includes(String(a.status || "").toLowerCase())
  ).length;
  const noShowAppsCount = applications.filter((a: any) => a.isNoShow).length;
  const attendances = Array.isArray(student.attendances) ? student.attendances : [];
  const presentCount = attendances.filter((a: any) => String(a.status || "").toUpperCase() === "PRESENT").length;
  const absentCount = attendances.filter((a: any) => String(a.status || "").toUpperCase() === "ABSENT").length;
  const totalPortfolioAssets =
    (student.projects?.length || 0) +
    (student.certifications?.length || 0) +
    (student.workExperience?.length || 0) +
    (student.hackathons?.length || 0);
  const coordinatorAssignments = Array.isArray(student.coordinatorAssignments) ? student.coordinatorAssignments : [];
  const testResults = Array.isArray(student.results) ? student.results : [];
  const codingProfilesList = Array.isArray(student.codingProfiles) ? student.codingProfiles : [];
  const extraEducation = Array.isArray(student.education) ? student.education : [];
  const workExperienceList = Array.isArray(student.workExperience) ? student.workExperience : [];
  const hackathonsList = Array.isArray(student.hackathons) ? student.hackathons : [];
  const hasPlacedOffer = offerApplications.length > 0;
  const linkedinUrl = formatUrl(student.linkedinId, "https://www.linkedin.com/in/");
  const resumeHref = formatUrl(student.resumeLink);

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
                  student.isDebarred
                    ? "bg-rose-500"
                    : hasPlacedOffer
                      ? "bg-emerald-500"
                      : student.isOptedOut
                        ? "bg-slate-400"
                        : "bg-amber-400"
                )}
                title={
                  student.isDebarred
                    ? "Debarred from Drives"
                    : hasPlacedOffer
                      ? "Placed"
                      : student.isOptedOut
                        ? "Opted Out"
                        : "Active Candidate"
                }
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Heading variant="page-title" className="text-2xl sm:text-3xl font-black text-white">
                  {student.name || "Unnamed Student"}
                </Heading>
                {hasPlacedOffer && (
                  <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border-emerald-500/40">
                    Placed ({offerApplications.length})
                  </Badge>
                )}
                {student.isAlumni && (
                  <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 bg-sky-500/20 text-sky-200 border-sky-400/40">
                    Alumni
                  </Badge>
                )}
                {student.isDebarred && (
                  <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 bg-rose-500/25 text-rose-200 border-rose-400/50">
                    Debarred
                  </Badge>
                )}
                {student.isOptedOut && (
                  <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 bg-slate-500/25 text-slate-200 border-slate-400/40">
                    Opted Out
                  </Badge>
                )}
                {student.isCoordinator && (
                  <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 bg-amber-500/20 text-amber-200 border-amber-400/40">
                    {student.coordinatorRole || "Placement Coordinator"}
                  </Badge>
                )}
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
              {resumeHref && (
                <a
                  href={resumeHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-md bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-bold text-white transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 text-amber-300" /> View Resume <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Key Academic, Placement & Training Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Placement Status</span>
              <Building2 className={cn("h-4 w-4", hasPlacedOffer ? "text-emerald-600" : student.isDebarred ? "text-rose-500" : "text-brown-800 dark:text-amber-400")} />
            </div>
            <div className={cn("text-lg font-bold tracking-tight font-mono", hasPlacedOffer ? "text-emerald-600 dark:text-emerald-400" : student.isDebarred ? "text-rose-600" : "text-foreground")}>
              {hasPlacedOffer ? "Placed" : student.isDebarred ? "Debarred" : student.isOptedOut ? "Opted Out" : student.isAlumni ? "Alumni" : "Eligible"}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {hasPlacedOffer
                ? `${offerApplications.length} offer${offerApplications.length !== 1 ? "s" : ""} received`
                : `No-shows: ${student.noShowCount || 0}`}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Drives Applied</span>
              <Briefcase className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            </div>
            <div className="text-lg font-bold tracking-tight text-foreground font-mono">
              {applications.length} Applied
            </div>
            <p className="text-[11px] text-muted-foreground">
              {offerApplications.length} offered • {shortlistedCount} active
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Academic Standing</span>
              <GraduationCap className={cn("h-4 w-4", totalBacklogs > 0 ? "text-rose-500" : "text-emerald-500")} />
            </div>
            <div className="text-lg font-bold tracking-tight text-foreground font-mono">
              Sem {student.currentSemester || "—"}
            </div>
            <p className={cn("text-[11px]", totalBacklogs > 0 ? "text-rose-600 font-semibold" : "text-muted-foreground")}>
              {totalBacklogs === 0 ? `0 backlogs • ${completedSemestersCount} sems` : `${totalBacklogs} backlog${totalBacklogs !== 1 ? "s" : ""} active`}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Attendance</span>
              <CheckCircle2 className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            </div>
            <div className="text-lg font-bold tracking-tight text-foreground font-mono">
              {student.attendancePercentage !== null && student.attendancePercentage !== undefined
                ? `${Number(student.attendancePercentage).toFixed(0)}%`
                : "0%"}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {attendances.length} session{attendances.length !== 1 ? "s" : ""} • {testResults.length} test{testResults.length !== 1 ? "s" : ""}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card shadow-xs">
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Portfolio</span>
              <Award className="h-4 w-4 text-brown-800 dark:text-amber-400" />
            </div>
            <div className="text-lg font-bold tracking-tight text-foreground font-mono">
              {totalPortfolioAssets} Assets
            </div>
            <p className="text-[11px] text-muted-foreground">
              {student.projects?.length || 0} proj • {workExperienceList.length} exp • {student.certifications?.length || 0} cert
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
            <Briefcase className="h-3.5 w-3.5" /> Portfolio & Exp
          </TabsTrigger>
          <TabsTrigger value="coding" className="gap-2 text-xs font-bold px-4 py-2">
            <Code className="h-3.5 w-3.5" /> Coding & Links
          </TabsTrigger>
          <TabsTrigger value="training" className="gap-2 text-xs font-bold px-4 py-2">
            <Building2 className="h-3.5 w-3.5" /> Training & Placements ({applications.length})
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
                  <p className="font-semibold text-foreground mt-0.5">{student.course || inferDegreeFromBranch(student.branch).short}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Admission ID</Label>
                  <p className="font-mono font-bold text-foreground mt-0.5">{student.admissionId || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">University Roll No</Label>
                  <p className="font-mono font-bold text-foreground mt-0.5">{student.rollNo || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Section</Label>
                  <p className="font-semibold text-foreground mt-0.5">{student.section || "—"}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Training Batch / Group</Label>
                  <p className="font-semibold text-foreground mt-0.5">
                    {[student.batch?.name, student.trainingGroup?.name].filter(Boolean).join(" • ") || "Unassigned"}
                  </p>
                </div>
                {student.educationType && (
                  <div>
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">Education Type</Label>
                    <p className="font-semibold text-foreground mt-0.5">{student.educationType}</p>
                  </div>
                )}
                {(student.jeeApplicationNo || student.jeeRank || student.jeePercentile || student.jeeQuota || student.jeeQuotaRank || student.jeeAllotmentCategory || student.jeeAllotmentQuota) && (
                  student.jeeAllotmentQuota === "Direct / Management" && !student.jeeApplicationNo && !student.jeeRank ? (
                    <div className="col-span-full pt-3 mt-1 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-[10px] uppercase font-bold text-muted-foreground">Admission Mode</Label>
                        <p className="font-semibold text-foreground mt-0.5">Direct / Management Quota</p>
                      </div>
                      <div>
                        <Label className="text-[10px] uppercase font-bold text-muted-foreground">Category</Label>
                        <p className="font-semibold text-foreground mt-0.5">{student.jeeQuota || "—"}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="col-span-full pt-3 mt-1 border-t border-border/50 space-y-3">
                      {(() => {
                        const isLateral = student.studentType === "Lateral Entry";
                        const exam = isLateral ? "CUET" : "JEE";
                        return (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">{exam} Application No</Label>
                              <p className="font-mono font-bold text-foreground mt-0.5">
                                {student.jeeApplicationNo || "—"}
                              </p>
                            </div>
                            <div>
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">{exam} {isLateral ? "Rank / Merit" : "CRL Rank"}</Label>
                              <p className="font-mono font-bold text-foreground mt-0.5">
                                {student.jeeRank ? student.jeeRank.toLocaleString("en-IN") : "—"}
                              </p>
                            </div>
                            <div>
                              <Label className="text-[10px] uppercase font-bold text-muted-foreground">{exam} {isLateral ? "Percentile / Score" : "Percentile"}</Label>
                              <p className="font-mono font-bold text-foreground mt-0.5">
                                {student.jeePercentile !== null && student.jeePercentile !== undefined ? `${student.jeePercentile}%` : "—"}
                              </p>
                            </div>
                          </div>
                        );
                      })()}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Category</Label>
                          <p className="font-semibold text-foreground mt-0.5">{student.jeeQuota || "—"}</p>
                        </div>
                        <div>
                          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Category Rank</Label>
                          <p className="font-mono font-bold text-foreground mt-0.5">
                            {student.jeeQuotaRank ? student.jeeQuotaRank.toLocaleString("en-IN") : "—"}
                          </p>
                        </div>
                        <div>
                          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Allotment Category</Label>
                          <p className="font-semibold text-foreground mt-0.5">{student.jeeAllotmentCategory || "—"}</p>
                        </div>
                        <div>
                          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Allotment Quota</Label>
                          <p className="font-semibold text-foreground mt-0.5">{student.jeeAllotmentQuota || "—"}</p>
                        </div>
                      </div>
                    </div>
                  )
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
                <div className="pt-2 border-t border-border/40 flex flex-wrap gap-3">
                  {resumeHref ? (
                    <a
                      href={resumeHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brown-800 dark:text-amber-400 hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" /> Resume Link <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-muted-foreground italic">No resume link uploaded</span>
                  )}
                  {linkedinUrl && (
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brown-800 dark:text-amber-400 hover:underline"
                    >
                      <Link2 className="h-3.5 w-3.5" /> LinkedIn <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {student.bio && (
                  <div className="pt-2 border-t border-border/40">
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">About / Bio</Label>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{student.bio}</p>
                  </div>
                )}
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
                  <div className="text-muted-foreground space-y-1 text-[11px]">
                    <p>Phone: <span className="font-semibold text-foreground">{student.fatherMobile || "—"}</span></p>
                    <p>Email: <span className="font-semibold text-foreground break-all">{student.fatherEmail || "—"}</span></p>
                    <p>Occupation: <span className="font-semibold text-foreground">{student.fatherOccupation || "—"}</span></p>
                  </div>
                </div>

                <div className="space-y-2 p-3 rounded-md bg-muted/20 border border-border/40">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Mother</span>
                  <p className="font-bold text-sm text-foreground">{student.motherName || "—"}</p>
                  <div className="text-muted-foreground space-y-1 text-[11px]">
                    <p>Phone: <span className="font-semibold text-foreground">{student.motherMobile || "—"}</span></p>
                    <p>Email: <span className="font-semibold text-foreground break-all">{student.motherEmail || "—"}</span></p>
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
              <CardContent className="pt-4 grid grid-cols-1 gap-3 text-xs">
                {renderAddressBlock("Present Address", true, {
                  houseNo: student.presentHouseNo,
                  locality: student.presentLocality,
                  block: student.presentBlock,
                  tehsil: student.presentTehsil,
                  city: student.presentCity,
                  district: student.presentDistrict,
                  state: student.presentState,
                  country: student.presentCountry,
                  pincode: student.presentPincode,
                })}
                {renderAddressBlock("Permanent Address", false, {
                  houseNo: student.permanentHouseNo,
                  locality: student.permanentLocality,
                  block: student.permanentBlock,
                  tehsil: student.permanentTehsil,
                  city: student.permanentCity,
                  district: student.permanentDistrict,
                  state: student.permanentState,
                  country: student.permanentCountry,
                  pincode: student.permanentPincode,
                })}
              </CardContent>
            </Card>

            {/* Placement Policy, Roles & Governance */}
            <Card className="md:col-span-2 border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Placement Policy, Roles & Governance
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setManageLocksOpen(true)}
                    className="h-7 text-[11px] font-bold gap-1.5 w-fit"
                  >
                    <Lock className="h-3 w-3" /> Manage Section Locks
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Lifecycle */}
                  <div className="p-3 rounded-md border border-border/50 bg-muted/20 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                      <UserCheck className="h-3 w-3" /> Lifecycle Status
                    </span>
                    <p className="font-bold text-sm text-foreground">
                      {student.isAlumni ? "Alumni / Graduated" : "Active Student"}
                    </p>
                    {student.graduatedAt && (
                      <p className="text-[11px] text-muted-foreground">Graduated: {formatDate(student.graduatedAt)}</p>
                    )}
                  </div>

                  {/* Opt-Out Status */}
                  <div className="p-3 rounded-md border border-border/50 bg-muted/20 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                      <UserX className="h-3 w-3" /> Participation Status
                    </span>
                    <p className={cn("font-bold text-sm", student.isOptedOut ? "text-amber-700 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400")}>
                      {student.isOptedOut ? "Opted Out" : "Participating"}
                    </p>
                    {student.isOptedOut && (
                      <p className="text-[11px] text-muted-foreground">
                        {student.optOutReason || "No reason provided"}
                        {student.optOutDeclaredAt ? ` (${formatDate(student.optOutDeclaredAt)})` : ""}
                      </p>
                    )}
                  </div>

                  {/* Debarment & No-Show */}
                  <div className="p-3 rounded-md border border-border/50 bg-muted/20 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                      <Ban className="h-3 w-3" /> Disciplinary & No-Shows
                    </span>
                    <p className={cn("font-bold text-sm", student.isDebarred ? "text-rose-600" : "text-emerald-600 dark:text-emerald-400")}>
                      {student.isDebarred ? "Debarred" : "Clean Record"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      No-Show Count: <span className="font-mono font-bold text-foreground">{student.noShowCount || 0}</span>
                    </p>
                    {student.isDebarred && (
                      <p className="text-[11px] text-rose-600">
                        {student.debarReason || "Policy violation"}
                        {student.debarredUntil ? ` • Until ${formatDate(student.debarredUntil)}` : ""}
                      </p>
                    )}
                  </div>

                  {/* Coordinator Role */}
                  <div className="p-3 rounded-md border border-border/50 bg-muted/20 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                      <Users className="h-3 w-3" /> Coordinator Designation
                    </span>
                    <p className="font-bold text-sm text-foreground">
                      {student.isCoordinator ? (student.coordinatorRole || "Placement Coordinator") : "Standard Student"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {coordinatorAssignments.length} assigned drive{coordinatorAssignments.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>

                {/* Section Lock Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">Editable Section Locks:</span>
                  {[
                    { label: "Direct Contact", locked: student.isPersonalInfoLocked },
                    { label: "Parents' Contact", locked: student.isFamilyInfoLocked },
                    { label: "Permanent Address", locked: student.isAddressInfoLocked },
                  ].map((s) => (
                    <Badge
                      key={s.label}
                      variant="outline"
                      className={cn(
                        "text-[10px] font-bold gap-1 px-2 py-0.5",
                        s.locked
                          ? "border-rose-500/40 text-rose-600 dark:text-rose-400 bg-rose-500/5"
                          : "border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/5"
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", s.locked ? "bg-rose-500" : "bg-emerald-500")} />
                      {s.label}: {s.locked ? "Locked" : "Open"}
                    </Badge>
                  ))}
                </div>

                {/* Assigned Coordinator Drives */}
                {coordinatorAssignments.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                      Assigned Coordinator Drives ({coordinatorAssignments.length})
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {coordinatorAssignments.map((assign: any) => (
                        <Link
                          key={assign.id}
                          href={`/admin/placements/${assign.driveId}`}
                          className="p-2.5 rounded-md border border-border/50 bg-card hover:bg-muted/30 transition-colors flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-foreground truncate">
                              {assign.drive?.company?.name || "Company Drive"}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {assign.drive?.role || "Drive"} • {assign.role}
                            </p>
                          </div>
                          <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">
                            {formatDate(assign.drive?.date)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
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

          {/* Additional Education Records (e.g., Diploma + 12th, Graduation for PG) */}
          {extraEducation.length > 0 && (
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Additional Education Records
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {extraEducation.map((edu: any) => (
                  <div key={edu.id} className="p-3.5 rounded-md border border-border/50 bg-muted/15 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-foreground">{edu.level}</span>
                      {edu.score !== null && edu.score !== undefined && (
                        <Badge variant="outline" className="text-[10px] font-mono font-bold">
                          {edu.score}{edu.scoreType === "CGPA" ? " CGPA" : "%"}
                        </Badge>
                      )}
                    </div>
                    <p className="text-foreground font-medium">{edu.institution}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {[edu.board, edu.specialization, edu.yearOfPassing ? `Passed ${edu.yearOfPassing}` : null].filter(Boolean).join(" • ")}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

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

                        <div className="pt-1.5 border-t border-border/20 text-[11px] flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[9px] uppercase font-bold text-muted-foreground block">Obtained / Max Marks</span>
                            <span className="font-semibold text-foreground font-mono">
                              {semResult?.obtainedMarks !== null && semResult?.obtainedMarks !== undefined && semResult?.totalMarks
                                ? `${semResult.obtainedMarks} / ${semResult.totalMarks}`
                                : "—"}
                            </span>
                          </div>
                          {semResult?.credits !== null && semResult?.credits !== undefined && (
                            <div className="text-right">
                              <span className="text-[9px] uppercase font-bold text-muted-foreground block">Credits</span>
                              <span className="font-semibold text-foreground font-mono">{semResult.credits}</span>
                            </div>
                          )}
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

        {/* Tab 3: Technical Portfolio, Experience & Hackathons */}
        <TabsContent value="portfolio" className="space-y-6 pt-4">
          {/* Skills, Bio & Resume Summary */}
          <Card className="border-border/60 shadow-xs">
            <CardHeader className="pb-3 border-b border-border/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Skills, Bio & Resume
                </CardTitle>
                {resumeHref && (
                  <Button variant="outline" size="sm" asChild className="h-8 text-xs font-bold gap-1.5 w-fit">
                    <a href={resumeHref} target="_blank" rel="noreferrer">
                      Open Resume <ExternalLink className="h-3 w-3" />
                    </a>
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              {student.bio && (
                <p className="text-muted-foreground leading-relaxed">{student.bio}</p>
              )}
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Technical Skills</Label>
                {Array.isArray(student.skills) && student.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {student.skills.map((skill: string, i: number) => (
                      <Badge key={`${skill}-${i}`} variant="secondary" className="text-[11px] font-semibold">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground italic">No skills listed yet.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Work Experience & Internships */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Work Experience & Internships
                  </CardTitle>
                  <Badge variant="secondary" className="font-bold text-xs">{workExperienceList.length}</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {workExperienceList.length > 0 ? (
                  workExperienceList.map((exp: any) => (
                    <div key={exp.id} className="p-3.5 rounded-md border border-border/50 bg-muted/10 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-foreground">{exp.title}</h4>
                          <p className="text-xs font-semibold text-brown-800 dark:text-amber-400">
                            {exp.company}{exp.location ? ` • ${exp.location}` : ""}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-[10px] font-mono whitespace-nowrap">
                          {formatDate(exp.startDate)} – {exp.isCurrent ? "Present" : formatDate(exp.endDate)}
                        </Badge>
                      </div>
                      {exp.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">{exp.description}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No work experience or internships recorded.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Hackathons & Achievements */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Hackathons & Achievements
                  </CardTitle>
                  <Badge variant="secondary" className="font-bold text-xs">{hackathonsList.length}</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {hackathonsList.length > 0 ? (
                  hackathonsList.map((hack: any) => (
                    <div key={hack.id} className="p-3.5 rounded-md border border-border/50 bg-muted/10 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-foreground">{hack.name}</h4>
                          <p className="text-[11px] text-muted-foreground">
                            {hack.organizer} • {formatDate(hack.date)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1 justify-end">
                          {hack.mode && <Badge variant="outline" className="text-[9px] font-bold">{hack.mode}</Badge>}
                          {hack.achievement && <Badge variant="success" className="text-[9px] font-bold">{hack.achievement}</Badge>}
                        </div>
                      </div>
                      {hack.description && (
                        <p className="text-xs text-muted-foreground leading-relaxed">{hack.description}</p>
                      )}
                      {hack.certificateUrl && (
                        <a
                          href={formatUrl(hack.certificateUrl) || hack.certificateUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-bold text-brown-800 dark:text-amber-300 hover:underline inline-flex items-center gap-1 pt-0.5"
                        >
                          View Certificate <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No hackathons or achievements recorded.
                  </div>
                )}
              </CardContent>
            </Card>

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
                        <div className="flex items-center gap-1">
                          {proj.featured && (
                            <Badge variant="default" className="text-[9px] font-bold uppercase">Featured</Badge>
                          )}
                          {proj.status && (
                            <Badge variant="outline" className="text-[9px] font-bold uppercase">
                              {proj.status}
                            </Badge>
                          )}
                        </div>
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
                            href={formatUrl(proj.githubLink) || proj.githubLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-bold text-brown-800 dark:text-amber-300 hover:underline flex items-center gap-1"
                          >
                            <Code className="h-3 w-3" /> GitHub Repo <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                        {(proj.liveLink || proj.liveUrl) && (
                          <a
                            href={formatUrl(proj.liveLink || proj.liveUrl) || proj.liveLink || proj.liveUrl}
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
                        {cert.credentialId && (
                          <p className="text-[10px] font-mono text-muted-foreground">ID: {cert.credentialId}</p>
                        )}
                        {cert.credentialUrl && (
                          <a
                            href={formatUrl(cert.credentialUrl) || cert.credentialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-bold text-brown-800 dark:text-amber-300 hover:underline inline-flex items-center gap-1 pt-1"
                          >
                            Verify Credential <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      <div className="text-right text-[10px] font-bold text-muted-foreground whitespace-nowrap space-y-0.5">
                        {cert.issueDate && <p>{formatDate(cert.issueDate)}</p>}
                        {cert.expirationDate && <p className="font-normal">Exp: {formatDate(cert.expirationDate)}</p>}
                      </div>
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

        {/* Tab 4: Coding Profiles & External Links */}
        <TabsContent value="coding" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                platform: "LeetCode",
                handle: student.leetcodeId,
                url: formatUrl(student.leetcodeId, "https://leetcode.com/"),
                icon: "LC",
                badgeClass: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-700"
              },
              {
                platform: "GitHub",
                handle: student.githubId,
                url: formatUrl(student.githubId, "https://github.com/"),
                icon: "GH",
                badgeClass: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700"
              },
              {
                platform: "CodeChef",
                handle: student.codechefId,
                url: formatUrl(student.codechefId, "https://www.codechef.com/users/"),
                icon: "CC",
                badgeClass: "bg-amber-100/80 text-amber-950 dark:bg-amber-900/30 dark:text-amber-200 border-amber-800/30"
              },
              {
                platform: "LinkedIn",
                handle: student.linkedinId,
                url: linkedinUrl,
                icon: "IN",
                badgeClass: "bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300 border-sky-300 dark:border-sky-700"
              }
            ].map((prof) => (
              <Card key={prof.platform} className="border-border/60 shadow-xs hover:border-border transition-colors">
                <CardContent className="p-5 flex flex-col items-center text-center space-y-3">
                  <div className={cn("h-12 w-12 rounded-md flex items-center justify-center font-black text-base border", prof.badgeClass)}>
                    {prof.icon}
                  </div>
                  <div className="min-w-0 w-full">
                    <h4 className="font-bold text-sm text-foreground">{prof.platform}</h4>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5 truncate">
                      {prof.handle || "Not Linked"}
                    </p>
                  </div>
                  {prof.url && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs font-bold gap-1">
                      <a href={prof.url} target="_blank" rel="noreferrer">
                        Open Profile <ExternalLink className="h-3 w-3" />
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {codingProfilesList.length > 0 && (
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Code className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Tracked Coding Profiles & Stats
                  </CardTitle>
                  <Badge variant="secondary" className="font-bold text-xs">{codingProfilesList.length}</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {codingProfilesList.map((cp: any) => {
                  const stats = parseStatsJson(cp.statsJSON);
                  const statEntries = stats
                    ? Object.entries(stats)
                        .filter(([, v]) => v !== null && v !== undefined && (typeof v === "string" || typeof v === "number"))
                        .slice(0, 6)
                    : [];
                  return (
                    <div key={cp.id} className="p-3.5 rounded-md border border-border/50 bg-muted/10 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm text-foreground">{cp.platform}</span>
                            {cp.isPrimary && <Badge variant="default" className="text-[9px] px-1.5 py-0">Primary</Badge>}
                          </div>
                          <p className="font-mono text-[11px] text-muted-foreground">@{cp.username}</p>
                        </div>
                        {cp.profileUrl && (
                          <a
                            href={formatUrl(cp.profileUrl) || cp.profileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-bold text-brown-800 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
                          >
                            View <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                        <span>Monthly Solved: <strong className="text-foreground font-mono">{cp.currentMonthSolved ?? 0}</strong></span>
                        <span>Goal: <strong className="text-foreground font-mono">{cp.monthlyGoal ?? 0}</strong></span>
                        {cp.practiceFrequency && <span>Cadence: <strong className="text-foreground">{cp.practiceFrequency}</strong></span>}
                      </div>
                      {statEntries.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border/40">
                          {statEntries.map(([k, v]) => (
                            <div key={k}>
                              <span className="text-[9px] uppercase font-bold text-muted-foreground block truncate">{k}</span>
                              <span className="font-mono font-bold text-foreground">{String(v)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {cp.lastFetched && (
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" /> Synced {formatDate(cp.lastFetched)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 5: Training & Placements */}
        <TabsContent value="training" className="space-y-6 pt-4">
          {/* Placed Offers & Selections Highlight Card */}
          <Card className={cn("border-border/60 shadow-xs", hasPlacedOffer && "border-emerald-500/40 bg-emerald-500/[0.03]")}>
            <CardHeader className="pb-3 border-b border-border/40">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Trophy className={cn("h-4 w-4", hasPlacedOffer ? "text-emerald-600" : "text-brown-800 dark:text-amber-400")} />
                  Placed Offers & Selections
                </CardTitle>
                <Badge variant={hasPlacedOffer ? "success" : "secondary"} className="font-bold text-xs">
                  {offerApplications.length} Offer{offerApplications.length !== 1 ? "s" : ""}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {offerApplications.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {offerApplications.map((app: any) => {
                    const drive = app.drive || app.placementDrive;
                    const ctcLabel = formatCtc(app.offeredCtc || drive?.ctc);
                    return (
                      <div key={app.id} className="p-4 rounded-md border border-emerald-500/30 bg-card space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/admin/placements/${app.driveId}`}
                              className="font-bold text-sm text-foreground hover:text-brown-800 dark:hover:text-amber-400 hover:underline inline-flex items-center gap-1"
                            >
                              {drive?.company?.name || "Company"} <ExternalLink className="h-3 w-3" />
                            </Link>
                            <p className="text-xs text-muted-foreground">{drive?.role || "Role"}</p>
                          </div>
                          <div className="flex flex-wrap gap-1 justify-end">
                            <Badge variant="outline" className="text-[9px] font-bold uppercase">
                              {formatOfferType(app.offerType)}
                            </Badge>
                            <Badge
                              variant={
                                app.offerStatus === "ACCEPTED"
                                  ? "success"
                                  : app.offerStatus === "DECLINED"
                                    ? "destructive"
                                    : "secondary"
                              }
                              className="text-[9px] font-bold uppercase"
                            >
                              {app.offerStatus || app.status || "OFFERED"}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                          {ctcLabel && (
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              Package: {ctcLabel}
                            </span>
                          )}
                          {app.joiningDate && (
                            <span>Joining: <strong className="text-foreground">{formatDate(app.joiningDate)}</strong></span>
                          )}
                          {app.offerRespondedAt && (
                            <span>Responded: <strong className="text-foreground">{formatDate(app.offerRespondedAt)}</strong></span>
                          )}
                          {drive?.placementCycle && (
                            <span>Cycle: <strong className="text-foreground">{drive.placementCycle}</strong></span>
                          )}
                        </div>
                        {app.offerLetterUrl && (
                          <a
                            href={formatUrl(app.offerLetterUrl) || app.offerLetterUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-brown-800 dark:text-amber-400 hover:underline pt-1"
                          >
                            <FileText className="h-3.5 w-3.5" /> View Offer Letter <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic py-2">
                  No placement offers recorded yet.
                </p>
              )}
            </CardContent>
          </Card>

          {/* All Placement Applications */}
          <Card className="border-border/60 shadow-xs">
            <CardHeader className="pb-3 border-b border-border/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-brown-800 dark:text-amber-400" /> All Placement Drive Applications
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary" className="text-[10px] font-bold">Total: {applications.length}</Badge>
                  <Badge variant="outline" className="text-[10px] font-bold">Shortlisted/Active: {shortlistedCount}</Badge>
                  <Badge variant="success" className="text-[10px] font-bold">Offered: {offerApplications.length}</Badge>
                  {rejectedCount > 0 && (
                    <Badge variant="destructive" className="text-[10px] font-bold">Rejected: {rejectedCount}</Badge>
                  )}
                  {noShowAppsCount > 0 && (
                    <Badge variant="destructive" className="text-[10px] font-bold">No-Show: {noShowAppsCount}</Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-2.5">
              {applications.length > 0 ? (
                applications.map((app: any) => {
                  const drive = app.drive || app.placementDrive;
                  const ctcLabel = formatCtc(app.offeredCtc || drive?.ctc);
                  return (
                    <div key={app.id} className="p-3.5 rounded-md border border-border/50 bg-card hover:bg-muted/20 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/placements/${app.driveId}`}
                            className="font-bold text-sm text-foreground hover:text-brown-800 dark:hover:text-amber-400 hover:underline inline-flex items-center gap-1"
                          >
                            {drive?.company?.name || "Company Drive"}
                          </Link>
                          {drive?.placementCycle && (
                            <Badge variant="outline" className="text-[9px] font-mono px-1.5 py-0">
                              {drive.placementCycle}
                            </Badge>
                          )}
                          {ctcLabel && (
                            <span className="text-[11px] font-mono font-bold text-brown-800 dark:text-amber-400">
                              {ctcLabel}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {drive?.role || "Role"}
                          {drive?.location ? ` • ${drive.location}` : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" /> Applied: {formatDate(app.appliedAt)}
                          </span>
                          {drive?.date && (
                            <span>Drive Date: {formatDate(drive.date)}</span>
                          )}
                          {app.checkedIn && (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              Checked In{app.checkedInAt ? ` (${formatDate(app.checkedInAt)})` : ""}
                            </span>
                          )}
                          {app.offerLetterUrl && (
                            <a
                              href={formatUrl(app.offerLetterUrl) || app.offerLetterUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-brown-800 dark:text-amber-400 font-bold hover:underline inline-flex items-center gap-0.5"
                            >
                              Offer Letter <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {app.isNoShow && (
                          <Badge variant="destructive" className="text-[10px] font-bold uppercase gap-1">
                            <AlertTriangle className="h-3 w-3" /> No-Show
                          </Badge>
                        )}
                        {app.offerStatus && (
                          <Badge variant="outline" className="text-[10px] font-bold uppercase">
                            Offer: {app.offerStatus}
                          </Badge>
                        )}
                        <Badge
                          variant={getAppStatusVariant(app.status)}
                          className="text-[10px] font-bold uppercase"
                        >
                          {app.status || "APPLIED"}
                        </Badge>
                      </div>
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Training Group & Full Attendance */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Users className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Training Group & Attendance
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4 text-xs">
                <div className="p-3.5 rounded-md bg-muted/40 border border-border flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Assigned Training Group</span>
                    <p className="font-bold text-sm text-foreground mt-0.5">
                      {student.trainingGroup?.name || "Unassigned"}
                    </p>
                    {student.batch?.name && (
                      <p className="text-[11px] text-muted-foreground">Batch: {student.batch.name}</p>
                    )}
                  </div>
                  {student.trainingGroupId && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs font-bold shrink-0">
                      <Link href="/admin/training">View Groups</Link>
                    </Button>
                  )}
                </div>

                {/* Attendance Summary Pills */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-md border border-border/50 bg-muted/15 text-center">
                    <span className="text-[9px] uppercase font-bold text-muted-foreground block">Attendance</span>
                    <span className="text-base font-black font-mono text-foreground">
                      {student.attendancePercentage !== null && student.attendancePercentage !== undefined
                        ? `${Number(student.attendancePercentage).toFixed(0)}%`
                        : "0%"}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-md border border-border/50 bg-emerald-500/5 text-center">
                    <span className="text-[9px] uppercase font-bold text-muted-foreground block">Present</span>
                    <span className="text-base font-black font-mono text-emerald-700 dark:text-emerald-400">{presentCount}</span>
                  </div>
                  <div className="p-2.5 rounded-md border border-border/50 bg-rose-500/5 text-center">
                    <span className="text-[9px] uppercase font-bold text-muted-foreground block">Absent</span>
                    <span className="text-base font-black font-mono text-rose-600 dark:text-rose-400">{absentCount}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">
                    Session Attendance Log ({attendances.length})
                  </Label>
                  {attendances.length > 0 ? (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {attendances.map((att: any) => (
                        <div key={att.id} className="p-2.5 rounded-md border border-border/50 bg-muted/10 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground text-xs truncate">
                              {att.session?.topic || att.batch?.name || "Training Session"}
                            </p>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDate(att.session?.date || att.date)}
                            </span>
                          </div>
                          <Badge
                            variant={String(att.status || "").toUpperCase() === "PRESENT" ? "success" : "destructive"}
                            className="text-[9px] font-bold shrink-0"
                          >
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

            {/* Assessment & Test Results */}
            <Card className="border-border/60 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Assessments & Test Results
                  </CardTitle>
                  <Badge variant="secondary" className="font-bold text-xs">{testResults.length}</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-2.5">
                {testResults.length > 0 ? (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {testResults.map((res: any) => {
                      const total = Number(res.test?.totalMarks || 0);
                      const obtained = Number(res.marksObtained || 0);
                      const pct = total > 0 ? Math.round((obtained / total) * 100) : null;
                      return (
                        <div key={res.id} className="p-3 rounded-md border border-border/50 bg-card flex items-start justify-between gap-3">
                          <div className="space-y-0.5 min-w-0">
                            <h5 className="font-bold text-xs text-foreground truncate">{res.test?.title || "Assessment"}</h5>
                            <p className="text-[10px] text-muted-foreground">
                              {[res.test?.type, res.test?.platform, formatDate(res.test?.date)].filter(Boolean).join(" • ")}
                            </p>
                            {res.remarks && (
                              <p className="text-[11px] text-muted-foreground italic">{res.remarks}</p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono font-black text-xs text-foreground">
                              {obtained}{total > 0 ? ` / ${total}` : ""}
                            </p>
                            {pct !== null && (
                              <Badge
                                variant={pct >= 75 ? "success" : pct >= 40 ? "secondary" : "destructive"}
                                className="text-[9px] font-mono font-bold mt-0.5"
                              >
                                {pct}%
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    No assessment or test results recorded.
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
        <DialogContent className="sm:max-w-md p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
          <PrestigeDialogHeader
            icon={<ShieldAlert className="h-5 w-5" />}
            title="Profile Access Permissions"
            description="Control section-level edit locks for this student."
          />

          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Section Locks</h4>
              {[
                { id: "personal", label: "Direct Contact Info", locked: student.isPersonalInfoLocked },
                { id: "family", label: "Parents' Contact Details", locked: student.isFamilyInfoLocked },
                { id: "address", label: "Permanent Address", locked: student.isAddressInfoLocked }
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
