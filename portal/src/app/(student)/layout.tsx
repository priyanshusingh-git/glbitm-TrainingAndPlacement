
import { cookies } from "next/headers"
import StudentClientLayout from "@/app/(student)/client-layout"
import { getServerAuthUser } from "@/lib/server-auth"

export default async function StudentLayout({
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
    <StudentClientLayout defaultCollapsed={collapsed} initialUser={initialUser}>
      {children}
    </StudentClientLayout>
  )
}
