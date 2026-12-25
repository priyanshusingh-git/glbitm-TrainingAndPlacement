"use client"

import { useEffect, useState } from"react"
import { useNotifications } from"@/contexts/notification-context"
import { formatDistanceToNow } from 'date-fns'
import { CheckCheck, MessageSquare, Info, AlertTriangle, CheckCircle, Mail, Megaphone, Loader2 } from"lucide-react"
import { Button } from"@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from"@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from"@/components/ui/tabs"
import { Badge } from"@/components/ui/badge"
import { PageHeader } from "@/components/layout/page-header"
import { api } from "@/lib/api"
import { BroadcastComposerDialog } from "@/modules/analytics/components/broadcast-composer-dialog"

interface BroadcastHistoryItem {
  id: string
  createdAt: string
  sender: string
  title: string
  audienceLabel: string
  priority: string
  sendEmail: boolean
  notifiedCount: number
  emailsSent: number
}

 export default function AdminUpdatesPage() {
 const { notifications, markAsRead, isLoading } = useNotifications()
 const [activeTab, setActiveTab] = useState("all")
 const [broadcastHistory, setBroadcastHistory] = useState<BroadcastHistoryItem[]>([])
 const [loadingBroadcasts, setLoadingBroadcasts] = useState(false)

 const fetchBroadcastHistory = async () => {
   setLoadingBroadcasts(true)
   try {
     const res = await api.get("/messages/broadcast")
     setBroadcastHistory(res.history || [])
   } catch {
     // Non-blocking
   } finally {
     setLoadingBroadcasts(false)
   }
 }

 useEffect(() => {
   if (activeTab === "broadcasts") {
     fetchBroadcastHistory()
   }
 }, [activeTab])

 const unreadNotifications = notifications.filter(n => !n.isRead)
 const readNotifications = notifications.filter(n => n.isRead)

 const getIcon = (type: string) => {
 switch (type) {
 case"WARNING": return <AlertTriangle className="h-5 w-5 text-warning" />
 case"SUCCESS": return <CheckCircle className="h-5 w-5 text-success" />
 default: return <Info className="h-5 w-5 text-brown-600" />
 }
 }

 const filteredNotifications = activeTab ==="unread"
 ? unreadNotifications
 : activeTab ==="read"
 ? readNotifications
 : notifications

 return (
 <div className="space-y-4 pb-8">
 <PageHeader
   title="Updates & Messaging"
   className="mb-4"
   action={<BroadcastComposerDialog onSent={fetchBroadcastHistory} />}
 />

 <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
 <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-2.5">
 <TabsList className="w-full sm:w-auto">
 <TabsTrigger value="all">
 <span>All</span>
 <span className="text-[10px] font-mono opacity-75">({notifications.length})</span>
 </TabsTrigger>
 <TabsTrigger value="unread">
 <span>Unread</span>
 {unreadNotifications.length > 0 && (
 <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-400">({unreadNotifications.length})</span>
 )}
 </TabsTrigger>
 <TabsTrigger value="read">Read</TabsTrigger>
 <TabsTrigger value="broadcasts">
   <Megaphone /> Sent
 </TabsTrigger>
 </TabsList>

 {unreadNotifications.length > 0 && (
 <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs font-medium cursor-pointer" onClick={() => unreadNotifications.forEach(n => markAsRead(n.id))}>
 <CheckCheck className="h-3.5 w-3.5" />
 Mark all read
 </Button>
 )}
 </div>

 <TabsContent value={activeTab === "broadcasts" ? "none" : activeTab} className="mt-0">
 <Card>
 <CardHeader>
 <CardTitle>
 {activeTab === 'all' ? 'All Updates' : activeTab === 'unread' ? 'Unread Updates' : 'Read History'}
 </CardTitle>
 <CardDescription>
 {activeTab === 'unread' && unreadNotifications.length === 0
 ?"You're all caught up!"
 : `You have ${filteredNotifications.length} updates in this list.`}
 </CardDescription>
 </CardHeader>
 <CardContent>
 {isLoading ? (
 <div className="flex justify-center py-8">
 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-800"></div>
 </div>
 ) : filteredNotifications.length === 0 ? (
 <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
 <MessageSquare className="h-12 w-12 mb-4 opacity-20" />
 <p>No updates found</p>
 </div>
 ) : (
 <div className="space-y-4">
 {filteredNotifications.map((notification) => (
 <div
 key={notification.id}
 className={`flex items-start gap-4 rounded-md border p-4 transition-colors ${!notification.isRead ? 'bg-accent/10 border-accent/20' : 'bg-card'
 }`}
 >
 <div className="mt-1 shrink-0">
 {getIcon(notification.type)}
 </div>
 <div className="flex-1 space-y-1">
 <div className="flex items-center justify-between">
 <p className={`font-medium ${!notification.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
 {notification.title}
 </p>
 <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
 {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
 </span>
 </div>
 <p className="text-sm text-muted-foreground">
 {notification.message}
 </p>
 {!notification.isRead && (
 <div className="pt-2">
 <Button
 variant="ghost"
 size="sm"
 className="h-auto p-0 text-brown-800 text-xs hover:bg-transparent hover:text-brown-800/80"
 onClick={() => markAsRead(notification.id)}
 >
 Mark as read
 </Button>
 </div>
 )}
 </div>
 </div>
 ))}
 </div>
 )}
 </CardContent>
 </Card>
 </TabsContent>

 <TabsContent value="broadcasts" className="mt-0">
   <Card className="border-border/80">
     <CardHeader>
       <CardTitle>Sent Broadcasts</CardTitle>
       <CardDescription>
         History of announcements dispatched across in-app notifications and email.
       </CardDescription>
     </CardHeader>
     <CardContent>
       {loadingBroadcasts ? (
         <div className="flex items-center justify-center py-10 text-xs text-muted-foreground gap-2">
           <Loader2 className="h-4 w-4 animate-spin" /> Loading sent broadcasts...
         </div>
       ) : broadcastHistory.length === 0 ? (
         <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
           <Megaphone className="h-10 w-10 mb-3 opacity-20" />
           <p className="text-sm font-medium">No broadcasts sent yet</p>
           <p className="text-xs mt-1">Click &ldquo;Send Message&rdquo; above to notify students or cohorts.</p>
         </div>
       ) : (
         <div className="space-y-3">
           {broadcastHistory.map((item) => (
             <div
               key={item.id}
               className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-sm border border-border/70 bg-card p-3.5"
             >
               <div className="space-y-1 min-w-0">
                 <div className="flex items-center gap-2 flex-wrap">
                   <span className="font-semibold text-sm text-foreground">{item.title}</span>
                   <Badge variant="secondary" className="text-[10px]">
                     {item.audienceLabel}
                   </Badge>
                   {item.sendEmail && (
                     <Badge className="bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 text-[10px]">
                       <Mail className="mr-1 h-3 w-3" /> Email ({item.emailsSent})
                     </Badge>
                   )}
                 </div>
                 <p className="text-xs text-muted-foreground">
                   Sent to <span className="font-mono font-semibold text-foreground">{item.notifiedCount}</span> student(s) by {item.sender} ·{" "}
                   {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                 </p>
               </div>
               <Badge variant="outline" className="text-[10px] font-mono shrink-0 self-start sm:self-center">
                 {item.priority}
               </Badge>
             </div>
           ))}
         </div>
       )}
     </CardContent>
   </Card>
 </TabsContent>
 </Tabs>
 </div>
 )
}
