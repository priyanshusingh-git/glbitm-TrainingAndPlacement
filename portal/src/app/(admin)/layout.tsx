
import { cookies } from "next/headers"
import AdminClientLayout from "@/app/(admin)/client-layout"
import { getServerAuthUser } from "@/lib/server-auth"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [cookieStore, initialUser] = await Promise.all([
    cookies(),
    getServerAuthUser(),
  ])
  const collapsed = cookieStore.get("sidebar-collapsed")?.value === "true"

  return (
    <AdminClientLayout defaultCollapsed={collapsed} initialUser={initialUser}>
      {children}
    </AdminClientLayout>
  )
}
