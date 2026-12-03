import { useEffect, useState, type FormEvent } from "react"
import {
  Archive,
  ArrowUpRight,
  Clock3,
  Mail,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  TicketPlus,
  TriangleAlert,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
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
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { EmailRow } from "@/components/inbox/email-row"
import type {
  EmailAction,
  EmailDetail,
  EmailListResponse,
  RequestResult,
} from "@/features/inbox/inbox.types"
import { apiUrl, getErrorMessage, getJson } from "@/lib/api"
import { formatDateTime, priorityVariant } from "@/lib/formatters"
import { notify } from "@/lib/notifications"
type ListResult = RequestResult<EmailListResponse>
type DetailResult = RequestResult<EmailDetail>

const statusOptions = [
  { label: "All", value: "all" },
  { label: "Unread", value: "unread" },
  { label: "Read", value: "read" },
  { label: "Archived", value: "archived" },
]

const priorityOptions = [
  { label: "All", value: "all" },
  { label: "Critical", value: "Critical" },
  { label: "High", value: "High" },
  { label: "Medium", value: "Medium" },
  { label: "Low", value: "Low" },
]

function EmailInbox() {
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [tag, setTag] = useState("")
  const [priority, setPriority] = useState("")
  const [status, setStatus] = useState("")
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null)
  const [listReload, setListReload] = useState(0)
  const [detailReload, setDetailReload] = useState(0)
  const [listResult, setListResult] = useState<ListResult>(null)
  const [detailResult, setDetailResult] = useState<DetailResult>(null)
  const [knownTags, setKnownTags] = useState<string[]>([])
  const [archivedIds, setArchivedIds] = useState<Set<string>>(() => new Set())
  const [replyBody, setReplyBody] = useState("")
  const [wasAiSuggestion, setWasAiSuggestion] = useState(false)
  const [busyAction, setBusyAction] = useState<EmailAction | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      250
    )
    return () => window.clearTimeout(timer)
  }, [search])

  const params = new URLSearchParams({
    search: debouncedSearch,
    tag,
    priority,
    status,
  })
  const query = params.toString()
  const listRequestKey = `${query}:${listReload}`
  const listUrl = `/emails?${query}`

  useEffect(() => {
    const controller = new AbortController()
    getJson<EmailListResponse>(listUrl, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) {
          return
        }
        setListResult({ key: listRequestKey, data })
        setKnownTags((current) =>
          [
            ...new Set([
              ...current,
              ...data.emails
                .map((email) => email.tag)
                .filter((emailTag): emailTag is string => Boolean(emailTag)),
            ]),
          ].sort((left, right) => left.localeCompare(right))
        )
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setListResult({ key: listRequestKey, error: getErrorMessage(error) })
        }
      })
    return () => controller.abort()
  }, [listRequestKey, listUrl])

  const currentListResult =
    listResult?.key === listRequestKey ? listResult : null
  const listData =
    currentListResult && "data" in currentListResult
      ? currentListResult.data
      : null
  const listError =
    currentListResult && "error" in currentListResult
      ? currentListResult.error
      : null
  const listLoading = currentListResult === null

  const emails = (listData?.emails ?? []).filter((email) => {
    const emailStatus = email.status.toLowerCase()
    if (archivedIds.has(email.id) && status !== "archived") {
      return false
    }
    if (!status && emailStatus === "archived") {
      return false
    }
    if (status && emailStatus !== status) {
      return false
    }
    return true
  })
  const activeEmailId =
    selectedEmailId === null
      ? (emails[0]?.id ?? null)
      : emails.some((email) => email.id === selectedEmailId)
        ? selectedEmailId
        : null
  const detailRequestKey = activeEmailId
    ? `${activeEmailId}:${detailReload}:${listRequestKey}`
    : null

  useEffect(() => {
    if (!activeEmailId || !detailRequestKey) {
      return undefined
    }

    const controller = new AbortController()
    const url = `/emails/${encodeURIComponent(activeEmailId)}?mark_read=true`
    getJson<EmailDetail>(url, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) {
          return
        }
        setDetailResult({ key: detailRequestKey, data })
        setListResult((current) => {
          if (
            !current ||
            current.key !== listRequestKey ||
            !("data" in current)
          ) {
            return current
          }
          return {
            ...current,
            data: {
              ...current.data,
              emails: current.data.emails.map((email) =>
                email.id === data.id ? { ...email, status: data.status } : email
              ),
            },
          }
        })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setDetailResult({
            key: detailRequestKey,
            error: getErrorMessage(error),
          })
        }
      })

    return () => controller.abort()
  }, [activeEmailId, detailRequestKey, listRequestKey])

  const currentDetailResult =
    detailRequestKey && detailResult?.key === detailRequestKey
      ? detailResult
      : null
  const detail =
    currentDetailResult && "data" in currentDetailResult
      ? currentDetailResult.data
      : null
  const detailError =
    currentDetailResult && "error" in currentDetailResult
      ? currentDetailResult.error
      : null
  const detailLoading = Boolean(activeEmailId) && currentDetailResult === null
  const tagOptions = [
    { label: "All", value: "all" },
    ...knownTags.map((emailTag) => ({ label: emailTag, value: emailTag })),
  ]

  async function runAction(action: EmailAction) {
    if (!detail) {
      return
    }

    const emailId = detail.id
    let url = `/emails/${encodeURIComponent(emailId)}`
    let body: string | undefined
    switch (action) {
      case "reply":
        url += "/reply"
        body = JSON.stringify({
          reply_body: replyBody.trim(),
          was_ai_suggestion: wasAiSuggestion,
        })
        break
      case "ticket":
        url += "/create-ticket"
        body = JSON.stringify({})
        break
      case "reanalyze":
        url = "/analyze"
        body = JSON.stringify({
          email_text: detail.body_text ?? "",
          email_id: emailId,
        })
        break
      case "archive":
        url += "/archive"
        break
      case "escalate":
        url += "/escalate"
        break
    }

    setBusyAction(action)

    try {
      const response = await fetch(apiUrl(url), {
        method: "POST",
        ...(body
          ? {
              headers: { "Content-Type": "application/json" },
              body,
            }
          : {}),
      })
      if (!response.ok) {
        throw new Error(
          `Request failed (${response.status} ${response.statusText})`
        )
      }

      switch (action) {
        case "reply":
          setReplyBody("")
          setWasAiSuggestion(false)
          setDetailReload((current) => current + 1)
          notify.success("Reply sent.")
          break
        case "ticket":
          notify.success("Ticket created from this email.")
          break
        case "reanalyze":
          setDetailReload((current) => current + 1)
          notify.success("Email analysis updated.")
          break
        case "archive":
          setArchivedIds((current) => new Set(current).add(emailId))
          setSelectedEmailId(null)
          setListReload((current) => current + 1)
          notify.success("Email archived.")
          break
        case "escalate":
          setDetailReload((current) => current + 1)
          setListReload((current) => current + 1)
          notify.success("Email escalated as critical.")
          break
      }
    } catch (error) {
      notify.error("Action failed", getErrorMessage(error))
    } finally {
      setBusyAction(null)
    }
  }

  function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runAction("reply")
  }

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-5 md:px-8 lg:h-[calc(100svh-4rem)] lg:overflow-hidden lg:py-5">
      <div className="grid min-h-0 min-w-0 flex-1 gap-5 lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.5fr)]">
        <Card className="flex min-h-0 min-w-0 flex-col overflow-hidden shadow-sm">
          <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-3 border-b py-4">
            <div className="min-w-0">
              <CardTitle className="text-lg">Messages</CardTitle>
              <CardDescription>
                {listData ? `${emails.length} emails` : "Your support messages"}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setListReload((current) => current + 1)}
              disabled={listLoading}
            >
              <RefreshCw data-icon="inline-start" />
              Refresh
            </Button>
          </CardHeader>
          <CardContent className="flex shrink-0 flex-col gap-3 py-3">
            <InputGroup>
              <InputGroupInput
                id="email-search"
                placeholder="Search sender or subject"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search emails"
              />
              <InputGroupAddon>
                <Search aria-hidden="true" />
              </InputGroupAddon>
            </InputGroup>
            <div className="grid grid-cols-3 gap-2">
              <Select
                value={status || "all"}
                onValueChange={(value) =>
                  setStatus(!value || value === "all" ? "" : value)
                }
              >
                <SelectTrigger
                  size="sm"
                  className="w-full px-2 text-xs"
                  aria-label="Filter by status"
                >
                  <SelectValue>
                    {status
                      ? (statusOptions.find((option) => option.value === status)
                          ?.label ?? status)
                      : "Status"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={priority || "all"}
                onValueChange={(value) =>
                  setPriority(!value || value === "all" ? "" : value)
                }
              >
                <SelectTrigger
                  size="sm"
                  className="w-full px-2 text-xs"
                  aria-label="Filter by priority"
                >
                  <SelectValue>
                    {priority
                      ? (priorityOptions.find(
                          (option) => option.value === priority
                        )?.label ?? priority)
                      : "Priority"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {priorityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={tag || "all"}
                onValueChange={(value) =>
                  setTag(!value || value === "all" ? "" : value)
                }
              >
                <SelectTrigger
                  size="sm"
                  className="w-full px-2 text-xs"
                  aria-label="Filter by category"
                >
                  <SelectValue>{tag || "Category"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {tagOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
          <Separator className="shrink-0" />
          <div
            className="max-h-[min(60svh,680px)] min-h-56 flex-1 overflow-y-auto lg:max-h-none"
            aria-busy={listLoading}
          >
            {listLoading ? (
              <div className="flex flex-col gap-4 p-4">
                {Array.from({ length: 5 }, (_, index) => (
                  <div className="flex flex-col gap-2" key={index}>
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className="p-4">
                <Alert variant="destructive">
                  <TriangleAlert aria-hidden="true" />
                  <AlertTitle>Unable to load emails</AlertTitle>
                  <AlertDescription>{listError}</AlertDescription>
                </Alert>
              </div>
            ) : emails.length ? (
              emails.map((email) => (
                <EmailRow
                  key={email.id}
                  email={email}
                  active={email.id === activeEmailId}
                  onSelect={() => {
                    setSelectedEmailId(email.id)
                    setReplyBody("")
                    setWasAiSuggestion(false)
                  }}
                />
              ))
            ) : (
              <Empty className="min-h-56 border-0">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Mail aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>No matching emails</EmptyTitle>
                  <EmptyDescription>
                    Try changing your search or filters.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </div>
        </Card>

        <Card className="flex min-h-[65vh] min-w-0 flex-col overflow-hidden shadow-sm lg:min-h-0">
          {detail ? (
            <>
              <CardHeader className="shrink-0 gap-4 border-b">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                    <Mail aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-xl leading-7">
                      {detail.subject}
                    </CardTitle>
                    <CardDescription className="mt-1 break-words">
                      {detail.from_name} &lt;{detail.from_email}&gt;
                    </CardDescription>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void runAction("reanalyze")}
                    disabled={busyAction !== null}
                  >
                    <Sparkles data-icon="inline-start" />
                    {busyAction === "reanalyze" ? "Analyzing..." : "Reanalyze"}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void runAction("ticket")}
                    disabled={busyAction !== null}
                  >
                    <TicketPlus data-icon="inline-start" />
                    {busyAction === "ticket" ? "Creating..." : "Create ticket"}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => void runAction("escalate")}
                    disabled={
                      busyAction !== null ||
                      Boolean(detail.analysis?.escalation || detail.escalation)
                    }
                  >
                    <TriangleAlert data-icon="inline-start" />
                    {detail.analysis?.escalation || detail.escalation
                      ? "Escalated"
                      : "Escalate"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void runAction("archive")}
                    disabled={
                      busyAction !== null ||
                      detail.status.toLowerCase() === "archived"
                    }
                  >
                    <Archive data-icon="inline-start" />
                    {busyAction === "archive" ? "Archiving..." : "Archive"}
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    {detail.analysis?.tag ?? detail.tag}
                  </Badge>
                  <Badge
                    variant={priorityVariant(
                      detail.analysis?.priority ?? detail.priority
                    )}
                  >
                    {detail.analysis?.priority ?? detail.priority}
                  </Badge>
                  <Badge variant="secondary">
                    {detail.analysis?.sentiment ?? "Sentiment unavailable"}
                  </Badge>
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock3 aria-hidden="true" />
                    {formatDateTime(detail.received_at, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto py-6">
                <section aria-label="Email message" className="space-y-3">
                  <h2 className="text-sm font-semibold">Message</h2>
                  <div className="text-sm leading-7 break-words whitespace-pre-wrap text-foreground">
                    {detail.body_text || "This email has no text body."}
                  </div>
                </section>

                {detail.analysis ? (
                  <>
                    <Separator />
                    <section aria-label="Email analysis">
                      <Card size="sm" className="bg-muted/20 shadow-none">
                        <CardHeader>
                          <CardTitle className="text-base">
                            AI analysis
                          </CardTitle>
                          <CardDescription>
                            {detail.analysis.summary}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                          <div>
                            <p className="text-sm font-medium">Core issue</p>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                              {detail.analysis.core_issue}
                            </p>
                          </div>
                          {detail.analysis.suggested_person ? (
                            <p className="text-sm text-muted-foreground">
                              Suggested owner:{" "}
                              <span className="font-medium text-foreground">
                                {detail.analysis.suggested_person}
                              </span>
                            </p>
                          ) : null}
                          {detail.analysis.reply_suggestions.length ? (
                            <div className="flex flex-col gap-2">
                              <p className="text-sm font-medium">
                                Suggested replies
                              </p>
                              <div className="grid gap-2">
                                {detail.analysis.reply_suggestions.map(
                                  (suggestion, index) => (
                                    <Button
                                      key={`${detail.id}-suggestion-${index}`}
                                      type="button"
                                      variant="outline"
                                      className="h-auto w-full justify-start px-3 py-2 text-left whitespace-normal"
                                      onClick={() => {
                                        setReplyBody(suggestion)
                                        setWasAiSuggestion(true)
                                      }}
                                    >
                                      <span className="line-clamp-3">
                                        {suggestion}
                                      </span>
                                      <ArrowUpRight
                                        data-icon="inline-end"
                                        className="ml-auto"
                                      />
                                    </Button>
                                  )
                                )}
                              </div>
                            </div>
                          ) : null}
                        </CardContent>
                      </Card>
                    </section>
                  </>
                ) : null}

                {detail.replies?.length ? (
                  <>
                    <Separator />
                    <section
                      aria-label="Previous replies"
                      className="space-y-3"
                    >
                      <h2 className="text-sm font-semibold">
                        Previous replies ({detail.replies.length})
                      </h2>
                      <div className="flex flex-col gap-3">
                        {detail.replies.map((reply) => (
                          <div
                            key={reply.id}
                            className="rounded-lg border bg-muted/20 p-4"
                          >
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs text-muted-foreground">
                                Sent{" "}
                                {formatDateTime(reply.sent_at, {
                                  month: "short",
                                  day: "numeric",
                                  hour: "numeric",
                                  minute: "2-digit",
                                })}
                              </p>
                              {reply.was_ai_suggestion ? (
                                <Badge variant="secondary">AI suggestion</Badge>
                              ) : null}
                            </div>
                            <p className="text-sm leading-6 whitespace-pre-wrap">
                              {reply.reply_body}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                ) : null}

                <Separator />
                <form onSubmit={submitReply}>
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor="email-reply">
                        Write a reply
                      </FieldLabel>
                      <Textarea
                        id="email-reply"
                        value={replyBody}
                        onChange={(event) => {
                          setReplyBody(event.target.value)
                          if (!event.target.value.trim()) {
                            setWasAiSuggestion(false)
                          }
                        }}
                        placeholder="Write a helpful response..."
                        rows={5}
                        disabled={busyAction !== null}
                      />
                      <FieldDescription>
                        Choose a suggested reply above or write your own.
                      </FieldDescription>
                    </Field>
                  </FieldGroup>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    {wasAiSuggestion ? (
                      <Badge variant="secondary">AI suggestion selected</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Your reply will be sent via Resend and recorded here.
                      </span>
                    )}
                    <Button
                      type="submit"
                      disabled={!replyBody.trim() || busyAction !== null}
                    >
                      <Send data-icon="inline-start" />
                      {busyAction === "reply" ? "Sending..." : "Send reply"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle className="text-xl">Email details</CardTitle>
                <CardDescription>
                  Select a message to review its contents and analysis.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex min-h-[50vh] flex-1 flex-col justify-center overflow-y-auto lg:min-h-0">
                {detailLoading ? (
                  <div className="flex flex-col gap-4">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-32 w-full" />
                  </div>
                ) : detailError ? (
                  <Alert variant="destructive">
                    <TriangleAlert aria-hidden="true" />
                    <AlertTitle>Unable to load this email</AlertTitle>
                    <AlertDescription className="flex flex-col items-start gap-3">
                      {detailError}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setDetailReload((current) => current + 1)
                        }
                      >
                        Try again
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Empty className="min-h-56 border-0">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Mail aria-hidden="true" />
                      </EmptyMedia>
                      <EmptyTitle>Select an email</EmptyTitle>
                      <EmptyDescription>
                        Choose a message from your inbox to see the full thread.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}

export default EmailInbox
