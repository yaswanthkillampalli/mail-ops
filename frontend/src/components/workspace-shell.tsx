import { useState, type CSSProperties, type ReactNode } from "react"
import {
  ChartPie,
  Columns3,
  Inbox,
  LayoutDashboard,
  LoaderCircle,
  MailCheck,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Reply,
  Sun,
  type LucideIcon,
} from "lucide-react"

import { useTheme } from "@/components/theme-provider"

import { Button } from "@/components/ui/button"
import { NotificationToaster } from "@/components/ui/notifications"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { WorkspacePage } from "@/app/routes"

type WorkspaceShellProps = {
  currentPage: WorkspacePage
  unreadCount?: number
  lastUpdated: Date | null
  isDashboardRefreshing: boolean
  onRefreshDashboard: () => void
  children: ReactNode
}

type NavigationItem = {
  label: string
  href: string
  icon: LucideIcon
  page?: WorkspacePage
  badge?: number
}

const pageInfo: Record<WorkspacePage, { title: string; description: string }> =
  {
    dashboard: {
      title: "Support overview",
      description: "Your inbox at a glance",
    },
    monitoring: {
      title: "Monitoring",
      description: "AI processing and model usage",
    },
    inbox: { title: "Inbox", description: "Email triage and replies" },
    replies: {
      title: "Replies",
      description: "Sent responses and original conversations",
    },
    tickets: {
      title: "Tickets",
      description: "Kanban workflow and assignments",
    },
  }

function getNavigationItems(unreadCount?: number): NavigationItem[] {
  return [
    {
      page: "dashboard",
      label: "Dashboard",
      href: "#dashboard",
      icon: LayoutDashboard,
    },
    {
      page: "monitoring",
      label: "Monitoring",
      href: "#monitoring",
      icon: ChartPie,
    },
    {
      page: "inbox",
      label: "Inbox",
      href: "#inbox",
      icon: Inbox,
      badge: unreadCount,
    },
    { page: "replies", label: "Replies", href: "#replies", icon: Reply },
    { page: "tickets", label: "Tickets", href: "#tickets", icon: Columns3 },
  ]
}

