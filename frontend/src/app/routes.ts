export type WorkspacePage =
  "dashboard" | "monitoring" | "inbox" | "replies" | "tickets"

export function getWorkspacePage(hash: string): WorkspacePage {
  switch (hash) {
    case "#monitoring":
      return "monitoring"
    case "#inbox":
      return "inbox"
    case "#replies":
      return "replies"
    case "#tickets":
      return "tickets"
    default:
      return "dashboard"
  }
}
