// Holiday Calendar API: weekend days and holidays (backend: routes/workCalendar.routes.js).
// leave:request reads it (the leave form counts working days with it);
// leave:manage (HR and the Super Admin) saves holidays; only the Super Admin may change the
// weekend days in the backend.
// (query, mutation, transformResponse and tags are explained in
// src/features/leaveTypes/leaveTypesApi.js.)
import { baseApi } from '@/api/baseApi'

export const workCalendarApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/work-calendar → { configured, weekendDays, holidays, updatedAt }
    // Each holiday has appliesToMe: true when it is a day off for the logged-in person
    // (worked out by the backend from their religion; the leave form uses it).
    getWorkCalendar: build.query({
      query: () => '/work-calendar',
      transformResponse: (response) => response.data.calendar,
      providesTags: ['WorkCalendar'],
    }),

    // PUT /api/work-calendar { weekendDays, holidays, updatedAt } — saves the whole calendar.
    // updatedAt = the version this page loaded; a 409 answer means someone else saved first.
    saveWorkCalendar: build.mutation({
      query: (body) => ({ url: '/work-calendar', method: 'PUT', body: body }),
      transformResponse: (response) => response.data.calendar,
      invalidatesTags: ['WorkCalendar'],
    }),
  }),
})

export const { useGetWorkCalendarQuery, useSaveWorkCalendarMutation } = workCalendarApi
