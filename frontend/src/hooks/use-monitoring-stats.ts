import { useCallback, useEffect, useState } from "react"

import type { MonitoringStats } from "@/features/monitoring/monitoring.types"
import { getErrorMessage, getJson } from "@/lib/api"

function fetchMonitoringStats(signal: AbortSignal) {
  return getJson<MonitoringStats>("/monitoring/stats", signal)
}

export function useMonitoringStats() {
  const [stats, setStats] = useState<MonitoringStats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadStats = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true)
    setError(null)
    try {
      const data = signal
        ? await fetchMonitoringStats(signal)
        : await getJson<MonitoringStats>("/monitoring/stats")
      if (!signal?.aborted) {
        setStats(data)
      }
    } catch (requestError) {
      if (!signal?.aborted) {
        setError(getErrorMessage(requestError))
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchMonitoringStats(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setStats(data)
          setError(null)
        }
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(requestError))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })
    return () => controller.abort()
  }, [])

  const refresh = useCallback(() => {
    void loadStats()
  }, [loadStats])

  return { stats, error, isLoading, refresh }
}
