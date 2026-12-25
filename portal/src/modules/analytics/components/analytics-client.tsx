"use client"

import { useEffect, useState } from"react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from"@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from"@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from"@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend, LineChart, Line, PieChart, Pie, Cell } from"recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from"@/components/ui/chart"
import { Download, TrendingUp, Users, Building2, Award, Loader2 } from"lucide-react"
import { Button } from"@/components/ui/button"
import { api } from "@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { AnalyticsDetailed } from "@/types/training"
import { PageHeader } from "@/components/layout/page-header"
import { LoadingGrid, AnalyticsSkeleton } from "@/components/ui/loading-states"
import { StatutoryReportsPanel } from "@/modules/analytics/components/statutory-reports-panel"

const COLORS = ['var(--primary)', 'var(--accent)', 'var(--color-primary-700)', 'var(--color-accent-700)', 'var(--muted-foreground)'];

const chartConfig = {
 placed: { label:"Placed", color:"var(--primary)" },
 total: { label:"Total Students", color:"var(--accent)" },
 count: { label:"Students", color:"var(--primary)" },
 percentage: { label:"Placement %", color:"var(--primary)" },
 avgPackage: { label:"Avg Package (LPA)", color:"var(--accent)" },
}

export default function AnalyticsPage() {
 const [data, setData] = useState<AnalyticsDetailed | null>(null)
 const [loading, setLoading] = useState(true)
 const [selectedYear, setSelectedYear] = useState<string>("2026")
 const { toast } = useToast()

 useEffect(() => {
 fetchAnalytics()
 }, [selectedYear])

 const fetchAnalytics = async () => {
 try {
 setLoading(true)
 const result = await api.get(`/analytics/detailed?year=${selectedYear}`)
 setData(result)
 } catch (error) {
 console.error("Failed to fetch analytics:", error)
 toast({
 title:"Error",
 description:"Failed to load analytics data.",
 variant:"destructive"
 })
 } finally {
 setLoading(false)
 }
 }

 if (loading) {
    return (
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title="Analytics & Reports"
          description="Data-driven insights into placement performance and student progress."
        />
        <AnalyticsSkeleton />
      </div>
    );
  }

 if (!data) {
   return (
     <div className="space-y-6">
       <PageHeader
         title="Analytics & Reports"
         description="Data-driven insights into placement performance and student progress."
       />
       <Card className="p-6 text-center">
         <p className="text-sm text-muted-foreground">No analytics data available right now.</p>
         <Button variant="outline" size="sm" className="mt-4" onClick={fetchAnalytics}>
           Retry
         </Button>
       </Card>
     </div>
   )
 }

 return (
 <div className="space-y-4 pb-8 min-w-0">
 <PageHeader
   title="Analytics"
   className="mb-4"
   action={
     <div className="flex items-center gap-2">
       <Select value={selectedYear} onValueChange={setSelectedYear}>
         <SelectTrigger className="h-8 w-[165px] text-xs bg-card border-border/80">
           <SelectValue placeholder="Select Year" />
         </SelectTrigger>
         <SelectContent>
           <SelectItem value="2026" className="text-xs">AY 2025-26</SelectItem>
           <SelectItem value="2025" className="text-xs">AY 2024-25</SelectItem>
           <SelectItem value="2024" className="text-xs">AY 2023-24</SelectItem>
         </SelectContent>
       </Select>
       <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs font-medium bg-card border-border/80 cursor-pointer">
         <Download className="h-3.5 w-3.5 text-muted-foreground" /> Export
       </Button>
     </div>
   }
 />

 {/* Compact 4-Card KPI Strip */}
 <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Placed</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats?.totalPlaced || 0}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
       <Users className="h-4 w-4" />
     </div>
   </div>
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Placement Rate</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats?.placementRate || "0%"}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-success/10 text-success">
       <Award className="h-4 w-4" />
     </div>
   </div>
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Avg Package</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats?.avgPackage || "0 LPA"}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400">
       <TrendingUp className="h-4 w-4" />
     </div>
   </div>
   <div className="flex items-center justify-between rounded-md border border-border/60 bg-card px-4 py-3 shadow-xs">
     <div>
       <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Companies</p>
       <p className="text-xl font-bold font-display tabular-nums mt-0.5">{data.stats?.companiesCount || 0}</p>
     </div>
     <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:text-amber-400">
       <Building2 className="h-4 w-4" />
     </div>
   </div>
 </div>

 <Tabs defaultValue="placements" className="w-full min-w-0 space-y-4">
   <div className="border-b border-border/60 pb-2.5">
     <TabsList className="flex h-auto min-h-0 w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden p-0.5 gap-1 sm:inline-flex sm:w-auto">
       <TabsTrigger value="placements" className="truncate px-3 text-xs font-semibold">Placement Stats</TabsTrigger>
       <TabsTrigger value="departments" className="truncate px-3 text-xs font-semibold">Departments</TabsTrigger>
       <TabsTrigger value="skills" className="truncate px-3 text-xs font-semibold">Skill Analysis</TabsTrigger>
     </TabsList>
   </div>

 <TabsContent value="placements" className="space-y-6">
 <div className="grid gap-6 md:grid-cols-2">
 <Card className="min-w-0 overflow-hidden">
 <CardHeader>
 <CardTitle>Year Evaluation</CardTitle>
 <CardDescription>Placement Percentage vs Average Package Trend</CardDescription>
 </CardHeader>
 <CardContent className="min-w-0 px-3 sm:px-6">
 <ChartContainer config={chartConfig} className="h-[240px] w-full sm:h-[300px]">
 <LineChart data={data.yearlyTrend} margin={{ top: 10, right: 4, left: -4, bottom: 0 }}>
 <CartesianGrid strokeDasharray="3 3" vertical={false} />
 <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={10} />
 <YAxis yAxisId="left" tickLine={false} axisLine={false} width={34} />
 <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} width={34} />
 <ChartTooltip content={<ChartTooltipContent />} />
 <Legend />
 <Line yAxisId="left" type="monotone" dataKey="percentage" stroke="var(--primary)" strokeWidth={2} name="Placement %" />
 <Line yAxisId="right" type="monotone" dataKey="avgPackage" stroke="var(--accent)" strokeWidth={2} name="Avg Package" />
 </LineChart>
 </ChartContainer>
 </CardContent>
 </Card>

 <Card className="min-w-0 overflow-hidden">
 <CardHeader>
 <CardTitle>Salary Distribution</CardTitle>
 <CardDescription>Number of students by package range</CardDescription>
 </CardHeader>
 <CardContent className="min-w-0 px-3 sm:px-6">
 <ChartContainer config={chartConfig} className="h-[240px] w-full sm:h-[300px]">
 <BarChart data={data.salaryData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
 <CartesianGrid strokeDasharray="3 3" vertical={false} />
 <XAxis dataKey="range" tickLine={false} axisLine={false} tickMargin={10} />
 <YAxis tickLine={false} axisLine={false} width={36} />
 <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
 <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
 </BarChart>
 </ChartContainer>
 </CardContent>
 </Card>
 </div>
 </TabsContent>

 <TabsContent value="departments" className="space-y-6">
 <Card className="min-w-0 overflow-hidden">
 <CardHeader>
 <CardTitle>Department-wise Breakdown</CardTitle>
 <CardDescription>Total eligible students vs Placed students</CardDescription>
 </CardHeader>
 <CardContent className="min-w-0 px-3 sm:px-6">
 <ChartContainer config={chartConfig} className="h-[280px] w-full sm:h-[400px]">
 <BarChart data={data.placementData} margin={{ top: 12, right: 8, left: -16, bottom: 5 }}>
 <CartesianGrid strokeDasharray="3 3" vertical={false} />
 <XAxis dataKey="dept" tickLine={false} axisLine={false} tickMargin={10} />
 <YAxis tickLine={false} axisLine={false} width={36} />
 <ChartTooltip content={<ChartTooltipContent />} />
 <Legend />
 <Bar dataKey="placed" fill="var(--primary)" name="Placed" radius={[4, 4, 0, 0]} />
 <Bar dataKey="total" fill="var(--accent)" name="Total Students" radius={[4, 4, 0, 0]} />
 </BarChart>
 </ChartContainer>
 </CardContent>
 </Card>
 </TabsContent>

 <TabsContent value="skills" className="space-y-6">
 <Card className="min-w-0 overflow-hidden">
 <CardHeader>
 <CardTitle>Top Skills</CardTitle>
 <CardDescription>Number of students certified/proficient in top skills</CardDescription>
 </CardHeader>
 <CardContent className="min-w-0 px-3 sm:px-6">
 <ChartContainer config={chartConfig} className="h-[300px] w-full sm:h-[400px]">
 <BarChart data={data.skillsData} layout="vertical" margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
 <CartesianGrid strokeDasharray="3 3" horizontal={false} />
 <XAxis type="number" hide />
 <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={90} />
 <ChartTooltip content={<ChartTooltipContent />} />
 <Bar dataKey="students" fill="var(--primary)" radius={[0, 4, 4, 0]} barSize={32} />
 </BarChart>
 </ChartContainer>
 </CardContent>
 </Card>
 </TabsContent>
 </Tabs>

 <StatutoryReportsPanel />
 </div>
 )
}
