// Main purpose: API calls for attendance records, status and clock actions.
// Attendance (backend: routes/attendance.routes.js). Clock-in/out always use
// the logged-in user's own employee record.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const attendanceApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/attendance/today (attendance:clock) → { workDate, attendance|null }
    getTodayAttendance: build.query({
      query: () => '/attendance/today',
      transformResponse: (response) => response.data,
      providesTags: [{ type: 'Attendance', id: 'TODAY' }],
    }),

    // Starts the logged-in employee's workday.
    clockIn: build.mutation({
      query: () => ({ url: '/attendance/clock-in', method: 'POST' }),
      transformResponse: (response) => response.data.attendance,
      invalidatesTags: ['Attendance', 'Dashboard'],
    }),

    // Ends the logged-in employee's workday.
    clockOut: build.mutation({
      query: () => ({ url: '/attendance/clock-out', method: 'POST' }),
      transformResponse: (response) => response.data.attendance,
      invalidatesTags: ['Attendance', 'Dashboard'],
    }),

    // GET /api/attendance?page&limit&employeeId&from&to&status&sort (attendance:view, scoped)
    listAttendance: build.query({
      query: (params) => '/attendance' + toQueryString(params),
      transformResponse: listResult,
      providesTags: [{ type: 'Attendance', id: 'LIST' }],
    }),

    // GET /api/attendance/daily?date&page&limit (HR / Super Admin)
    // → { date, isHoliday, items: one status per employee, meta }
    getDailyStatus: build.query({
      query: (params) => '/attendance/daily' + toQueryString(params),
      transformResponse: (response) => ({
        date: response.data.date,
        isHoliday: response.data.isHoliday,
        items: response.data.employees,
        meta: response.meta,
      }),
      providesTags: [{ type: 'Attendance', id: 'DAILY' }],
    }),

    // POST /api/attendance { employeeId, workDate, clockIn, clockOut, note } (attendance:manage)
    // HR adds a missing record of a past day.
    addAttendance: build.mutation({
      query: (body) => ({ url: '/attendance', method: 'POST', body: body }),
      transformResponse: (response) => response.data.attendance,
      invalidatesTags: ['Attendance'],
    }),

    // PATCH /api/attendance/:id { clockIn?, clockOut?, note } (attendance:manage)
    correctAttendance: build.mutation({
      query: ({ id, changes }) => ({ url: '/attendance/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.attendance,
      invalidatesTags: ['Attendance'],
    }),
  }),
})

export const {
  useGetTodayAttendanceQuery,
  useClockInMutation,
  useClockOutMutation,
  useListAttendanceQuery,
  useGetDailyStatusQuery,
  useAddAttendanceMutation,
  useCorrectAttendanceMutation,
} = attendanceApi
