import { useEffect, useState } from "react"
import {
  Bot,
  Mail,
  PenLine,
  RefreshCw,
  Search,
  TriangleAlert,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { ReplyCountCard } from "@/components/replies/reply-count-card"
import { ReplyDetail } from "@/components/replies/reply-detail"
import { ReplyRow } from "@/components/replies/reply-row"
import type {
  RepliesResponse,
  ReplyRecord,
  RequestResult,
} from "@/features/replies/replies.types"
import { getErrorMessage, getJson } from "@/lib/api"

function Replies() {
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [selectedReplyId, setSelectedReplyId] = useState<string | null>(null)
  const [listReload, setListReload] = useState(0)
  const [detailReload, setDetailReload] = useState(0)
  const [listResult, setListResult] =
    useState<RequestResult<RepliesResponse>>(null)
  const [detailResult, setDetailResult] =
    useState<RequestResult<ReplyRecord>>(null)

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      250
    )
    return () => window.clearTimeout(timer)
  }, [search])

  const params = new URLSearchParams({ search: debouncedSearch })
  const query = params.toString()
  const listRequestKey = `${query}:${listReload}`
  const listUrl = `/replies?${query}`

  useEffect(() => {
    const controller = new AbortController()
    getJson<RepliesResponse>(listUrl, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setListResult({ key: listRequestKey, data })
        }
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
  const replies = listData?.replies ?? []
  const activeReplyId =
    selectedReplyId && replies.some((reply) => reply.id === selectedReplyId)
      ? selectedReplyId
      : (replies[0]?.id ?? null)
  const detailRequestKey = activeReplyId
    ? `${activeReplyId}:${detailReload}`
    : null

  useEffect(() => {
    if (!activeReplyId || !detailRequestKey) {
      return undefined
    }

    const controller = new AbortController()
    getJson<ReplyRecord>(
      `/replies/${encodeURIComponent(activeReplyId)}`,
      controller.signal
    )
      .then((data) => {
        if (!controller.signal.aborted) {
          setDetailResult({ key: detailRequestKey, data })
        }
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
  }, [activeReplyId, detailRequestKey])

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
  const detailLoading = Boolean(activeReplyId) && currentDetailResult === null

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-5 md:px-8 lg:h-[calc(100svh-4rem)] lg:overflow-hidden lg:py-5">
      <section
        aria-label="Reply counts"
        className="grid shrink-0 gap-3 sm:grid-cols-3"
      >
        <ReplyCountCard
          label="Total replies"
          count={listData?.total}
          icon={Mail}
        />
        <ReplyCountCard
          label="AI-assisted"
          count={listData?.ai_count}
          icon={Bot}
        />
        <ReplyCountCard
          label="Manually written"
          count={listData?.manual_count}
          icon={PenLine}
        />
      </section>

      <div className="grid min-h-0 min-w-0 flex-1 gap-5 lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.5fr)]">
        <Card className="flex min-h-0 min-w-0 flex-col overflow-hidden shadow-sm">
          <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-3 border-b py-4">
            <div className="min-w-0">
              <CardTitle className="text-lg">Sent replies</CardTitle>
              <CardDescription>
                {listData ? `${listData.total} replies` : "Your sent responses"}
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
                id="reply-search"
                placeholder="Search subject, recipient, or message"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search replies"
              />
              <InputGroupAddon>
                <Search aria-hidden="true" />
              </InputGroupAddon>
            </InputGroup>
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
                  <AlertTitle>Unable to load replies</AlertTitle>
                  <AlertDescription className="flex flex-col items-start gap-3">
                    {listError}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setListReload((current) => current + 1)}
                    >
                      Try again
                    </Button>
                  </AlertDescription>
                </Alert>
              </div>
            ) : replies.length ? (
              replies.map((reply) => (
                <ReplyRow
                  key={reply.id}
                  reply={reply}
                  active={reply.id === activeReplyId}
                  onSelect={() => setSelectedReplyId(reply.id)}
                />
              ))
            ) : (
              <Empty className="min-h-56 border-0">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Mail aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>No replies found</EmptyTitle>
                  <EmptyDescription>
                    Try another search, or send a reply from the Inbox.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </div>
        </Card>

        <Card className="flex min-h-[65vh] min-w-0 flex-col overflow-hidden shadow-sm lg:min-h-0">
          {detail ? (
            <ReplyDetail reply={detail} />
          ) : (
            <>
              <CardHeader className="shrink-0">
                <CardTitle className="text-xl">Reply details</CardTitle>
                <CardDescription>
                  Select a sent reply to view its delivery and original email.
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
                    <AlertTitle>Unable to load this reply</AlertTitle>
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
                      <EmptyTitle>Select a reply</EmptyTitle>
                      <EmptyDescription>
                        Choose a sent response to review its details.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </main>
  )
}

export default Replies
