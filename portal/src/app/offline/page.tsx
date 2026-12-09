"use client"

import { Heading } from "@/components/ui/heading"
import { Button } from "@/components/ui/button"

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8 text-center bg-background">
      <div className="text-5xl" aria-hidden="true">📡</div>
      <Heading variant="page-title">You&apos;re offline</Heading>
      <p className="text-muted-foreground max-w-xs text-sm leading-relaxed">
        No internet connection. Pages you&apos;ve previously visited are still available.
      </p>
      <Button
        onClick={() => window.location.reload()}
        className="min-h-[44px]"
      >
        Try again
      </Button>
    </main>
  )
}
