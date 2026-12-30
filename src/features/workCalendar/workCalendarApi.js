// Main purpose: Defines the API calls for reading and saving the work calendar.
// Holiday Calendar API: weekend days and holidays (backend: routes/workCalendar.routes.js).
// leave:request reads it (the leave form counts working days with it);
// leave:manage (HR and the Super Admin) saves holidays; only the Super Admin may change the
// weekend days in the backend.
// (query, mutation, transformResponse and tags are explained in
// src/features/leaveTypes/leaveTypesApi.js.)
import { baseApi } from '@/api/baseApi'

// Register the work calendar queries and mutations on the shared API.
export const workCalendarApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/work-calendar → { configured, weekendDays, holidays, updatedAt }
    // Each holiday has appliesToMe: true when it is a day off for the logged-in person
    // (worked out by the backend from their religion; the leave form uses it).
    getWorkCalendar: build.query({
      // Fetch the calendar and unwrap the calendar data.
      query: () => '/work-calendar',
      transformResponse: (response) => response.data.calendar,
      providesTags: ['WorkCalendar'],
    }),

    // PUT /api/work-calendar { weekendDays, holidays, updatedAt } — saves the whole calendar.
    // updatedAt = the version this page loaded; a 409 answer means someone else saved first.
    saveWorkCalendar: build.mutation({
      // Send the whole calendar with PUT and refresh the cached copy.
      query: (body) => ({ url: '/work-calendar', method: 'PUT', body: body }),
      transformResponse: (response) => response.data.calendar,
      invalidatesTags: ['WorkCalendar'],
    }),
  }),
})

// Hooks used by the pages to read and save the calendar.
export const { useGetWorkCalendarQuery, useSaveWorkCalendarMutation } = workCalendarApi
