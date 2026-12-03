export function formatDateTime(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions
) {
  if (!value) {
    return "-"
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return "-"
  }

  return new Intl.DateTimeFormat("en", options).format(date)
}

export function priorityVariant(
  priority: string | null | undefined
): "destructive" | "secondary" | "outline" {
  switch (priority?.toLowerCase()) {
    case "critical":
    case "high":
      return "destructive"
    case "medium":
      return "secondary"
    default:
      return "outline"
  }
}
