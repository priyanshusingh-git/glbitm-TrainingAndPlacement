"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  User, GraduationCap, Code, Loader2, Mail, Phone,
  MapPin, Edit, Copy, Check, Sparkles, Layers, Building
} from "lucide-react";

export const BRANCH_OPTIONS = [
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

export const BOARDS = [
  "CBSE",
  "ICSE/ISC",
  "NIOS",
  "Uttar Pradesh Board (UPMSP)",
  "Rajasthan Board (RBSE)",
  "Bihar Board (BSEB)",
  "Maharashtra Board (MSBSHSE)",
  "Karnataka Board (KSEEB/PUE)",
  "Tamil Nadu Board (TNBSE)",
  "Gujarat Board (GSEB)",
  "Andhra Pradesh Board",
  "Telangana Board (TSBIE/BSE)",
  "West Bengal Board (WBBSE/WBCHSE)",
  "Madhya Pradesh Board (MPBSE)",
  "Punjab Board (PSEB)",
  "Haryana Board (HBSE)",
  "Others"
];

const getYearOptions = () => {
  const currentYear = new Date().getFullYear();
  return Array.from({ length: 6 }, (_, i) => (currentYear - 2 + i).toString());
};

const getSemesterOptions = () => Array.from({ length: 8 }, (_, i) => i + 1);

interface EditStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: string | null;
  initialStudent?: any;
  onSuccess?: (updatedStudent: any) => void;
}

