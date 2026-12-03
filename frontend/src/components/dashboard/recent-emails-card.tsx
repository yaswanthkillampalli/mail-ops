import { ArrowUpRight, Inbox } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { formatDateTime, priorityVariant } from "@/lib/formatters"
import type { DashboardEmail } from "@/features/dashboard/dashboard.types"

export function RecentEmailsCard({ emails }: { emails: DashboardEmail[] }) {
  return (
    <Card id="recent-emails" className="min-w-0 shadow-sm">
      <CardHeader className="border-b">
        <CardTitle className="text-lg">Recent emails</CardTitle>
        <CardDescription>The latest messages from your inbox.</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="sm"
            render={<a href="#inbox" />}
            nativeButton={false}
          >
            View inbox
            <ArrowUpRight data-icon="inline-end" />
          </Button>
        </CardAction>
      </CardHeader>
      {emails.length ? (
        <CardContent className="overflow-x-auto px-0 pb-1">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-5 text-xs tracking-wide text-muted-foreground uppercase">
                  Sender
                </TableHead>
                <TableHead className="text-xs tracking-wide text-muted-foreground uppercase">
                  Subject
                </TableHead>
                <TableHead className="text-xs tracking-wide text-muted-foreground uppercase">
                  Priority
                </TableHead>
                <TableHead className="pr-5 text-xs tracking-wide text-muted-foreground uppercase">
                  Received
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {emails.map((email) => (
                <TableRow key={email.id}>
                  <TableCell className="max-w-52 py-3 pl-5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={
                          email.status.toLowerCase() === "unread"
                            ? "size-2 shrink-0 rounded-full bg-primary"
                            : "size-2 shrink-0 rounded-full bg-muted-foreground/30"
                        }
                        aria-label={
                          email.status.toLowerCase() === "unread"
                            ? "Unread"
                            : "Read"
                        }
                      />
                      <div className="min-w-0">
                        <p className="truncate text-base font-medium">
                          {email.from_name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {email.from_email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[280px] py-3">
                    <p className="truncate text-base">{email.subject}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {email.tag}
                    </p>
                  </TableCell>
                  <TableCell className="py-3">
                    <Badge variant={priorityVariant(email.priority)}>
                      {email.priority?.trim() || "Not set"}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-3 pr-5 text-sm text-muted-foreground">
                    {formatDateTime(email.received_at, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      ) : (
        <Empty className="min-h-56 border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No recent emails</EmptyTitle>
            <EmptyDescription>
              New messages will appear here when they arrive.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </Card>
  )
}
