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
 <div className="space-y-6 min-w-0">
 <PageHeader
 title="Analytics & Reports"
 description="Data-driven insights into placement performance and student progress."
 action={
 <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
 <Select value={selectedYear} onValueChange={setSelectedYear}>
 <SelectTrigger className="w-full sm:w-[180px]">
 <SelectValue placeholder="Select Year" />
 </SelectTrigger>
 <SelectContent>
 <SelectItem value="2026">Academic Year 2025-26</SelectItem>
 <SelectItem value="2025">Academic Year 2024-25</SelectItem>
 <SelectItem value="2024">Academic Year 2023-24</SelectItem>
 </SelectContent>
 </Select>
 <Button variant="outline" className="w-full sm:w-auto">
 <Download className="mr-2 h-4 w-4" /> Export Report
 </Button>
 </div>
 }
 />

 <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
 <Card>
 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
 <CardTitle className="text-sm font-medium">Total Placed</CardTitle>
 <Users className="h-4 w-4 text-muted-foreground" />
 </CardHeader>
 <CardContent>
 <div className="text-2xl font-bold">{data.stats?.totalPlaced || 0}</div>
 <p className="text-xs text-muted-foreground">
 <span className="text-success inline-flex items-center gap-1">
 <TrendingUp className="h-3 w-3" /> Live
 </span> stats
 </p>
 </CardContent>
 </Card>
 <Card>
 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
 <CardTitle className="text-sm font-medium">Placement Rate</CardTitle>
 <Award className="h-4 w-4 text-muted-foreground" />
 </CardHeader>
 <CardContent>
 <div className="text-2xl font-bold">{data.stats?.placementRate ||"0%"}</div>
 <p className="text-xs text-muted-foreground">
 Based on eligible students
 </p>
 </CardContent>
 </Card>
 <Card>
 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
 <CardTitle className="text-sm font-medium">Average Package</CardTitle>
 <Building2 className="h-4 w-4 text-muted-foreground" />
 </CardHeader>
 <CardContent>
 <div className="text-2xl font-bold">{data.stats?.avgPackage ||"0 LPA"}</div>
 <p className="text-xs text-muted-foreground">
 Across all departments
 </p>
 </CardContent>
 </Card>
 <Card>
 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
 <CardTitle className="text-sm font-medium">Companies Database</CardTitle>
 <Building2 className="h-4 w-4 text-muted-foreground" />
 </CardHeader>
 <CardContent>
 <div className="text-2xl font-bold">{data.stats?.companiesCount || 0}</div>
 <p className="text-xs text-muted-foreground">
 Registered recruiters
 </p>
 </CardContent>
 </Card>
 </div>

 <Tabs defaultValue="placements" className="w-full min-w-0">
 <TabsList className="grid h-auto w-full grid-cols-3 p-1 sm:inline-flex sm:w-auto">
 <TabsTrigger value="placements" className="truncate px-2 text-xs sm:px-3 sm:text-sm">Placement Stats</TabsTrigger>
 <TabsTrigger value="departments" className="truncate px-2 text-xs sm:px-3 sm:text-sm">Departments</TabsTrigger>
 <TabsTrigger value="skills" className="truncate px-2 text-xs sm:px-3 sm:text-sm">Skill Analysis</TabsTrigger>
 </TabsList>

 <TabsContent value="placements" className="space-y-6">
 <div className="grid gap-6 md:grid-cols-2">
 <Card className="min-w-0 overflow-hidden">
 <CardHeader>
 <CardTitle>Year Evaluation</CardTitle>
 <CardDescription>Placement Percentage vs Average Package Trend</CardDescription>
 </CardHeader>
 <CardContent className="min-w-0 px-3 sm:px-6">
 <ChartContainer config={chartConfig} className="h-[240px] w-full sm:h-[300px]">
 <LineChart data={data.yearlyTrend} margin={{ top: 10, right: 4, left: -12, bottom: 0 }}>
 <CartesianGrid strokeDasharray="3 3" vertical={false} />
 <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={10} />
 <YAxis yAxisId="left" tickLine={false} axisLine={false} width={36} />
 <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} width={36} />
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