function WorkspaceSidebar({
  currentPage,
  unreadCount,
  isPinned,
  isOverlay,
  onTogglePin,
  onHoverChange,
}: {
  currentPage: WorkspacePage
  unreadCount?: number
  isPinned: boolean
  isOverlay: boolean
  onTogglePin: () => void
  onHoverChange: (hovered: boolean) => void
}) {
  const navigationItems = getNavigationItems(unreadCount)
  const { isMobile, openMobile } = useSidebar()
  const toggleLabel = isMobile
    ? openMobile
      ? "Close navigation"
      : "Open navigation"
    : isPinned
      ? "Collapse sidebar"
      : "Expand sidebar"
  const ToggleIcon = isPinned ? PanelLeftClose : PanelLeftOpen

  return (
    <Sidebar
      collapsible="icon"
      variant="sidebar"
      overlay={isOverlay}
      onMouseEnter={() => {
        if (!isMobile && !isPinned) {
          onHoverChange(true)
        }
      }}
      onMouseLeave={() => {
        if (!isMobile) {
          onHoverChange(false)
        }
      }}
    >
      <SidebarHeader className="px-2 py-4">
        <div className="flex min-w-0 items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <MailCheck className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 transition-[opacity,width] duration-200 group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:opacity-0">
            <p className="truncate text-sm font-semibold tracking-tight">
              MailOps
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Support workspace
            </p>
          </div>
        </div>
      </SidebarHeader>
      <Separator />
      <SidebarContent className="pt-3">
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5 group-data-[collapsible=icon]:items-center">
              {navigationItems.map((item) => {
                const Icon = item.icon
                const isActive = item.page === currentPage

                return (
                  <SidebarMenuItem
                    key={item.href}
                    className="group-data-[collapsible=icon]:w-fit"
                  >
                    <SidebarMenuButton
                      render={<a href={item.href} />}
                      isActive={isActive}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={
                        item.badge
                          ? `${item.label}, ${item.badge} notifications`
                          : item.label
                      }
                      tooltip={item.label}
                      className="data-active:ring-1 data-active:ring-sidebar-border group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:rounded-xl group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:[&_svg]:size-5"
                    >
                      <Icon aria-hidden="true" />
                      <span className="min-w-0 truncate transition-[opacity,width] duration-200 group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:opacity-0">
                        {item.label}
                      </span>
                    </SidebarMenuButton>
                    {item.badge ? (
                      <SidebarMenuBadge
                        aria-label={`${item.badge} ${item.label.toLowerCase()} notifications`}
                        className="group-data-[collapsible=icon]:-top-1 group-data-[collapsible=icon]:-right-1 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:h-4 group-data-[collapsible=icon]:min-w-4 group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:bg-primary group-data-[collapsible=icon]:px-1 group-data-[collapsible=icon]:text-[10px] group-data-[collapsible=icon]:font-semibold group-data-[collapsible=icon]:text-primary-foreground group-data-[collapsible=icon]:ring-2 group-data-[collapsible=icon]:ring-sidebar"
                      >
                        {item.badge}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-2 p-2 pb-3">
        <div className="mx-2 rounded-lg border bg-background px-3 py-3 group-data-[collapsible=icon]:hidden">
          <p className="text-xs font-medium">Mail operations</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Inbox and ticket overview
          </p>
        </div>
        <SidebarMenu className="group-data-[collapsible=icon]:items-center">
          <SidebarMenuItem className="group-data-[collapsible=icon]:w-fit">
            <SidebarMenuButton
              type="button"
              onClick={onTogglePin}
              aria-label={toggleLabel}
              aria-pressed={isPinned}
              tooltip={toggleLabel}
              className="group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:rounded-xl group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:[&_svg]:size-5"
            >
              <ToggleIcon aria-hidden="true" />
              <span className="min-w-0 truncate transition-[opacity,width] duration-200 group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:opacity-0">
                {toggleLabel}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

export function WorkspaceShell({
  currentPage,
  unreadCount,
  lastUpdated,
  isDashboardRefreshing,
  onRefreshDashboard,
  children,
}: WorkspaceShellProps) {
  const currentPageInfo = pageInfo[currentPage]
  const headerDescription =
    currentPage === "dashboard" && lastUpdated
      ? `Updated ${lastUpdated.toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}`
      : currentPageInfo.description
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarHovered, setSidebarHovered] = useState(false)
  const { theme, setTheme } = useTheme()
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches)
  const isOverlayOpen = !sidebarOpen && sidebarHovered
  const isVisuallyOpen = sidebarOpen || sidebarHovered

  return (
    <TooltipProvider delay={350}>
      <SidebarProvider
        open={isVisuallyOpen}
        onOpenChange={(open) => {
          setSidebarOpen(open)
          if (!open) {
            setSidebarHovered(false)
          }
        }}
        style={
          {
            "--sidebar-width": "16rem",
            "--sidebar-width-icon": "4rem",
          } as CSSProperties
        }
      >
        <WorkspaceSidebar
          currentPage={currentPage}
          unreadCount={unreadCount}
          isPinned={sidebarOpen}
          isOverlay={isOverlayOpen}
          onTogglePin={() => setSidebarOpen((current) => !current)}
          onHoverChange={setSidebarHovered}
        />
        <SidebarInset>
          <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-4 border-b bg-background/90 px-4 backdrop-blur md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarTrigger
                aria-label="Toggle navigation"
                className="md:hidden"
              />
              <Separator
                orientation="vertical"
                className="hidden h-6 sm:block md:hidden"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {currentPageInfo.title}
                </p>
                <p className="hidden text-xs text-muted-foreground sm:block">
                  {headerDescription}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                title={isDark ? "Switch to light theme" : "Switch to dark theme"}
                onClick={() => setTheme(isDark ? "light" : "dark")}
              >
                {isDark ? (
                  <Sun aria-hidden="true" />
                ) : (
                  <Moon aria-hidden="true" />
                )}
              </Button>
              {currentPage === "dashboard" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onRefreshDashboard}
                  disabled={isDashboardRefreshing}
                >
                  {isDashboardRefreshing ? (
                    <LoaderCircle
                      data-icon="inline-start"
                      className="animate-spin"
                    />
                  ) : (
                    <RefreshCw data-icon="inline-start" />
                  )}
                  Refresh
                </Button>
              ) : null}
            </div>
          </header>
          {children}
        </SidebarInset>
      </SidebarProvider>
      <NotificationToaster />
    </TooltipProvider>
  )
}
