// The lunch timer (backend: routes/lunch.routes.js). Always the own lunch.
import { baseApi } from '@/api/baseApi'

export const lunchApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/lunch/today → { limitMinutes, isClockedIn, lunch: { startedAt, endedAt, usedSeconds } | null }
    // Clocking in or out changes every 'Attendance' tag, so this is loaded again too.
    getTodayLunch: build.query({
      query: () => '/lunch/today',
      transformResponse: (response) => response.data,
      providesTags: [{ type: 'Attendance', id: 'LUNCH' }],
    }),

    startLunch: build.mutation({
      query: () => ({ url: '/lunch/start', method: 'POST' }),
      invalidatesTags: [{ type: 'Attendance', id: 'LUNCH' }],
    }),

    endLunch: build.mutation({
      query: () => ({ url: '/lunch/end', method: 'POST' }),
      invalidatesTags: [{ type: 'Attendance', id: 'LUNCH' }],
    }),
  }),
})

export const { useGetTodayLunchQuery, useStartLunchMutation, useEndLunchMutation } = lunchApi
