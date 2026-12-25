"use client"

import React, { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { exportToCSV } from "@/lib/export-utils"
import { getPlacementCycleOptions } from "@/lib/academic-cycle"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Download, FileSpreadsheet, Loader2, ShieldCheck } from "lucide-react"

export function StatutoryReportsPanel() {
  const [data, setData] = useState<any>(null)
  const [loadedCycle, setLoadedCycle] = useState<string | null>(null)
  const [cycle, setCycle] = useState("all")
  const cycleOptions = getPlacementCycleOptions()
  const loading = loadedCycle !== cycle

  useEffect(() => {
    let cancelled = false
    const qs = cycle !== "all" ? `?cycle=${encodeURIComponent(cycle)}` : ""
    api
      .get(`/analytics/statutory${qs}`, { fresh: true })
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch(() => {
        if (!cancelled) setData(null)
      })
      .finally(() => {
        if (!cancelled) setLoadedCycle(cycle)
      })
    return () => {
      cancelled = true
    }
  }, [cycle])

  if (loading) {
    return (
      <Card className="p-6 flex items-center justify-center text-xs text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading NAAC / NBA / NIRF Statutory Reports...
      </Card>
    )
  }

  if (!data?.overview) return null

  const { overview, branchSummary = [], offerRegister = [], trainingReadiness = [] } = data

  const handleExportBranch = () => {
    exportToCSV(branchSummary, `NAAC-NIRF-Branch-Summary-${new Date().toISOString().slice(0, 10)}`, [
      { key: "branch", label: "Branch" },
      { key: "totalStudents", label: "Total Students" },
      { key: "optedOut", label: "Opted Out (Higher Studies)" },
      { key: "eligiblePool", label: "Eligible Pool" },
      { key: "placedStudents", label: "Placed Students" },
      { key: "totalOffers", label: "Total Offers" },
      { key: "placementPercent", label: "Placement %" },
      { key: "avgCtc", label: "Avg CTC (LPA)" },
      { key: "medianCtc", label: "Median CTC (LPA)" },
      { key: "highestCtc", label: "Highest CTC (LPA)" },
    ])
  }

  const handleExportOffers = () => {
    exportToCSV(offerRegister, `NIRF-Offer-Register-${new Date().toISOString().slice(0, 10)}`, [
      { key: "studentName", label: "Student Name" },
      { key: "rollNo", label: "Roll No" },
      { key: "email", label: "Email" },
      { key: "branch", label: "Branch" },
      { key: "year", label: "Year" },
      { key: "company", label: "Company" },
      { key: "role", label: "Role" },
      { key: "offerType", label: "Offer Type" },
      { key: "ctc", label: "CTC" },
      { key: "offerStatus", label: "Acceptance Status" },
      { key: "hasOfferLetter", label: "Offer Letter Attached" },
      { key: "joiningDate", label: "Joining Date" },
    ])
  }

  const handleExportReadiness = () => {
    exportToCSV(trainingReadiness, `CDC-Training-Readiness-${new Date().toISOString().slice(0, 10)}`, [
      { key: "name", label: "Student Name" },
      { key: "rollNo", label: "Roll No" },
      { key: "branch", label: "Branch" },
      { key: "cgpa", label: "CGPA" },
      { key: "attendancePercent", label: "Attendance %" },
      { key: "sessionsAttended", label: "Sessions Attended" },
      { key: "sessionsTotal", label: "Total Sessions" },
      { key: "noShowCount", label: "Drive No-Shows" },
      { key: "status", label: "Readiness Status" },
    ])
  }

  return (
    <Card className="overflow-hidden py-0 gap-0">
      <CardHeader className="border-b border-border/60 bg-muted/10 py-3.5 px-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <ShieldCheck className="h-4 w-4 text-brown-800 dark:text-amber-400" />
              NAAC / NBA / NIRF Statutory Reports
            </CardTitle>
            <CardDescription className="text-xs">
              Opted-out students ({overview.optedOutStudents}) are excluded from the eligible placement denominator.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={cycle} onValueChange={setCycle}>
              <SelectTrigger className="h-8 w-[140px] text-xs bg-card">
                <SelectValue placeholder="All Cycles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cycles</SelectItem>
                {cycleOptions.map((c) => (
                  <SelectItem key={c} value={c}>Cycle {c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={handleExportBranch} className="h-8 text-xs gap-1.5 cursor-pointer">
              <Download className="h-3.5 w-3.5" /> Branch Summary (.xlsx)
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportOffers} className="h-8 text-xs gap-1.5 cursor-pointer">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Offer Register (.xlsx)
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportReadiness} className="h-8 text-xs gap-1.5 cursor-pointer">
              <Download className="h-3.5 w-3.5" /> Attendance Readiness (.xlsx)
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="rounded-md border border-border/60 bg-muted/15 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Eligible Pool</p>
            <p className="text-lg font-bold font-display tabular-nums">{overview.eligiblePool}</p>
          </div>
          <div className="rounded-md border border-border/60 bg-muted/15 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Opted Out</p>
            <p className="text-lg font-bold font-display tabular-nums">{overview.optedOutStudents}</p>
          </div>
          <div className="rounded-md border border-border/60 bg-muted/15 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Placement %</p>
            <p className="text-lg font-bold font-display tabular-nums text-success">{overview.placementPercent}%</p>
          </div>
          <div className="rounded-md border border-border/60 bg-muted/15 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Median CTC</p>
            <p className="text-lg font-bold font-display tabular-nums">{overview.medianCtc} LPA</p>
          </div>
          <div className="rounded-md border border-border/60 bg-muted/15 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Highest CTC</p>
            <p className="text-lg font-bold font-display tabular-nums text-amber-700 dark:text-amber-400">{overview.highestCtc} LPA</p>
          </div>
        </div>

        <div className="rounded-md border border-border/60 overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Branch</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Opted Out</TableHead>
                <TableHead className="text-right">Eligible</TableHead>
                <TableHead className="text-right">Placed</TableHead>
                <TableHead className="text-right">Offers</TableHead>
                <TableHead className="text-right">Placement %</TableHead>
                <TableHead className="text-right">Median CTC</TableHead>
                <TableHead className="text-right">Highest CTC</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {branchSummary.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-6 text-center text-xs text-muted-foreground">
                    No statutory data available yet.
                  </TableCell>
                </TableRow>
              ) : (
                branchSummary.map((row: any) => (
                  <TableRow key={row.branch}>
                    <TableCell className="font-semibold text-xs">{row.branch}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{row.totalStudents}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">{row.optedOut}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{row.eligiblePool}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold">{row.placedStudents}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{row.totalOffers}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className="text-[10px] font-bold">
                        {row.placementPercent}%
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">{row.medianCtc} LPA</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-amber-700 dark:text-amber-400">
                      {row.highestCtc} LPA
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
