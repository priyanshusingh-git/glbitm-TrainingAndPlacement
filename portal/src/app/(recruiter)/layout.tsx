
import { cookies } from "next/headers"
import TrainerClientLayout from "@/app/(recruiter)/client-layout"
import { getServerAuthUser } from "@/lib/server-auth"

export default async function TrainerLayout({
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
    <TrainerClientLayout defaultCollapsed={collapsed} initialUser={initialUser}>
      {children}
    </TrainerClientLayout>
  )
}
