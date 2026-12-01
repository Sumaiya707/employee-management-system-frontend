// Activity log (backend: routes/activity.routes.js).
// Read-only: activity:view lists the log entries. Entries are never edited or deleted.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const activityApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/activity?page&limit&search&module&action&from&to
    listActivityLogs: build.query({
      query: (params) => '/activity' + toQueryString(params),
      transformResponse: listResult,
    }),
  }),
})

export const { useListActivityLogsQuery } = activityApi
