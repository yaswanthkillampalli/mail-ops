import { useCallback, useEffect, useState } from "react"

import { getErrorMessage, getJson } from "@/lib/api"
import type { DashboardOverview } from "@/features/dashboard/dashboard.types"

const OVERVIEW_URL = "/dashboard/overview?limit=5"

export function useDashboardOverview() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchOverview = useCallback(async (signal?: AbortSignal) => {
    return getJson<DashboardOverview>(OVERVIEW_URL, signal)
  }, [])

  const applyOverview = useCallback((data: DashboardOverview) => {
    setOverview(data)
    setLastUpdated(new Date())
  }, [])

  const refresh = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      applyOverview(await fetchOverview())
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load dashboard data."))
    } finally {
      setIsLoading(false)
    }
  }, [applyOverview, fetchOverview])

  useEffect(() => {
    const controller = new AbortController()
    fetchOverview(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          applyOverview(data)
          setIsLoading(false)
        }
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            getErrorMessage(requestError, "Unable to load dashboard data.")
          )
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [applyOverview, fetchOverview])

  return { overview, isLoading, error, lastUpdated, refresh }
}
