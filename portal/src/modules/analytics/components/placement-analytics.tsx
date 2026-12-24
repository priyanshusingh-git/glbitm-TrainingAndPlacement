"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { BarChart3, TrendingUp, Info, Download } from"lucide-react"
import { Button } from"@/components/ui/button"
import { exportToCSV } from"@/lib/export-utils"
import {
 Select,
 SelectContent,
 SelectItem,
 SelectTrigger,
 SelectValue,
} from"@/components/ui/select"
import {
 ChartContainer,
 ChartTooltip,
 ChartTooltipContent,
 ChartLegend,
 ChartLegendContent,
} from"@/components/ui/chart"
import {
  Bar,
  BarChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Area,
  AreaChart,
  ComposedChart,
} from "recharts"
import { placementData, departmentData } from "@/data/stats"

interface PlacementAnalyticsProps {
 analytics?: any[];
 placementRate?: number;
 branchDistribution?: any[];
}

const placementChartConfig = {
 placed: {
 label:"Students Placed",
 color:"var(--primary)",
 },
 offers: {
 label:"Total Offers",
 color:"var(--accent)",
 },
}

const departmentChartConfig = {
 placed: {
 label:"Placed",
 color:"var(--primary)",
 },
 total: {
 label:"Total Students",
 color:"var(--muted)",
 },
}

export function PlacementAnalytics({ analytics, placementRate = 0, branchDistribution }: PlacementAnalyticsProps) {
 const [period, setPeriod] = useState("this-year");
 const baseData = analytics || placementData;
 const currentData = period === "last-quarter" ? baseData.slice(-3) : baseData;
 const currentBranchData = branchDistribution || departmentData;
 const suffix = period === "last-quarter" ? "Last 3 Months" : period === "all-time" ? "Cumulative" : "2025-26";

 const handleExport = () => {
 exportToCSV(currentData, 'Placement_Analytics', [
 { key: 'month', label: 'Month' },
 { key: 'placed', label: 'Students Placed' },
 { key: 'offers', label: 'Total Offers Provided' }
 ])
 }

 return (
 <Card className="overflow-hidden py-0 gap-0">
 <CardHeader className="flex flex-col justify-between gap-4 border-b border-border/60 bg-muted/10 py-4 sm:flex-row sm:items-center">
 <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
 <CardTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight">
    <div className="rounded-sm border border-border/60 bg-primary/10 p-2 shadow-sm">
      <BarChart3 className="h-5 w-5 text-primary" />
    </div>
 Analytics
 </CardTitle>
 <div className="flex items-center gap-1.5 rounded-sm border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold uppercase text-emerald-500">
 <TrendingUp className="h-3 w-3" />
 <span>+22% YoY</span>
 </div>
 </div>
 <div className="flex items-center gap-2 self-end sm:self-auto">
 <Select value={period} onValueChange={setPeriod}>
 <SelectTrigger className="h-8 w-[140px] border-border/70 text-xs font-medium">
 <SelectValue placeholder="Period" />
 </SelectTrigger>
 <SelectContent>
 <SelectItem value="this-year">Session 25-26</SelectItem>
 <SelectItem value="last-quarter">Last 3 Months</SelectItem>
 <SelectItem value="all-time">Cumulative</SelectItem>
 </SelectContent>
 </Select>
 <Button variant="outline" size="sm" className="h-8 gap-2 text-xs font-medium" onClick={handleExport}>
 <Download className="h-3 w-3" />
 Export
 </Button>
 </div>
 </CardHeader>
 <CardContent className="p-5 space-y-8">
      <div className="premium-muted rounded-md border border-border/60 p-3 md:p-4">
        <div className="mb-4 md:mb-6 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">Recruitment Velocity</p>
            <p className="text-sm font-semibold text-foreground">Hiring trend for session {suffix}</p>
          </div>
        </div>
        <div className="overflow-hidden w-full">
          <ChartContainer config={placementChartConfig} className="h-48 w-full md:h-64">
            <ComposedChart data={currentData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="placedGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/20" />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 9, fontWeight: 700, fill: 'var(--muted-foreground)' }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 9, fontWeight: 700, fill: 'var(--muted-foreground)' }}
                width={28}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Area
                type="monotone"
                dataKey="placed"
                stroke="var(--primary)"
                strokeWidth={3}
                fill="url(#placedGradient)"
                animationDuration={2000}
              />
              <Line
                type="monotone"
                dataKey="offers"
                stroke="var(--accent)"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
            </ComposedChart>
          </ChartContainer>
        </div>
      </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
 <div className="space-y-5">
  <h4 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
    <Info className="h-3 w-3 text-primary" />
    Branch Distribution
  </h4>
 <ChartContainer config={departmentChartConfig} className="h-48 w-full">
 <BarChart data={currentBranchData} layout="vertical" margin={{ left: -10 }}>
 <XAxis type="number" hide />
 <YAxis
 type="category"
 dataKey="department"
 tickLine={false}
 axisLine={false}
 tick={{ fontSize: 10, fontWeight: 800, fill: 'var(--foreground)' }}
 width={40}
 />
 <ChartTooltip content={<ChartTooltipContent />} />
 <Bar
 dataKey="total"
 fill="var(--muted)"
 radius={[0, 4, 4, 0]}
 opacity={0.5}
 barSize={16}
 />
 <Bar
 dataKey="placed"
 fill="var(--primary)"
 radius={[0, 4, 4, 0]}
 barSize={16}
 />
 </BarChart>
 </ChartContainer>
 </div>

 <div className="premium-tint flex flex-col justify-center space-y-3 rounded-md border border-brown-800/15 p-5 text-center">
 <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brown-800/70">Milestone Reached</p>
      <Heading variant="page-title" as="div" className="tabular-nums">{placementRate}%</Heading>
 <p className="text-sm text-muted-foreground leading-relaxed">
 Overall placement percentage reached for the current graduating batch.
 </p>
  <div className="pt-2">
    <div className="h-2 w-full overflow-hidden rounded-sm bg-primary/10">
      <div className="h-full bg-primary transition-all duration-500" style={{ width: `${placementRate}%` }} />
    </div>
  </div>
 </div>
 </div>
 </CardContent>
 </Card>
 )
}
