import { Suspense } from "react"
import { Metadata } from "next"
import StudentProfilePage from "@/modules/students/components/profile-client"
import { LoadingProfile } from "@/components/ui/loading-states"

export const metadata: Metadata = {
  title: "My Profile - Training & Placement Portal",
  description: "Manage your student profile and academic details.",
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingProfile />}>
      <StudentProfilePage />
    </Suspense>
  )
}
