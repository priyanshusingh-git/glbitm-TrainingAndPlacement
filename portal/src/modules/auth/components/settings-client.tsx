"use client"

import { useState, useEffect } from"react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from"@/components/ui/card"
import { Button } from"@/components/ui/button"
import { Input } from"@/components/ui/input"
import { Label } from"@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from"@/components/ui/tabs"
import { Switch } from"@/components/ui/switch"
import { Separator } from"@/components/ui/separator"
import { Bell, Shield, User, Globe, Mail, Save, Server, MessageSquare, Loader2, Database, Download, Upload } from"lucide-react"
import { useSidebar } from"@/components/layout/dashboard/dashboard-layout"
import { api } from"@/lib/api"
import { useToast } from "@/components/ui/use-toast"
import { PageHeader } from "@/components/layout/page-header"
import { LoadingGrid } from "@/components/ui/loading-states"

export default function SettingsPage() {
 const { expandOnHover, setExpandOnHover } = useSidebar()
 const { toast } = useToast()
 const [loading, setLoading] = useState(true)
 const [saving, setSaving] = useState(false)
 const [exporting, setExporting] = useState(false)
 const [settings, setSettings] = useState<any[]>([])

 const handleExportBackup = async () => {
  try {
   setExporting(true)
   const [students, companies, drives, groups] = await Promise.all([
    api.get("/students", { fresh: true }).catch(() => []),
    api.get("/companies", { fresh: true }).catch(() => []),
    api.get("/placements", { fresh: true }).catch(() => []),
    api.get("/training/groups", { fresh: true }).catch(() => []),
   ])
   const payload = {
    exportedAt: new Date().toISOString(),
    studentsCount: Array.isArray(students) ? students.length : 0,
    companiesCount: Array.isArray(companies) ? companies.length : 0,
    drivesCount: Array.isArray(drives) ? drives.length : 0,
    groupsCount: Array.isArray(groups) ? groups.length : 0,
    data: { students, companies, drives, groups },
   }
   const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
   const url = URL.createObjectURL(blob)
   const a = document.createElement("a")
   a.href = url
   a.download = `tnp-erp-backup-${new Date().toISOString().slice(0, 10)}.json`
   a.click()
   URL.revokeObjectURL(url)
   toast({ title: "Backup Exported", description: "Platform JSON snapshot downloaded." })
  } catch (error: any) {
   toast({ title: "Export Failed", description: error?.message || "Could not export backup.", variant: "destructive" })
  } finally {
   setExporting(false)
  }
 }

 // Group settings by category for easy access
 const getSettingValue = (key: string, defaultValue ="") => {
 return settings.find(s => s.key === key)?.value || defaultValue
 }

 const updateSettingLocal = (key: string, value: string, category: string) => {
 setSettings(prev => {
 const index = prev.findIndex(s => s.key === key)
 if (index > -1) {
 const updated = [...prev]
 updated[index] = { ...updated[index], value }
 return updated
 }
 return [...prev, { key, value, category }]
 })
 }

 useEffect(() => {
 fetchSettings()
 }, [])

 const fetchSettings = async () => {
 try {
 setLoading(true)
 const data = await api.get("/admin/settings")
 setSettings(data)
 } catch (error) {
 console.error(error)
 toast({ variant:"destructive", title:"Error", description:"Failed to load settings" })
 } finally {
 setLoading(false)
 }
 }

 const handleSave = async (category: string) => {
 try {
 setSaving(true)
 const toSave = settings.filter(s => s.category === category)
 await api.patch("/admin/settings", { settings: toSave })
 toast({ title:"Success", description: `${category} settings updated successfully` })
 } catch (error) {
 console.error(error)
 toast({ variant:"destructive", title:"Error", description:"Failed to save settings" })
 } finally {
 setSaving(false)
 }
 }

 if (loading) {
    return (
      <div className="space-y-6 animate-fade-up">
        <PageHeader
          title="Account Settings"
          description="Manage your profile, security options, notifications, and portal preferences."
        />
        <LoadingGrid items={4} />
      </div>
    )
  }

 return (
 <div className="space-y-4 pb-8">
 <PageHeader
   title="Settings"
   className="mb-4"
 />

 <Tabs defaultValue="general" className="w-full space-y-4">
   <div className="w-full overflow-x-auto border-b border-border/60 pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
     <TabsList className="w-max h-auto min-h-0 p-0.5 gap-1 md:w-auto">
       <TabsTrigger value="general" className="px-3 text-xs font-semibold">General</TabsTrigger>
       <TabsTrigger value="communications" className="px-3 text-xs font-semibold">Communications</TabsTrigger>
       <TabsTrigger value="academic" className="px-3 text-xs font-semibold">Academic Batch</TabsTrigger>
       <TabsTrigger value="data" className="px-3 text-xs font-semibold">Backup &amp; Restore</TabsTrigger>
       <TabsTrigger value="security" className="px-3 text-xs font-semibold">Security</TabsTrigger>
     </TabsList>
   </div>

   <TabsContent value="general" className="space-y-4 mt-0">
 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <Globe className="h-5 w-5" /> Platform Information
 </CardTitle>
        <CardDescription>
          General details about the Training & Placement portal instance.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2">
          <Label htmlFor="inst-name">Institution Name</Label>
          <Input
            id="inst-name"
            value={getSettingValue("inst_name", "GL Bajaj Institute of Technology & Management")}
            onChange={(e) => updateSettingLocal("inst_name", e.target.value, "General")}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="portal-email">Support Email</Label>
          <Input
            id="portal-email"
            value={getSettingValue("support_email", "placement@glbitm.org")}
            onChange={(e) => updateSettingLocal("support_email", e.target.value, "General")}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="website">Website URL</Label>
          <Input
            id="website"
            value={getSettingValue("site_url", "https://www.glbitm.org/placements")}
            onChange={(e) => updateSettingLocal("site_url", e.target.value, "General")}
          />
        </div>
 </CardContent>
 <CardFooter className="border-t p-4 flex justify-end">
 <Button onClick={() => handleSave("General")} disabled={saving}>
 {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
 Save Changes
 </Button>
 </CardFooter>
 </Card>

 <Card>
 <CardHeader>
 <CardTitle>Interface Settings</CardTitle>
 <CardDescription>
 Customize your dashboard experience.
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 <div className="flex items-center justify-between">
 <div className="space-y-0.5">
 <Label>Expand Sidebar on Hover</Label>
 <p className="text-sm text-muted-foreground">
 Automatically expand the sidebar when you hover over it.
 </p>
 </div>
 <Switch
 checked={expandOnHover}
 onCheckedChange={setExpandOnHover}
 />
 </div>
 </CardContent>
 </Card>
 </TabsContent>

 <TabsContent value="communications" className="space-y-4 mt-0">
 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <Server className="h-5 w-5" /> SMTP Configuration
 </CardTitle>
 <CardDescription>
 Configure the outgoing email server for system notifications.
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="grid gap-2">
 <Label>SMTP Host</Label>
 <Input
 placeholder="e.g. smtp.gmail.com"
 value={getSettingValue("smtp_host")}
 onChange={(e) => updateSettingLocal("smtp_host", e.target.value,"Communications")}
 />
 </div>
 <div className="grid gap-2">
 <Label>SMTP Port</Label>
 <Input
 type="number"
 placeholder="e.g. 587 or 465"
 value={getSettingValue("smtp_port")}
 onChange={(e) => updateSettingLocal("smtp_port", e.target.value,"Communications")}
 />
 </div>
 <div className="grid gap-2">
 <Label>SMTP User (Email)</Label>
 <Input
 placeholder="noreply@college.edu"
 value={getSettingValue("smtp_user")}
 onChange={(e) => updateSettingLocal("smtp_user", e.target.value,"Communications")}
 />
 </div>
 <div className="grid gap-2">
 <Label>SMTP Password / App Key</Label>
 <Input
 type="password"
 placeholder="••••••••••••"
 value={getSettingValue("smtp_pass")}
 onChange={(e) => updateSettingLocal("smtp_pass", e.target.value,"Communications")}
 />
 </div>
 <div className="grid gap-2">
 <Label>Sender Name</Label>
 <Input
 placeholder="Training & Placement Portal"
 value={getSettingValue("smtp_from_name")}
 onChange={(e) => updateSettingLocal("smtp_from_name", e.target.value,"Communications")}
 />
 </div>
 </div>
 </CardContent>
 <CardFooter className="border-t p-4 flex justify-end">
 <Button onClick={() => handleSave("Communications")} disabled={saving}>
 {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
 Save SMTP Config
 </Button>
 </CardFooter>
 </Card>

 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <MessageSquare className="h-5 w-5" /> SMS Provider (Beta)
 </CardTitle>
 <CardDescription>
 Configure Twilio or other SMS gateways for critical alerts.
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-4 opacity-50 pointer-events-none">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="grid gap-2">
 <Label>Provider</Label>
 <Input placeholder="Twilio / Fast2SMS" disabled />
 </div>
 <div className="grid gap-2">
 <Label>API Key / Account SID</Label>
 <Input type="password" placeholder="••••••••" disabled />
 </div>
 </div>
 <p className="text-xs text-muted-foreground italic">SMS integration is currently in development.</p>
 </CardContent>
 </Card>
 </TabsContent>

 <TabsContent value="academic" className="space-y-4 mt-0">
 <Card>
 <CardHeader>
 <CardTitle>Academic Cycle</CardTitle>
 <CardDescription>
 Configure current academic years and semesters.
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="grid gap-2">
 <Label>Current Academic Year</Label>
 <Input
 value={getSettingValue("academic_year","2025-2026")}
 onChange={(e) => updateSettingLocal("academic_year", e.target.value,"Academic")}
 />
 </div>
 <div className="grid gap-2">
 <Label>Current Semester</Label>
 <Input
 value={getSettingValue("current_semester","Spring 2026")}
 onChange={(e) => updateSettingLocal("current_semester", e.target.value,"Academic")}
 />
 </div>
 </div>
 </CardContent>
 <CardFooter className="border-t p-4 flex justify-end">
 <Button onClick={() => handleSave("Academic")} disabled={saving}>
 {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
 Update Academic Info
 </Button>
 </CardFooter>
 </Card>
 </TabsContent>

 <TabsContent value="data" className="space-y-4 mt-0">
 <Card>
 <CardHeader>
 <CardTitle className="flex items-center gap-2">
 <Database className="h-5 w-5" /> Backup & Restore
 </CardTitle>
 <CardDescription>
 Export platform data as JSON or restore from a previous backup.
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-6">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border rounded-md bg-muted/30">
 <div className="space-y-1">
 <p className="font-medium">Export System Data</p>
 <p className="text-sm text-muted-foreground text-pretty">Download a full backup of students, companies, and training data.</p>
 </div>
 <Button variant="outline" onClick={handleExportBackup} disabled={exporting} className="cursor-pointer">
 {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
 {exporting ? "Exporting..." : "Export JSON Backup"}
 </Button>
 </div>

 <Separator />

 <div className="space-y-4">
 <p className="font-medium">Restore from Backup</p>
 <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
 <Input type="file" className="w-full sm:max-w-xs" accept=".json" />
 <Button variant="secondary" disabled>
 <Upload className="mr-2 h-4 w-4" /> Upload & Restore
 </Button>
 </div>
 <p className="text-[10px] text-destructive font-medium uppercase tracking-widest leading-relaxed mt-2">
 ⚠️ Caution: Restoration will overwrite existing data. Proceed with extreme care.
 </p>
 </div>
 </CardContent>
 </Card>
 </TabsContent>

 <TabsContent value="security" className="space-y-4 mt-0">
 <Card>
 <CardHeader>
 <CardTitle>Access Control</CardTitle>
 <CardDescription>
 Manage security settings and user access policies.
 </CardDescription>
 </CardHeader>
 <CardContent className="space-y-4">
 <div className="flex items-center justify-between rounded-md border p-4">
 <div className="space-y-0.5">
 <Label className="text-base">Student Registration</Label>
 <p className="text-sm text-muted-foreground">
 Allow new student accounts to register automatically.
 </p>
 </div>
 <Switch />
 </div>
 <div className="space-y-2">
 <Label>Admin Access - Whitelisted Domains</Label>
 <Input defaultValue="college.edu" />
 <p className="text-[0.8rem] text-muted-foreground">
 Comma separated list of email domains allowed for admin access.
 </p>
 </div>
 </CardContent>
 <CardFooter className="border-t p-4 flex justify-end">
 <Button variant="destructive">
 Update Security Policy
 </Button>
 </CardFooter>
 </Card>
 </TabsContent>
 </Tabs>
 </div>
 )
}

