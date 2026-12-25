"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from"@/components/ui/card"
import { Label } from"@/components/ui/label"
import { Switch } from"@/components/ui/switch"
import { useSidebar } from "@/components/layout/dashboard/dashboard-layout"
import { PageHeader } from "@/components/layout/page-header"

export default function TrainerSettingsPage() {
 const { expandOnHover, setExpandOnHover } = useSidebar()

 return (
 <div className="space-y-4 pb-8">
 <PageHeader title="Settings" className="mb-4" />

 <div className="grid gap-4">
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
 </div>
 </div>
 )
}
