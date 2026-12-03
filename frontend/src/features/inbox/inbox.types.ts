export type EmailRecord = {
  id: string
  from_name: string
  from_email: string
  subject: string
  received_at: string
  status: string
  tag: string
  priority: string
  escalation: boolean
}

export type EmailListResponse = {
  total: number
  emails: EmailRecord[]
}

export type EmailAnalysis = {
  tag: string
  priority: string
  sentiment: string
  escalation: boolean
  summary: string
  core_issue: string
  reply_suggestions: string[]
  confidence: number | null
  suggested_staff_id: string | null
  suggested_person: string | null
}

export type EmailReply = {
  id: string
  reply_body: string
  sent_at: string
  was_ai_suggestion: boolean
}

export type EmailDetail = EmailRecord & {
  body_text?: string | null
  body_html?: string | null
  analysis?: EmailAnalysis | null
  replies?: EmailReply[]
}

export type RequestResult<T> =
  { key: string; data: T } | { key: string; error: string } | null

export type EmailAction =
  "reply" | "ticket" | "reanalyze" | "archive" | "escalate"