export function EditStudentDialog({
  open,
  onOpenChange,
  studentId,
  initialStudent,
  onSuccess
}: EditStudentDialogProps) {
  const { toast } = useToast();
  const [loadingStudent, setLoadingStudent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("identity");
  const [trainingGroups, setTrainingGroups] = useState<any[]>([]);
  const [editFormData, setEditFormData] = useState<any>({});
  const [editSemesterResults, setEditSemesterResults] = useState<any[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [currentStudent, setCurrentStudent] = useState<any>(initialStudent || null);

  const fetchTrainingGroups = useCallback(async () => {
    try {
      const groups = await api.get("/training/groups");
      if (Array.isArray(groups)) {
        setTrainingGroups(groups);
      }
    } catch (err) {
      console.error("Failed to fetch training groups", err);
    }
  }, []);

  const populateForm = useCallback((student: any) => {
    if (!student) return;
    setCurrentStudent(student);
    setActiveTab("identity");
    setCopiedAddress(false);
    setErrors({});

    const formData = {
      name: student.name || "",
      email: student.user?.email || student.email || "",
      rollNo: student.rollNo || "",
      admissionId: student.admissionId || "",
      branch: student.branch || "",
      year: student.year ? student.year.toString() : "",
      currentSemester: student.currentSemester ? student.currentSemester.toString() : "",
      studentType: student.studentType || "Regular Entry",
      course: student.course || "Bachelor of Technology",
      section: student.section || "",
      trainingGroupId: student.trainingGroupId || "none",
      dob: student.dob ? new Date(student.dob).toISOString().split("T")[0] : "",
      gender: student.gender || "Male",
      cgpa: student.cgpa !== null && student.cgpa !== undefined ? student.cgpa.toString() : "",
      attendancePercentage: student.attendancePercentage !== null && student.attendancePercentage !== undefined ? student.attendancePercentage.toString() : "",

      // Contact & Family
      personalEmail: student.personalEmail || "",
      mobileNo: student.mobileNo || "",
      altMobile: student.altMobile || "",
      fatherName: student.fatherName || "",
      fatherMobile: student.fatherMobile || "",
      fatherEmail: student.fatherEmail || "",
      fatherOccupation: student.fatherOccupation || "",
      motherName: student.motherName || "",
      motherMobile: student.motherMobile || "",
      motherEmail: student.motherEmail || "",
      motherOccupation: student.motherOccupation || "",

      // Address
      presentHouseNo: student.presentHouseNo || "",
      presentLocality: student.presentLocality || "",
      presentCity: student.presentCity || "",
      presentDistrict: student.presentDistrict || "",
      presentState: student.presentState || "",
      presentPincode: student.presentPincode || "",

      permanentHouseNo: student.permanentHouseNo || "",
      permanentLocality: student.permanentLocality || "",
      permanentCity: student.permanentCity || "",
      permanentDistrict: student.permanentDistrict || "",
      permanentState: student.permanentState || "",
      permanentPincode: student.permanentPincode || "",

      // Class 10
      class10School: student.class10School || "",
      class10Board: student.class10Board || "",
      class10Percentage: student.class10Percentage !== null && student.class10Percentage !== undefined ? student.class10Percentage.toString() : "",
      class10Year: student.class10Year ? student.class10Year.toString() : "",

      // Class 12
      class12School: student.class12School || "",
      class12Board: student.class12Board || "",
      class12Percentage: student.class12Percentage !== null && student.class12Percentage !== undefined ? student.class12Percentage.toString() : "",
      class12PcmPercentage: student.class12PcmPercentage !== null && student.class12PcmPercentage !== undefined ? student.class12PcmPercentage.toString() : "",
      class12MathPercentage: student.class12MathPercentage !== null && student.class12MathPercentage !== undefined ? student.class12MathPercentage.toString() : "",
      class12Year: student.class12Year ? student.class12Year.toString() : "",

      // Diploma
      diplomaInstitute: student.diplomaInstitute || "",
      diplomaBranch: student.diplomaBranch || "",
      diplomaPercentage: student.diplomaPercentage !== null && student.diplomaPercentage !== undefined ? student.diplomaPercentage.toString() : "",
      diplomaYear: student.diplomaYear ? student.diplomaYear.toString() : "",

      // Coding & Handles
      leetcodeId: student.leetcodeId || "",
      githubId: student.githubId || "",
      codechefId: student.codechefId || "",
      linkedinId: student.linkedinId || "",
      resumeLink: student.resumeLink || ""
    };
    setEditFormData(formData);

    const initialSemesters = Array.from({ length: 8 }, (_, i) => {
      const existing = student.semesterResults?.find((r: any) => r.semester === i + 1);
      const obt = existing?.obtainedMarks !== null && existing?.obtainedMarks !== undefined ? existing.obtainedMarks.toString() : "";
      const tot = existing?.totalMarks !== null && existing?.totalMarks !== undefined ? existing.totalMarks.toString() : "";
      let pctStr = existing?.percentage !== null && existing?.percentage !== undefined ? existing.percentage.toString() : "";
      if (!pctStr && obt && tot && Number(tot) > 0) {
        pctStr = ((Number(obt) / Number(tot)) * 100).toFixed(2);
      } else if (!pctStr && existing?.sgpa) {
        pctStr = (Number(existing.sgpa) * 10).toFixed(2);
      }

      return {
        semester: i + 1,
        sgpa: existing?.sgpa !== null && existing?.sgpa !== undefined ? existing.sgpa.toString() : "",
        backlogs: existing?.backlogs !== null && existing?.backlogs !== undefined ? existing.backlogs.toString() : "0",
        totalMarks: tot,
        obtainedMarks: obt,
        percentage: pctStr
      };
    });
    setEditSemesterResults(initialSemesters);
  }, []);

  const loadStudentData = useCallback(async (id: string) => {
    try {
      setLoadingStudent(true);
      const data = await api.get(`/students/${id}`);
      populateForm(data);
    } catch (err: any) {
      console.error("Failed to load student details", err);
      toast({
        title: "Error Loading Student Record",
        description: err?.message || "Could not fetch student details from database.",
        variant: "destructive"
      });
    } finally {
      setLoadingStudent(false);
    }
  }, [populateForm, toast]);

  useEffect(() => {
    if (open) {
      fetchTrainingGroups();
      if (studentId) {
        loadStudentData(studentId);
      } else if (initialStudent) {
        populateForm(initialStudent);
      }
    }
  }, [open, studentId, initialStudent, fetchTrainingGroups, loadStudentData, populateForm]);

  // Helper parsers to prevent crashes if values are numbers/null/undefined
  const toIntOrNull = (val: any): number | null => {
    if (val === null || val === undefined || val === "") return null;
    const num = parseInt(val.toString().trim(), 10);
    return isNaN(num) ? null : num;
  };

  const toFloatOrNull = (val: any): number | null => {
    if (val === null || val === undefined || val === "") return null;
    const num = parseFloat(val.toString().trim());
    return isNaN(num) ? null : num;
  };

  // Real-time calculated overall CGPA from semester SGPAs
  const calculatedAverageCgpa = useMemo(() => {
    const validSgpas = editSemesterResults
      .map(s => toFloatOrNull(s.sgpa))
      .filter((val): val is number => val !== null && !isNaN(val) && val > 0);
    if (validSgpas.length === 0) return null;
    return (validSgpas.reduce((acc, curr) => acc + curr, 0) / validSgpas.length).toFixed(2);
  }, [editSemesterResults]);

  // Real-time calculated overall percentage across all valid semesters
  const calculatedAveragePercentage = useMemo(() => {
    const withMarks = editSemesterResults.filter(s => {
      const obt = toFloatOrNull(s.obtainedMarks);
      const tot = toFloatOrNull(s.totalMarks);
      return obt !== null && tot !== null && tot > 0;
    });
    if (withMarks.length > 0) {
      const totalObt = withMarks.reduce((sum, s) => sum + (toFloatOrNull(s.obtainedMarks) || 0), 0);
      const totalTot = withMarks.reduce((sum, s) => sum + (toFloatOrNull(s.totalMarks) || 0), 0);
      if (totalTot > 0) return ((totalObt / totalTot) * 100).toFixed(2);
    }
    if (calculatedAverageCgpa && Number(calculatedAverageCgpa) > 0) {
      return (Number(calculatedAverageCgpa) * 10).toFixed(2);
    }
    return null;
  }, [editSemesterResults, calculatedAverageCgpa]);

  // Dynamic branch list including student's current branch if unlisted
  const activeBranchOptions = useMemo(() => {
    const options = [...BRANCH_OPTIONS];
    const currentBranch = (editFormData.branch ? editFormData.branch.toString().trim() : "");
    if (currentBranch && !options.some(b => b.value.toLowerCase() === currentBranch.toLowerCase())) {
      options.unshift({ value: currentBranch, label: currentBranch });
    }
    return options;
  }, [editFormData.branch]);

  const handleCopyPresentAddress = () => {
    setEditFormData((prev: any) => ({
      ...prev,
      permanentHouseNo: prev.presentHouseNo,
      permanentLocality: prev.presentLocality,
      permanentCity: prev.presentCity,
      permanentDistrict: prev.presentDistrict,
      permanentState: prev.presentState,
      permanentPincode: prev.presentPincode
    }));
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
    toast({ title: "Address Copied", description: "Present address copied to permanent address fields." });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = studentId || currentStudent?.id;
    if (!targetId) return;

    // Client-side validation
    const validationErrors: Record<string, string> = {};
    const studentName = editFormData.name ? editFormData.name.toString().trim() : "";
    const studentAdmissionId = editFormData.admissionId ? editFormData.admissionId.toString().trim() : "";

    if (!studentName || studentName.length < 2) {
      validationErrors.name = "Full Name is required (minimum 2 characters)";
    }
    if (!studentAdmissionId || studentAdmissionId.length < 2) {
      validationErrors.admissionId = "Admission ID is required";
    }
    if (!editFormData.branch) {
      validationErrors.branch = "Branch is required";
    }
    if (!editFormData.year) {
      validationErrors.year = "Graduation Year is required";
    }
    if (!editFormData.currentSemester) {
      validationErrors.currentSemester = "Current Semester is required";
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setActiveTab("identity");
      toast({
        title: "Validation Incomplete",
        description: "Please fill in all mandatory institutional identity fields.",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);
    try {
      const semesterResults = editSemesterResults.map(sem => {
        const obt = toIntOrNull(sem.obtainedMarks);
        const tot = toIntOrNull(sem.totalMarks);
        const sgpa = toFloatOrNull(sem.sgpa);
        let pct = toFloatOrNull(sem.percentage);

        if (pct === null) {
          if (obt !== null && tot !== null && tot > 0) {
            pct = parseFloat(((obt / tot) * 100).toFixed(2));
          } else if (sgpa !== null && !isNaN(sgpa)) {
            pct = parseFloat((sgpa * 10).toFixed(2));
          }
        }

        return {
          semester: sem.semester,
          sgpa: sgpa,
          backlogs: toIntOrNull(sem.backlogs) ?? 0,
          totalMarks: tot,
          obtainedMarks: obt,
          percentage: pct
        };
      });

      const finalComputedCgpa = calculatedAverageCgpa
        ? parseFloat(calculatedAverageCgpa)
        : toFloatOrNull(editFormData.cgpa);

      const payload = {
        ...editFormData,
        name: studentName,
        admissionId: studentAdmissionId,
        trainingGroupId: editFormData.trainingGroupId === "none" ? null : editFormData.trainingGroupId,
        currentSemester: toIntOrNull(editFormData.currentSemester),
        year: toIntOrNull(editFormData.year),
        dob: editFormData.dob ? editFormData.dob : null,
        cgpa: finalComputedCgpa,
        attendancePercentage: toFloatOrNull(editFormData.attendancePercentage),
        class10Percentage: toFloatOrNull(editFormData.class10Percentage),
        class10Year: toIntOrNull(editFormData.class10Year),
        class12Percentage: toFloatOrNull(editFormData.class12Percentage),
        class12PcmPercentage: toFloatOrNull(editFormData.class12PcmPercentage),
        class12MathPercentage: toFloatOrNull(editFormData.class12MathPercentage),
        class12Year: toIntOrNull(editFormData.class12Year),
        diplomaPercentage: toFloatOrNull(editFormData.diplomaPercentage),
        diplomaYear: toIntOrNull(editFormData.diplomaYear),
        semesterResults
      };

      const updatedStudent = await api.put(`/students/${targetId}`, payload);
      toast({
        title: "Record Updated Successfully",
        description: `Profile changes for ${editFormData.name} saved to the database.`
      });
      onOpenChange(false);
      if (onSuccess) {
        onSuccess(updatedStudent);
      }
    } catch (error: any) {
      console.error("Failed to update student", error);
      toast({
        title: "Database Update Failed",
        description: error?.message || "Failed to save profile changes. Please verify field entries.",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] md:max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border/50 bg-muted/20">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <Edit className="h-4 w-4 text-brown-800 dark:text-amber-400" /> Edit Student Record
              </DialogTitle>
              <DialogDescription className="text-xs">
                {currentStudent ? (
                  <>Modifying profile for <strong>{currentStudent.name}</strong> ({currentStudent.admissionId || "No ID"})</>
                ) : (
                  "Loading student details..."
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {loadingStudent ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-brown-800 dark:text-amber-400" />
            <p className="text-xs font-semibold text-muted-foreground">Loading complete student record...</p>
          </div>
        ) : (
          <form onSubmit={handleEditSubmit} className="flex-1 flex flex-col min-h-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
              <div className="px-6 pt-3 pb-0 border-b border-border/40 bg-muted/10">
                <TabsList className="grid grid-cols-3 sm:grid-cols-6 h-auto p-1 bg-muted/50 rounded-md">
                  <TabsTrigger value="identity" className="text-xs font-bold py-1.5 gap-1.5">
                    <User className="h-3 w-3" /> Identity
                  </TabsTrigger>
                  <TabsTrigger value="contact" className="text-xs font-bold py-1.5 gap-1.5">
                    <Mail className="h-3 w-3" /> Family
                  </TabsTrigger>
                  <TabsTrigger value="address" className="text-xs font-bold py-1.5 gap-1.5">
                    <MapPin className="h-3 w-3" /> Address
                  </TabsTrigger>
                  <TabsTrigger value="academics" className="text-xs font-bold py-1.5 gap-1.5">
                    <GraduationCap className="h-3 w-3" /> Schooling
                  </TabsTrigger>
                  <TabsTrigger value="semesters" className="text-xs font-bold py-1.5 gap-1.5">
                    <Layers className="h-3 w-3" /> Semesters
                  </TabsTrigger>
                  <TabsTrigger value="handles" className="text-xs font-bold py-1.5 gap-1.5">
                    <Code className="h-3 w-3" /> Handles
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {/* Tab 1: Identity & Institutional */}
                <TabsContent value="identity" className="m-0 space-y-4">
                  {/* Card 1: Student Identity & Institution */}
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <User className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Primary Student Identity & Academic Core
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Full Name <span className="text-rose-500">*</span></Label>
                        <Input
                          value={editFormData.name || ""}
                          onChange={e => {
                            setEditFormData({ ...editFormData, name: e.target.value });
                            if (errors.name) setErrors({ ...errors, name: "" });
                          }}
                          placeholder="Full student name"
                          className={cn(errors.name && "border-rose-500 focus-visible:ring-rose-500")}
                        />
                        {errors.name && <p className="text-[10px] text-rose-500 font-semibold">{errors.name}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Admission ID <span className="text-rose-500">*</span></Label>
                        <Input
                          value={editFormData.admissionId || ""}
                          onChange={e => {
                            setEditFormData({ ...editFormData, admissionId: e.target.value.toUpperCase() });
                            if (errors.admissionId) setErrors({ ...errors, admissionId: "" });
                          }}
                          placeholder="e.g. 2021CS001"
                          className={cn(errors.admissionId && "border-rose-500 focus-visible:ring-rose-500 font-mono")}
                        />
                        {errors.admissionId && <p className="text-[10px] text-rose-500 font-semibold">{errors.admissionId}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">University Roll No</Label>
                        <Input
                          value={editFormData.rollNo || ""}
                          onChange={e => setEditFormData({ ...editFormData, rollNo: e.target.value })}
                          placeholder="e.g. 2100970100001"
                          className="font-mono"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Official Institutional Email</Label>
                        <Input
                          type="email"
                          value={editFormData.email || ""}
                          onChange={e => setEditFormData({ ...editFormData, email: e.target.value })}
                          placeholder="student@glbitm.ac.in"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Branch <span className="text-rose-500">*</span></Label>
                        <Select
                          value={editFormData.branch || ""}
                          onValueChange={v => {
                            setEditFormData({ ...editFormData, branch: v });
                            if (errors.branch) setErrors({ ...errors, branch: "" });
                          }}
                        >
                          <SelectTrigger className={cn(errors.branch && "border-rose-500 focus-visible:ring-rose-500")}>
                            <SelectValue placeholder="Select Branch" />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {activeBranchOptions.map((b: { value: string; label: string }) => (
                              <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {errors.branch && <p className="text-[10px] text-rose-500 font-semibold">{errors.branch}</p>}
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Graduation Year <span className="text-rose-500">*</span></Label>
                        <Select
                          value={editFormData.year || ""}
                          onValueChange={v => setEditFormData({ ...editFormData, year: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Year" />
                          </SelectTrigger>
                          <SelectContent>
                            {getYearOptions().map(y => (
                              <SelectItem key={y} value={y}>{y}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Academic Enrollment Details */}
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <Layers className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Academic Enrollment Details
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Current Semester <span className="text-rose-500">*</span></Label>
                        <Select
                          value={editFormData.currentSemester || ""}
                          onValueChange={v => setEditFormData({ ...editFormData, currentSemester: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Semester" />
                          </SelectTrigger>
                          <SelectContent>
                            {getSemesterOptions().map(s => (
                              <SelectItem key={s} value={s.toString()}>Semester {s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Student Entry Type</Label>
                        <Select
                          value={editFormData.studentType || "Regular Entry"}
                          onValueChange={v => setEditFormData({ ...editFormData, studentType: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Regular Entry">Regular Entry</SelectItem>
                            <SelectItem value="Lateral Entry">Lateral Entry</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Course Name</Label>
                        <Input
                          value={editFormData.course || ""}
                          onChange={e => setEditFormData({ ...editFormData, course: e.target.value })}
                          placeholder="Bachelor of Technology"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Personal Demographics */}
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <Sparkles className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Personal Demographics
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Date of Birth</Label>
                        <Input
                          type="date"
                          value={editFormData.dob || ""}
                          onChange={e => setEditFormData({ ...editFormData, dob: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Gender</Label>
                        <Select
                          value={editFormData.gender || "Male"}
                          onValueChange={v => setEditFormData({ ...editFormData, gender: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Gender" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 2: Contact & Family Details */}
                <TabsContent value="contact" className="m-0 space-y-4">
                  {/* Card 1: Student Direct Contact */}
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <Mail className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Student Direct Contact
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Personal Email Address</Label>
                        <Input
                          type="email"
                          value={editFormData.personalEmail || ""}
                          onChange={e => setEditFormData({ ...editFormData, personalEmail: e.target.value })}
                          placeholder="e.g. personal@gmail.com"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Primary Mobile Number</Label>
                        <Input
                          type="tel"
                          value={editFormData.mobileNo || ""}
                          onChange={e => setEditFormData({ ...editFormData, mobileNo: e.target.value })}
                          placeholder="10-digit mobile number"
                          maxLength={10}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Alternate Mobile Number</Label>
                        <Input
                          type="tel"
                          value={editFormData.altMobile || ""}
                          onChange={e => setEditFormData({ ...editFormData, altMobile: e.target.value })}
                          placeholder="Optional alternate mobile"
                          maxLength={10}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Father's Information */}
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <User className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Father's Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Father's Name</Label>
                        <Input
                          value={editFormData.fatherName || ""}
                          onChange={e => setEditFormData({ ...editFormData, fatherName: e.target.value })}
                          placeholder="Father's full name"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Father's Contact</Label>
                        <Input
                          type="tel"
                          value={editFormData.fatherMobile || ""}
                          onChange={e => setEditFormData({ ...editFormData, fatherMobile: e.target.value })}
                          placeholder="10-digit mobile"
                          maxLength={10}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Father's Email</Label>
                        <Input
                          type="email"
                          value={editFormData.fatherEmail || ""}
                          onChange={e => setEditFormData({ ...editFormData, fatherEmail: e.target.value })}
                          placeholder="father@example.com"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Father's Occupation</Label>
                        <Input
                          value={editFormData.fatherOccupation || ""}
                          onChange={e => setEditFormData({ ...editFormData, fatherOccupation: e.target.value })}
                          placeholder="Occupation / Profession"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Mother's Information */}
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <User className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Mother's Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Mother's Name</Label>
                        <Input
                          value={editFormData.motherName || ""}
                          onChange={e => setEditFormData({ ...editFormData, motherName: e.target.value })}
                          placeholder="Mother's full name"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Mother's Contact</Label>
                        <Input
                          type="tel"
                          value={editFormData.motherMobile || ""}
                          onChange={e => setEditFormData({ ...editFormData, motherMobile: e.target.value })}
                          placeholder="10-digit mobile"
                          maxLength={10}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Mother's Email</Label>
                        <Input
                          type="email"
                          value={editFormData.motherEmail || ""}
                          onChange={e => setEditFormData({ ...editFormData, motherEmail: e.target.value })}
                          placeholder="mother@example.com"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Mother's Occupation</Label>
                        <Input
                          value={editFormData.motherOccupation || ""}
                          onChange={e => setEditFormData({ ...editFormData, motherOccupation: e.target.value })}
                          placeholder="Occupation / Profession"
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 3: Residential Address */}
                <TabsContent value="address" className="m-0 space-y-5">
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Present / Current Address
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">House / Flat / Plot No</Label>
                        <Input
                          value={editFormData.presentHouseNo || ""}
                          onChange={e => setEditFormData({ ...editFormData, presentHouseNo: e.target.value })}
                          placeholder="e.g. Flat 402, Block B"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Locality / Street</Label>
                        <Input
                          value={editFormData.presentLocality || ""}
                          onChange={e => setEditFormData({ ...editFormData, presentLocality: e.target.value })}
                          placeholder="e.g. Knowledge Park III"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">City / Town</Label>
                        <Input
                          value={editFormData.presentCity || ""}
                          onChange={e => setEditFormData({ ...editFormData, presentCity: e.target.value })}
                          placeholder="e.g. Greater Noida"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">District</Label>
                        <Input
                          value={editFormData.presentDistrict || ""}
                          onChange={e => setEditFormData({ ...editFormData, presentDistrict: e.target.value })}
                          placeholder="e.g. Gautam Buddha Nagar"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">State</Label>
                        <Input
                          value={editFormData.presentState || ""}
                          onChange={e => setEditFormData({ ...editFormData, presentState: e.target.value })}
                          placeholder="e.g. Uttar Pradesh"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Pincode</Label>
                        <Input
                          value={editFormData.presentPincode || ""}
                          onChange={e => setEditFormData({ ...editFormData, presentPincode: e.target.value })}
                          placeholder="e.g. 201306"
                          maxLength={6}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyPresentAddress}
                      className="text-xs font-semibold gap-2 border-border/80 bg-card hover:bg-muted text-foreground hover:text-foreground shadow-xs transition-colors"
                    >
                      {copiedAddress ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" />
                      )}
                      <span>{copiedAddress ? "Copied to Permanent Address!" : "Copy Present to Permanent Address"}</span>
                    </Button>
                  </div>

                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <Building className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Permanent / Domicile Address
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">House / Flat / Plot No</Label>
                        <Input
                          value={editFormData.permanentHouseNo || ""}
                          onChange={e => setEditFormData({ ...editFormData, permanentHouseNo: e.target.value })}
                          placeholder="e.g. House No 12"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Locality / Street</Label>
                        <Input
                          value={editFormData.permanentLocality || ""}
                          onChange={e => setEditFormData({ ...editFormData, permanentLocality: e.target.value })}
                          placeholder="e.g. Civil Lines"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">City / Town</Label>
                        <Input
                          value={editFormData.permanentCity || ""}
                          onChange={e => setEditFormData({ ...editFormData, permanentCity: e.target.value })}
                          placeholder="e.g. Lucknow"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">District</Label>
                        <Input
                          value={editFormData.permanentDistrict || ""}
                          onChange={e => setEditFormData({ ...editFormData, permanentDistrict: e.target.value })}
                          placeholder="e.g. Lucknow"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">State</Label>
                        <Input
                          value={editFormData.permanentState || ""}
                          onChange={e => setEditFormData({ ...editFormData, permanentState: e.target.value })}
                          placeholder="e.g. Uttar Pradesh"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Pincode</Label>
                        <Input
                          value={editFormData.permanentPincode || ""}
                          onChange={e => setEditFormData({ ...editFormData, permanentPincode: e.target.value })}
                          placeholder="e.g. 226001"
                          maxLength={6}
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 4: Schooling & Prior Academics */}
                <TabsContent value="academics" className="m-0 space-y-5">
                  <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                      <GraduationCap className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Class 10th (Secondary School)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="col-span-1 sm:col-span-2 space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">School Name</Label>
                        <Input
                          value={editFormData.class10School || ""}
                          onChange={e => setEditFormData({ ...editFormData, class10School: e.target.value })}
                          placeholder="e.g. Delhi Public School"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Board</Label>
                        <Select
                          value={editFormData.class10Board || ""}
                          onValueChange={v => setEditFormData({ ...editFormData, class10Board: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Board" />
                          </SelectTrigger>
                          <SelectContent className="max-h-56">
                            {BOARDS.map(b => (
                              <SelectItem key={b} value={b}>{b}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Aggregate %</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={editFormData.class10Percentage || ""}
                          onChange={e => setEditFormData({ ...editFormData, class10Percentage: e.target.value })}
                          placeholder="e.g. 92.50"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-foreground/90">Passing Year</Label>
                        <Input
                          type="number"
                          value={editFormData.class10Year || ""}
                          onChange={e => setEditFormData({ ...editFormData, class10Year: e.target.value })}
                          placeholder="e.g. 2019"
                        />
                      </div>
                    </div>
                  </div>

                  {editFormData.studentType === "Lateral Entry" ? (
                    <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                        <GraduationCap className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Diploma Record (Lateral Entry)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="col-span-1 sm:col-span-2 space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Institute / Polytechnic</Label>
                          <Input
                            value={editFormData.diplomaInstitute || ""}
                            onChange={e => setEditFormData({ ...editFormData, diplomaInstitute: e.target.value })}
                            placeholder="e.g. Govt Polytechnic College"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Diploma Branch</Label>
                          <Input
                            value={editFormData.diplomaBranch || ""}
                            onChange={e => setEditFormData({ ...editFormData, diplomaBranch: e.target.value })}
                            placeholder="e.g. Computer Science"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Aggregate %</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={editFormData.diplomaPercentage || ""}
                            onChange={e => setEditFormData({ ...editFormData, diplomaPercentage: e.target.value })}
                            placeholder="e.g. 84.50"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Passing Year</Label>
                          <Input
                            type="number"
                            value={editFormData.diplomaYear || ""}
                            onChange={e => setEditFormData({ ...editFormData, diplomaYear: e.target.value })}
                            placeholder="e.g. 2022"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-lg bg-card border border-border/80 shadow-xs space-y-3.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5 border-b border-border/40 pb-2">
                        <GraduationCap className="h-3.5 w-3.5 text-brown-800 dark:text-amber-400" /> Class 12th (Senior Secondary)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="col-span-1 sm:col-span-2 space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">School Name</Label>
                          <Input
                            value={editFormData.class12School || ""}
                            onChange={e => setEditFormData({ ...editFormData, class12School: e.target.value })}
                            placeholder="e.g. St. Xavier Senior Secondary"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Board</Label>
                          <Select
                            value={editFormData.class12Board || ""}
                            onValueChange={v => setEditFormData({ ...editFormData, class12Board: v })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select Board" />
                            </SelectTrigger>
                            <SelectContent className="max-h-56">
                              {BOARDS.map(b => (
                                <SelectItem key={b} value={b}>{b}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Overall %</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={editFormData.class12Percentage || ""}
                            onChange={e => setEditFormData({ ...editFormData, class12Percentage: e.target.value })}
                            placeholder="e.g. 88.00"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">PCM %</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={editFormData.class12PcmPercentage || ""}
                            onChange={e => setEditFormData({ ...editFormData, class12PcmPercentage: e.target.value })}
                            placeholder="e.g. 85.00"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Maths %</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={editFormData.class12MathPercentage || ""}
                            onChange={e => setEditFormData({ ...editFormData, class12MathPercentage: e.target.value })}
                            placeholder="e.g. 90.00"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-foreground/90">Passing Year</Label>
                          <Input
                            type="number"
                            value={editFormData.class12Year || ""}
                            onChange={e => setEditFormData({ ...editFormData, class12Year: e.target.value })}
                            placeholder="e.g. 2021"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* Tab 5: Semesters & CGPA */}
                <TabsContent value="semesters" className="m-0 space-y-5">
                  {/* High Contrast Academic Standing Hero Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-lg bg-gradient-to-br from-brown-900 via-brown-850 to-brown-950 text-white border border-brown-700/80 shadow-md">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-amber-400" />
                        <Label className="text-sm font-black uppercase tracking-wider text-white">Cumulative Academic Standing</Label>
                      </div>
                      <p className="text-xs text-white/80 leading-relaxed">
                        {calculatedAverageCgpa ? (
                          <span className="flex flex-wrap items-center gap-2">
                            <span>Computed Average: <strong className="text-amber-300 font-mono text-sm">{calculatedAverageCgpa} CGPA</strong></span>
                            {calculatedAveragePercentage && (
                              <Badge variant="outline" className="text-[11px] font-mono font-bold bg-white/10 text-white border-white/20">
                                {calculatedAveragePercentage}% Aggregate
                              </Badge>
                            )}
                          </span>
                        ) : (
                          "Calculated automatically from all valid semester results below, or enter manually."
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] uppercase font-bold text-white/70 tracking-wider block">Overall CGPA</span>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={calculatedAverageCgpa || editFormData.cgpa || ""}
                          onChange={e => setEditFormData({ ...editFormData, cgpa: e.target.value })}
                          className="w-28 text-right font-mono font-black text-base bg-white text-brown-950 border-white/20 h-9"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold uppercase text-foreground">
                        Semester Records & Progression (Semesters 1 to 8)
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        All fields (SGPA, %, Marks, Backlogs) sync directly to student database
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {editSemesterResults.map((sem, idx) => {
                        const semPct = sem.percentage || (sem.obtainedMarks && sem.totalMarks && Number(sem.totalMarks) > 0 ? ((Number(sem.obtainedMarks) / Number(sem.totalMarks)) * 100).toFixed(2) : (sem.sgpa ? (Number(sem.sgpa) * 10).toFixed(2) : null));
                        const hasBacklogs = sem.backlogs && parseInt(sem.backlogs) > 0;
                        const currentSemNum = parseInt(editFormData.currentSemester) || 8;
                        const isFuture = sem.semester > currentSemNum;

                        return (
                          <div
                            key={sem.semester}
                            className={cn(
                              "p-4 rounded-lg shadow-xs space-y-3 transition-all",
                              isFuture
                                ? "border border-dashed border-border/80 bg-muted/15 opacity-80"
                                : "bg-card border border-border/80"
                            )}
                          >
                            <div className="flex items-center justify-between pb-2 border-b border-border/40">
                              <div className="flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded bg-brown-900 text-white text-xs font-bold font-mono">
                                  S{sem.semester}
                                </span>
                                <span className="text-xs font-bold text-foreground">Semester {sem.semester}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {semPct ? (
                                  <Badge variant="outline" className="font-mono text-[10px] font-bold bg-muted/60 text-foreground border-border/80">
                                    {semPct}%
                                  </Badge>
                                ) : null}
                                {hasBacklogs ? (
                                  <Badge variant="destructive" className="text-[10px] font-bold px-1.5 py-0">
                                    {sem.backlogs} Backlog{Number(sem.backlogs) > 1 ? "s" : ""}
                                  </Badge>
                                ) : sem.sgpa && Number(sem.sgpa) > 0 ? (
                                  <Badge className="text-[10px] font-bold bg-emerald-600 text-white hover:bg-emerald-600 px-1.5 py-0">
                                    Passed
                                  </Badge>
                                ) : isFuture ? (
                                  <Badge variant="outline" className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-500/30">
                                    Not Yet Open
                                  </Badge>
                                ) : (
                                  <span className="text-[10px] text-muted-foreground font-semibold">Not Set</span>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                              {/* SGPA */}
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold uppercase text-muted-foreground">SGPA</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  max="10"
                                  placeholder="0.00"
                                  value={sem.sgpa}
                                  onChange={e => {
                                    const updated = [...editSemesterResults];
                                    updated[idx].sgpa = e.target.value;
                                    if (!updated[idx].obtainedMarks && !updated[idx].totalMarks && e.target.value) {
                                      const val = parseFloat(e.target.value);
                                      if (!isNaN(val)) {
                                        updated[idx].percentage = (val * 10).toFixed(2);
                                      }
                                    }
                                    setEditSemesterResults(updated);
                                  }}
                                  className="h-8 text-xs font-mono font-bold"
                                />
                              </div>

                              {/* Percentage */}
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Percentage (%)</Label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  max="100"
                                  placeholder="e.g. 84.50"
                                  value={sem.percentage}
                                  onChange={e => {
                                    const updated = [...editSemesterResults];
                                    updated[idx].percentage = e.target.value;
                                    setEditSemesterResults(updated);
                                  }}
                                  className="h-8 text-xs font-mono font-bold"
                                />
                              </div>

                              {/* Backlogs */}
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Backlogs</Label>
                                <Input
                                  type="number"
                                  min="0"
                                  placeholder="0"
                                  value={sem.backlogs}
                                  onChange={e => {
                                    const updated = [...editSemesterResults];
                                    updated[idx].backlogs = e.target.value;
                                    setEditSemesterResults(updated);
                                  }}
                                  className="h-8 text-xs font-mono"
                                />
                              </div>

                              {/* Obtained Marks */}
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Obtained Marks</Label>
                                <Input
                                  type="number"
                                  min="0"
                                  placeholder="e.g. 840"
                                  value={sem.obtainedMarks}
                                  onChange={e => {
                                    const updated = [...editSemesterResults];
                                    updated[idx].obtainedMarks = e.target.value;
                                    const obt = parseFloat(e.target.value);
                                    const tot = parseFloat(updated[idx].totalMarks);
                                    if (!isNaN(obt) && !isNaN(tot) && tot > 0) {
                                      updated[idx].percentage = ((obt / tot) * 100).toFixed(2);
                                    }
                                    setEditSemesterResults(updated);
                                  }}
                                  className="h-8 text-xs font-mono"
                                />
                              </div>

                              {/* Total Marks */}
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Total Marks</Label>
                                <Input
                                  type="number"
                                  min="0"
                                  placeholder="e.g. 1000"
                                  value={sem.totalMarks}
                                  onChange={e => {
                                    const updated = [...editSemesterResults];
                                    updated[idx].totalMarks = e.target.value;
                                    const obt = parseFloat(updated[idx].obtainedMarks);
                                    const tot = parseFloat(e.target.value);
                                    if (!isNaN(obt) && !isNaN(tot) && tot > 0) {
                                      updated[idx].percentage = ((obt / tot) * 100).toFixed(2);
                                    }
                                    setEditSemesterResults(updated);
                                  }}
                                  className="h-8 text-xs font-mono"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 6: Algorithmic Handles & Socials */}
                <TabsContent value="handles" className="m-0 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 p-4 rounded-lg bg-card border border-border/80 shadow-xs">
                      <Label className="text-xs font-bold uppercase text-[#FFA116] flex items-center gap-1.5">
                        <Code className="h-3.5 w-3.5" /> LeetCode Profile / Handle
                      </Label>
                      <Input
                        value={editFormData.leetcodeId || ""}
                        onChange={e => setEditFormData({ ...editFormData, leetcodeId: e.target.value })}
                        placeholder="e.g. priyanshu-singh"
                        className="font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1.5 p-4 rounded-lg bg-card border border-border/80 shadow-xs">
                      <Label className="text-xs font-bold uppercase text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                        <Code className="h-3.5 w-3.5 text-purple-700 dark:text-purple-400" /> GitHub Profile / Handle
                      </Label>
                      <Input
                        value={editFormData.githubId || ""}
                        onChange={e => setEditFormData({ ...editFormData, githubId: e.target.value })}
                        placeholder="e.g. priyanshu-singh"
                        className="font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1.5 p-4 rounded-lg bg-card border border-border/80 shadow-xs">
                      <Label className="text-xs font-bold uppercase text-[#0A66C2] flex items-center gap-1.5">
                        <Code className="h-3.5 w-3.5" /> LinkedIn Profile / Handle
                      </Label>
                      <Input
                        value={editFormData.linkedinId || ""}
                        onChange={e => setEditFormData({ ...editFormData, linkedinId: e.target.value })}
                        placeholder="e.g. in/priyanshu-singh"
                        className="font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1.5 p-4 rounded-lg bg-card border border-border/80 shadow-xs">
                      <Label className="text-xs font-bold uppercase text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                        <Code className="h-3.5 w-3.5" /> External Resume Link (PDF URL)
                      </Label>
                      <Input
                        type="url"
                        value={editFormData.resumeLink || ""}
                        onChange={e => setEditFormData({ ...editFormData, resumeLink: e.target.value })}
                        placeholder="https://drive.google.com/file/d/..."
                        className="text-xs"
                      />
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>

            <DialogFooter className="px-6 py-4 border-t border-border/50 bg-muted/20 flex flex-row items-center justify-between gap-3">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="shadow-md shadow-primary/20 font-bold">
                {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving Changes...</> : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
