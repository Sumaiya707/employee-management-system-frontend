// Personal Work Schedule (backend: routes/schedule.routes.js), read-only.
//   roster:view -> the LOGGED-IN person's own schedule. There is no employee
//                  parameter: nobody can ask for someone else's schedule.
// It is refreshed when the roster, leave, Work Calendar or company events change (same tags).
import { baseApi, toQueryString } from '@/api/baseApi'

export const scheduleApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/schedule?from=YYYY-MM-DD&to=YYYY-MM-DD (at most 42 days)
    // -> { from, to, hasEmployeeRecord, days: [{ date, items: [...] }] }
    getMySchedule: build.query({
      query: ({ from, to }) => '/schedule' + toQueryString({ from: from, to: to }),
      transformResponse: (response) => response.data,
      providesTags: ['Roster', 'Leave', 'WorkCalendar', 'Event'],
    }),
  }),
})

export const { useGetMyScheduleQuery } = scheduleApi
