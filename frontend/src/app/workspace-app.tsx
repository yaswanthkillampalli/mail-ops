import { lazy, Suspense, useEffect, useState } from "react"

import { WorkspaceShell } from "@/components/workspace-shell"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboardOverview } from "@/hooks/use-dashboard-overview"
import { getWorkspacePage, type WorkspacePage } from "@/app/routes"

const DashboardPage = lazy(() => import("@/pages/dashboard"))
const EmailInbox = lazy(() => import("@/pages/email-inbox"))
const Monitoring = lazy(() => import("@/pages/monitoring"))
const Replies = lazy(() => import("@/pages/replies"))
const TicketsBoard = lazy(() => import("@/pages/tickets-board"))

function PageLoadingFallback() {
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-7 md:px-8 md:py-9">
      <Skeleton className="h-10 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton className="h-32" key={index} />
        ))}
      </div>
      <Skeleton className="h-[400px] w-full" />
    </main>
  )
}

export function WorkspaceApp() {
  const [currentPage, setCurrentPage] = useState<WorkspacePage>(() =>
    getWorkspacePage(window.location.hash)
  )
  const { overview, isLoading, error, lastUpdated, refresh } =
    useDashboardOverview()

  useEffect(() => {
    const updatePageFromHash = () => {
      setCurrentPage(getWorkspacePage(window.location.hash))
    }

    window.addEventListener("hashchange", updatePageFromHash)
    return () => window.removeEventListener("hashchange", updatePageFromHash)
  }, [])

  return (
    <WorkspaceShell
      currentPage={currentPage}
      unreadCount={overview?.stats.unread_emails}
      lastUpdated={lastUpdated}
      isDashboardRefreshing={isLoading}
      onRefreshDashboard={() => void refresh()}
    >
      <Suspense fallback={<PageLoadingFallback />}>
        {currentPage === "dashboard" ? (
          <DashboardPage
            overview={overview}
            isLoading={isLoading}
            error={error}
            onRefresh={() => void refresh()}
          />
        ) : currentPage === "inbox" ? (
          <EmailInbox />
        ) : currentPage === "monitoring" ? (
          <Monitoring />
        ) : currentPage === "replies" ? (
          <Replies />
        ) : (
          <TicketsBoard />
        )}
      </Suspense>
    </WorkspaceShell>
  )
}
