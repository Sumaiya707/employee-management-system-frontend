// Main purpose: Fetch the logged-in user's own work schedule for a date range.
// Personal Work Schedule (backend: routes/schedule.routes.js), read-only.
//   roster:view -> the LOGGED-IN person's own schedule. There is no employee
//                  parameter: nobody can ask for someone else's schedule.
// It is refreshed when the roster, leave or Holiday Calendar change (same tags).
import { baseApi, toQueryString } from '@/api/baseApi'

export const scheduleApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/schedule?from=YYYY-MM-DD&to=YYYY-MM-DD (at most 42 days)
    // -> { from, to, hasEmployeeRecord, days: [{ date, items: [...] }] }
    getMySchedule: build.query({
      query: ({ from, to }) => '/schedule' + toQueryString({ from: from, to: to }),
      // Unwrap the response data for the schedule page.
      transformResponse: (response) => response.data,
      // Cache tags shared with roster, leave and calendar data.
      providesTags: ['Roster', 'Leave', 'WorkCalendar'],
    }),
  }),
})

export const { useGetMyScheduleQuery } = scheduleApi
