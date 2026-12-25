"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { api } from "@/lib/api"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { LoadingGrid } from "@/components/ui/loading-states"
import { inferDegreeFromBranch } from "@/data/programs"
import { Printer, ArrowLeft, CheckCircle2, Mail, Phone, MapPin, Globe, Github, Linkedin } from "lucide-react"

export function ResumeBuilderClient() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get("/students/profile")
      .then((data) => setProfile(data))
      .catch(() => setProfile(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-4 pb-8">
        <PageHeader
          title="Standardized Resume"
          description="Verified GL Bajaj T&P resume generated directly from your ERP profile."
          className="mb-4"
        />
        <LoadingGrid items={2} />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="space-y-4 pb-8">
        <PageHeader title="Standardized Resume" description="Could not load student profile." className="mb-4" />
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Please complete your student profile first.
        </Card>
      </div>
    )
  }

  const email = profile.user?.email || profile.email || ""
  const skills: string[] = Array.isArray(profile.skills)
    ? profile.skills
    : typeof profile.skills === "string"
      ? profile.skills.split(",").map((s: string) => s.trim()).filter(Boolean)
      : []

  return (
    <div className="space-y-4 pb-10">
      <div className="print:hidden">
        <PageHeader
          title="GLBITM Standardized Resume"
          description="Auto-generated from your verified academics, projects, certifications, and coding profiles."
          className="mb-4"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" asChild className="h-9">
                <Link href="/student/profile">
                  <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Edit Profile
                </Link>
              </Button>
              <Button size="sm" onClick={() => window.print()} className="h-9 cursor-pointer">
                <Printer className="mr-1.5 h-3.5 w-3.5" /> Print / Save as PDF
              </Button>
            </div>
          }
        />
      </div>

      {/* Printable Resume Sheet */}
      <div className="mx-auto max-w-[820px] rounded-md border border-border/80 bg-white text-[#1E0F05] shadow-sm p-4 sm:p-8 lg:p-10 space-y-5 print:border-0 print:shadow-none print:p-4 print:max-w-none">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-[#512912] pb-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#3A1C0B]">
              {profile.name || "Student Name"}
            </h1>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7A5C42]">
              {inferDegreeFromBranch(profile.branch, profile.course).short} • {profile.branch || inferDegreeFromBranch(profile.branch, profile.course).full} • Roll No: {profile.rollNo || profile.admissionId || "N/A"}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-[#3A1C0B]">
              {email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3 text-[#7B4608]" /> {email}
                </span>
              )}
              {profile.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3 text-[#7B4608]" /> {profile.phone}
                </span>
              )}
              {profile.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#7B4608]" /> {profile.city}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-[#7B4608]">
              {profile.linkedinId && (
                <span className="inline-flex items-center gap-1">
                  <Linkedin className="h-3 w-3" /> {profile.linkedinId}
                </span>
              )}
              {profile.githubId && (
                <span className="inline-flex items-center gap-1">
                  <Github className="h-3 w-3" /> {profile.githubId}
                </span>
              )}
              {profile.portfolioUrl && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3 w-3" /> {profile.portfolioUrl}
                </span>
              )}
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="inline-flex items-center gap-1 rounded-sm border border-[#7B4608]/30 bg-[#FEF3D2] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7B4608]">
              <CheckCircle2 className="h-3 w-3" /> ERP Verified
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7A5C42] mt-1.5">
              GL Bajaj Institute of Technology &amp; Management
            </p>
          </div>
        </div>

        {/* Career Summary */}
        {profile.bio && (
          <section className="space-y-1">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
              Career Summary
            </h2>
            <p className="text-xs leading-relaxed text-[#1E0F05]">{profile.bio}</p>
          </section>
        )}

        {/* Education */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
            Academic Qualifications
          </h2>
          <div className="grid grid-cols-1 gap-1.5 text-xs">
            <div className="flex justify-between">
              <div>
                <span className="font-bold">
                  {(() => {
                    const deg = inferDegreeFromBranch(profile.branch, profile.course)
                    return profile.branch && profile.branch.toUpperCase() !== deg.short.toUpperCase()
                      ? `${deg.short} in ${profile.branch}`
                      : deg.full
                  })()}
                </span> — GLBITM, Greater Noida
              </div>
              <div className="font-mono font-semibold text-[#512912]">
                CGPA: {profile.cgpa ? Number(profile.cgpa).toFixed(2) : "N/A"} {profile.year ? `• Batch ${profile.year}` : ""}
              </div>
            </div>
            {(profile.class12Percentage || profile.diplomaPercentage) && (
              <div className="flex justify-between">
                <div>
                  <span className="font-semibold">{profile.diplomaPercentage ? "Diploma" : "Class XII (Senior Secondary)"}</span>
                </div>
                <div className="font-mono text-[#7A5C42]">
                  {profile.diplomaPercentage ? `${profile.diplomaPercentage}%` : `${profile.class12Percentage}%`}
                  {profile.class12Year ? ` (${profile.class12Year})` : ""}
                </div>
              </div>
            )}
            {profile.class10Percentage && (
              <div className="flex justify-between">
                <div>
                  <span className="font-semibold">Class X (Secondary)</span>
                </div>
                <div className="font-mono text-[#7A5C42]">
                  {profile.class10Percentage}%{profile.class10Year ? ` (${profile.class10Year})` : ""}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Technical Skills */}
        {skills.length > 0 && (
          <section className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
              Technical Skills
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill, idx) => (
                <Badge key={idx} variant="outline" className="text-[10px] font-medium border-[#DCC8B4] text-[#3A1C0B] bg-[#FDF7EF]">
                  {skill}
                </Badge>
              ))}
            </div>
          </section>
        )}

        {/* Projects */}
        {Array.isArray(profile.projects) && profile.projects.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
              Projects
            </h2>
            <div className="space-y-2">
              {profile.projects.map((p: any, idx: number) => (
                <div key={idx} className="space-y-0.5 text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-[#3A1C0B]">{p.title}</span>
                    {Array.isArray(p.techStack) && p.techStack.length > 0 && (
                      <span className="font-mono text-[10px] text-[#7A5C42]">{p.techStack.join(", ")}</span>
                    )}
                  </div>
                  {p.description && <p className="text-[11px] leading-snug text-[#1E0F05]/90">{p.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Experience */}
        {Array.isArray(profile.workExperience) && profile.workExperience.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
              Work Experience &amp; Internships
            </h2>
            <div className="space-y-2 text-xs">
              {profile.workExperience.map((w: any, idx: number) => (
                <div key={idx}>
                  <div className="flex justify-between font-bold text-[#3A1C0B]">
                    <span>{w.role || w.position} — {w.company}</span>
                    <span className="font-mono text-[10px] text-[#7A5C42]">{w.duration || ""}</span>
                  </div>
                  {w.description && <p className="text-[11px] text-[#1E0F05]/90 mt-0.5">{w.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Certifications & Hackathons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.isArray(profile.certifications) && profile.certifications.length > 0 && (
            <section className="space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
                Certifications
              </h2>
              <ul className="space-y-1 text-[11px] list-disc pl-4">
                {profile.certifications.map((c: any, idx: number) => (
                  <li key={idx}>
                    <span className="font-semibold">{c.name || c.title}</span>
                    {c.issuer ? ` — ${c.issuer}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {Array.isArray(profile.hackathons) && profile.hackathons.length > 0 && (
            <section className="space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
                Hackathons &amp; Achievements
              </h2>
              <ul className="space-y-1 text-[11px] list-disc pl-4">
                {profile.hackathons.map((h: any, idx: number) => (
                  <li key={idx}>
                    <span className="font-semibold">{h.name || h.title}</span>
                    {h.achievement ? ` (${h.achievement})` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Coding Profiles */}
        {Array.isArray(profile.codingProfiles) && profile.codingProfiles.length > 0 && (
          <section className="space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#512912] border-b border-[#DCC8B4] pb-1">
              Coding Profiles
            </h2>
            <div className="flex flex-wrap gap-3 text-[11px]">
              {profile.codingProfiles.map((cp: any, idx: number) => (
                <span key={idx} className="font-medium">
                  <strong className="text-[#512912]">{cp.platform}:</strong> {cp.username}
                </span>
              ))}
            </div>
          </section>
        )}

        <footer className="pt-3 border-t border-[#DCC8B4] flex items-center justify-between text-[10px] text-[#7A5C42]">
          <span>Generated by GL Bajaj Training &amp; Placement ERP</span>
          <span>Declaration: Information above is verified from institutional records.</span>
        </footer>
      </div>
    </div>
  )
}
