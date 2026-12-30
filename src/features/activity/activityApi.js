// Main purpose: API calls for reading the read-only activity log.
// Activity log (backend: routes/activity.routes.js).
// Read-only: activity:view lists the log entries. Entries are never edited or deleted.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

// Define the activity log query used by the Activity Log page.
export const activityApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/activity?page&limit&search&module&action&from&to
    listActivityLogs: build.query({
      query: (params) => '/activity' + toQueryString(params),
      transformResponse: listResult,
    }),
  }),
})

// Export the generated hook for loading activity log entries.
export const { useListActivityLogsQuery } = activityApi
