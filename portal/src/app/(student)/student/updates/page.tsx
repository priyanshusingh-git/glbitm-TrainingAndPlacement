"use client"

import { useState } from "react"
import { CheckCheck, Inbox } from "lucide-react"
import { useNotifications } from "@/contexts/notification-context"
import { NotificationContent } from "@/components/layout/dashboard/notification-content"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Heading } from "@/components/ui/heading"

export default function UpdatesPage() {
  const { notifications, markAsRead, markAllAsRead, isLoading } = useNotifications()
  const [activeTab, setActiveTab] = useState("all")

  const unreadNotifications = notifications.filter((notification) => !notification.isRead)
  const readNotifications = notifications.filter((notification) => notification.isRead)
  const filteredNotifications = activeTab === "unread"
    ? unreadNotifications
    : activeTab === "read"
      ? readNotifications
      : notifications

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Updates"
        className="mb-4"
        action={unreadNotifications.length > 0 ? (
          <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs font-medium cursor-pointer" onClick={() => void markAllAsRead()}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </Button>
        ) : undefined}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-2.5">
          <TabsList className="w-full sm:w-auto h-auto min-h-0 justify-start p-0.5 flex overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden gap-1">
            <TabsTrigger value="all" className="px-3 text-xs font-semibold flex items-center gap-1.5">
              <span>All</span>
              <span className="text-[10px] font-mono opacity-75">({notifications.length})</span>
            </TabsTrigger>
            <TabsTrigger value="unread" className="px-3 text-xs font-semibold flex items-center gap-1.5">
              <span>Unread</span>
              {unreadNotifications.length > 0 && (
                <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-400">({unreadNotifications.length})</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="read" className="px-3 text-xs font-semibold">
              <span>Read</span>
            </TabsTrigger>
          </TabsList>
          <p className="text-xs text-muted-foreground">
            {unreadNotifications.length > 0 ? `${unreadNotifications.length} unread` : "All caught up"}
          </p>
        </div>

        <TabsContent value={activeTab} className="mt-0">
          <Card className="overflow-hidden border-border/70 shadow-sm py-0 gap-0">
            <CardContent className="p-0">
              {isLoading && notifications.length === 0 ? (
                <div className="space-y-3 p-5" aria-label="Loading updates">
                  {[0, 1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-md bg-muted/70" />)}
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-16 text-center">
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-amber-500/10 text-amber-700">
                    {activeTab === "unread" ? <CheckCheck className="h-6 w-6" aria-hidden="true" /> : <Inbox className="h-6 w-6" aria-hidden="true" />}
                  </div>
                  <Heading variant="section-title" className="mt-4">{activeTab === "unread" ? "You are all caught up" : "No updates here yet"}</Heading>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                    {activeTab === "unread" ? "New updates will appear here when there is something that needs your attention." : "Placement, training, and account activity will appear here as it happens."}
                  </p>
                </div>
              ) : (
                <div role="list" className="divide-y divide-border/70">
                  {filteredNotifications.map((notification) => (
                    <article
                      key={notification.id}
                      role="listitem"
                      className={cn("group relative transition-colors hover:bg-brown-800/[0.025]", !notification.isRead && "bg-amber-500/[0.06]")}
                    >
                      <NotificationContent notification={notification} />
                      {!notification.isRead && (
                        <div className="flex justify-end px-4 pb-3 sm:px-5 sm:pb-4 -mt-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2.5 text-xs font-semibold text-brown-800 hover:bg-brown-800/5"
                            onClick={() => void markAsRead(notification.id)}
                          >
                            Mark read
                          </Button>
                        </div>
                      )}
                    </article>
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
