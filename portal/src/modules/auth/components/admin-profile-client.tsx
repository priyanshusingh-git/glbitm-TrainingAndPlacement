"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Activity,
  Calendar,
  Loader2,
  Mail,
  Save,
  Settings,
  ShieldCheck,
  UserCheck,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"
import { useToast } from "@/hooks/use-toast"

interface AdminProfileData {
  id: string
  name: string | null
  email: string
  role: string
  createdAt: string
  updatedAt: string
}

interface RecentActivityItem {
  id: string
  action: string
  entityType: string
  createdAt: string
}

export default function AdminProfileClient() {
  const { updateUser } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<AdminProfileData | null>(null)
  const [name, setName] = useState("")
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>([])
  const [totalActions, setTotalActions] = useState(0)

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get("/admin/profile")
        setProfile(res.profile)
        setName(res.profile?.name || "")
        setRecentActivity(res.recentActivity || [])
        setTotalActions(res.totalActions ?? 0)
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Failed to load profile",
          description: error?.message || "Could not fetch admin profile.",
        })
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [toast])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      toast({
        variant: "destructive",
        title: "Invalid name",
        description: "Display name must be at least 2 characters.",
      })
      return
    }

    setSaving(true)
    try {
      const res = await api.put("/admin/profile", { name: trimmed })
      setProfile(res.profile)
      updateUser({ name: res.profile.name })
      toast({
        title: "Profile Updated",
        description: "Your admin profile details have been saved.",
      })
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error?.message || "Could not save profile changes.",
      })
    } finally {
      setSaving(false)
    }
  }

  const initials = (profile?.name || "Admin")
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Admin Profile"
        description="Manage your institutional administrator identity and review recent activity."
        action={
          <Button variant="outline" size="sm" asChild className="h-9 cursor-pointer">
            <Link href="/admin/settings">
              <Settings className="mr-1.5 h-3.5 w-3.5" /> Portal Settings
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-16 text-xs text-muted-foreground gap-2">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading admin profile...
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Left Column: Identity Card & Form */}
          <Card className="lg:col-span-2 overflow-hidden border-border/80 py-0 gap-0">
            <CardHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
              <div className="flex items-center gap-3.5">
                <Avatar className="h-12 w-12 border border-brown-800/20 dark:border-amber-400/20">
                  <AvatarFallback className="bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 font-display font-bold text-base">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-xl font-bold font-display text-foreground">
                      {profile?.name || "T&P Administrator"}
                    </CardTitle>
                    <Badge className="bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 text-[10px] font-bold uppercase tracking-wider">
                      <ShieldCheck className="mr-1 h-3 w-3" /> Main Admin
                    </Badge>
                  </div>
                  <CardDescription className="text-xs font-mono mt-0.5 truncate">
                    {profile?.email}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label
                      htmlFor="admin-name"
                      className="text-xs font-bold uppercase tracking-wider text-foreground"
                    >
                      Display Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="admin-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Dr. Rajesh Sharma"
                      className="h-10 rounded-sm bg-card border-border/80 text-sm"
                      required
                      minLength={2}
                      maxLength={80}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="admin-email"
                      className="text-xs font-bold uppercase tracking-wider text-foreground"
                    >
                      Official Email
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="admin-email"
                        value={profile?.email || ""}
                        disabled
                        className="h-10 pl-9 rounded-sm bg-muted/40 border-border/80 font-mono text-xs text-muted-foreground"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-sm border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <UserCheck className="h-3.5 w-3.5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Role</span>
                    </div>
                    <p className="text-sm font-bold text-foreground mt-1">T&amp;P Cell Admin</p>
                  </div>

                  <div className="rounded-sm border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Member Since</span>
                    </div>
                    <p className="text-sm font-bold font-mono text-foreground mt-1">
                      {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "—"}
                    </p>
                  </div>

                  <div className="rounded-sm border border-border/70 bg-muted/20 p-3.5">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Activity className="h-3.5 w-3.5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Audit Actions</span>
                    </div>
                    <p className="text-sm font-bold font-mono text-brown-800 dark:text-amber-400 mt-1">
                      {totalActions}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-border/50 flex items-center justify-end">
                  <Button
                    type="submit"
                    disabled={saving || name.trim() === (profile?.name || "")}
                    className="min-w-[150px] font-semibold cursor-pointer"
                  >
                    {saving ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Save className="h-4 w-4" /> Save Profile
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Right Column: Recent Activity */}
          <Card className="overflow-hidden border-border/80 py-0 gap-0">
            <CardHeader className="p-5 border-b border-border/50 bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold font-display">Recent Activity</CardTitle>
                  <CardDescription className="text-xs">Latest actions logged under your account.</CardDescription>
                </div>
                <Activity className="h-4 w-4 text-brown-800 dark:text-amber-400" />
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {recentActivity.length === 0 ? (
                <div className="rounded-sm border border-dashed border-border/70 bg-muted/15 p-6 text-center text-xs text-muted-foreground">
                  No recent audit actions recorded.
                </div>
              ) : (
                <div className="space-y-2">
                  {recentActivity.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-sm border border-border/60 bg-card px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="text-[10px] font-mono shrink-0">
                          {item.action}
                        </Badge>
                        <span className="truncate font-medium text-foreground">
                          {item.entityType}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
