"use client"

import { useEffect, useState } from"react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from"@/components/ui/card"
import { Badge } from"@/components/ui/badge"
import { Button } from"@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Activity,
  User as UserIcon,
  Search,
  Filter,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  UserCircle,
  Info,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert
} from "lucide-react"
import { LoadingTable } from"@/components/ui/loading-states"
import { EnhancedEmpty } from"@/components/ui/enhanced-empty"
import { api } from"@/lib/api"
import { format } from"date-fns"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/components/layout/page-header"
import { DataTableToolbar } from "@/components/layout/dashboard/data-table-toolbar"

interface AuditLog {
 id: string
 action: string
 entityType: string
 entityId: string | null
 performedById: string
 createdAt: string
 details: any
 performedBy: {
 name: string | null
 email: string
 role: string
 }
}

export default function ActivityClient() {
 const [logs, setLogs] = useState<AuditLog[]>([])
 const [loading, setLoading] = useState(true)
 const [total, setTotal] = useState(0)
 const [page, setPage] = useState(0)
 const [searchQuery, setSearchQuery] = useState("")
 const [actionFilter, setActionFilter] = useState("all")
 const limit = 20

 useEffect(() => {
 fetchLogs()
 }, [page])

 const fetchLogs = async () => {
 try {
 setLoading(true)
 const data = await api.get(`/admin/activity?limit=${limit}&offset=${page * limit}`)
 setLogs(data.logs)
 setTotal(data.total)
 } catch (error) {
 console.error("Failed to fetch logs:", error)
 } finally {
 setLoading(false)
 }
 }

 const getActionIcon = (action: string) => {
 switch (action) {
 case 'CREATE': return <CheckCircle2 className="h-4 w-4 text-success" />
 case 'UPDATE': return <Info className="h-4 w-4 text-brown-600" />
 case 'DELETE': return <XCircle className="h-4 w-4 text-red-500" />
 case 'LOCK': return <ShieldAlert className="h-4 w-4 text-warning" />
 case 'UNLOCK': return <ShieldAlert className="h-4 w-4 text-success" />
 default: return <Activity className="h-4 w-4 text-muted-foreground" />
 }
 }

 const getEntityColor = (type: string) => {
 switch (type) {
 case 'STUDENT': return 'bg-brown-800/10 text-brown-800 border-brown-800/20'
 case 'COMPANY': return 'bg-accent/10 text-accent border-accent/20'
 case 'TRAINER': return 'bg-warning/10 text-warning border-warning/20'
 case 'USER': return 'bg-muted/15 text-muted-foreground border-border/60'
 default: return 'bg-muted/15 text-muted-foreground border-border/60'
 }
 }

 const filteredLogs = logs.filter((log) => {
   const matchesAction = actionFilter === "all" || log.action === actionFilter
   const q = searchQuery.trim().toLowerCase()
   if (!q) return matchesAction
   return (
     matchesAction &&
     (log.action?.toLowerCase().includes(q) ||
       log.entityType?.toLowerCase().includes(q) ||
       log.performedBy?.name?.toLowerCase().includes(q) ||
       log.performedBy?.email?.toLowerCase().includes(q) ||
       JSON.stringify(log.details || {}).toLowerCase().includes(q))
   )
 })

 return (
 <div className="space-y-4 pb-8">
 <PageHeader title="Activity Log" className="mb-4" />

 <DataTableToolbar
   searchQuery={searchQuery}
   onSearchChange={setSearchQuery}
   searchPlaceholder="Search action, user, entity..."
   inlineFacets={[
     {
       id: "action",
       title: "Action",
       options: [
         { label: "All Actions", value: "all" },
         { label: "Create", value: "CREATE" },
         { label: "Update", value: "UPDATE" },
         { label: "Delete", value: "DELETE" },
         { label: "Lock", value: "LOCK" },
         { label: "Unlock", value: "UNLOCK" },
       ],
       value: actionFilter,
       onChange: setActionFilter,
     },
   ]}
   onClear={() => {
     setSearchQuery("")
     setActionFilter("all")
   }}
 />

 <Card className="overflow-hidden py-0 gap-0">
 <CardContent className="p-0 overflow-x-auto">
 <Table className="border-0 shadow-none rounded-none">
 <TableHeader className="bg-muted/30">
 <TableRow className="hover:bg-transparent">
 <TableHead>Action</TableHead>
 <TableHead>Performed By</TableHead>
 <TableHead>Entity</TableHead>
 <TableHead>Details</TableHead>
 <TableHead>Date &amp; Time</TableHead>
 </TableRow>
 </TableHeader>
 <TableBody>
 {loading ? (
 <TableRow>
 <TableCell colSpan={5} className="p-0">
 <LoadingTable rows={10} cols={5} />
 </TableCell>
 </TableRow>
 ) : filteredLogs.length === 0 ? (
 <TableRow>
 <TableCell colSpan={5} className="h-24 text-center">
 <EnhancedEmpty
 icon={Search}
 title="No activity found"
 description={searchQuery || actionFilter !== "all" ? "No log entries match your current filter." : "No administrative actions have been logged yet."}
 variant="minimal"
 />
 </TableCell>
 </TableRow>
 ) : (
 filteredLogs.map((log) => (
 <TableRow key={log.id}>
 <TableCell>
 <div className="flex items-center gap-2">
 {getActionIcon(log.action)}
 <span className="font-medium">{log.action}</span>
 </div>
 </TableCell>
 <TableCell>
 <div className="flex flex-col">
 <span className="font-medium text-foreground">{log.performedBy?.name ||"System"}</span>
 <span className="text-xs text-muted-foreground">{log.performedBy?.email}</span>
 </div>
 </TableCell>
 <TableCell>
 <Badge variant="outline" className={cn("font-medium", getEntityColor(log.entityType))}>
 {log.entityType}
 </Badge>
 </TableCell>
 <TableCell>
 <span className="text-muted-foreground text-xs font-mono truncate max-w-[200px] block">
 {JSON.stringify(log.details)}
 </span>
 </TableCell>
 <TableCell className="whitespace-nowrap">
 <div className="flex flex-col">
 <span className="font-medium text-foreground">{format(new Date(log.createdAt),"MMM d, yyyy")}</span>
 <span className="text-xs text-muted-foreground font-mono">{format(new Date(log.createdAt),"HH:mm:ss")}</span>
 </div>
 </TableCell>
 </TableRow>
 ))
 )}
 </TableBody>
 </Table>

 {/* Pagination */}
 <div className="flex items-center justify-between px-4 py-4 border-t border-border/50">
 <div className="text-sm text-muted-foreground">
 Showing {page * limit + 1} to {Math.min((page + 1) * limit, total)} of {total} events
 </div>
 <div className="flex items-center space-x-2">
 <Button
 variant="outline"
 size="sm"
 onClick={() => setPage(p => Math.max(0, p - 1))}
 disabled={page === 0 || loading}
 className="h-8 w-8 p-0"
 >
 <ChevronLeft className="h-4 w-4" />
 </Button>
 <span className="text-sm font-medium">Page {page + 1}</span>
 <Button
 variant="outline"
 size="sm"
 onClick={() => setPage(p => p + 1)}
 disabled={(page + 1) * limit >= total || loading}
 className="h-8 w-8 p-0"
 >
 <ChevronRight className="h-4 w-4" />
 </Button>
 </div>
 </div>
 </CardContent>
 </Card>
 </div>
 )
}
