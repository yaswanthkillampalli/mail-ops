export type OriginalEmail = {
  from_name?: string | null
  from_email?: string | null
  subject?: string | null
  body_text?: string | null
  received_at?: string | null
}

export type ReplyRecord = {
  id: string
  email_id: string
  reply_subject: string
  reply_body: string
  sent_at: string
  was_ai_suggestion: boolean
  recipient_name?: string | null
  recipient_email?: string | null
  original_email?: OriginalEmail | null
}

export type RepliesResponse = {
  total: number
  ai_count: number
  manual_count: number
  replies: ReplyRecord[]
}

export type RequestResult<T> =
  { key: string; data: T } | { key: string; error: string } | null
