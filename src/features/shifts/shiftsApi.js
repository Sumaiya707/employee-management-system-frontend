// Regular shifts and the shift roster (backend: routes/shift.routes.js).
//   shifts:view   -> list shifts (HR, Super Admin)
//   shifts:manage -> create, edit, activate/deactivate shifts, and assign / edit /
//                    delete roster entries (HR, Super Admin)
//   roster:view   -> list roster entries (HR / Super Admin see everyone,
//                    an Employee only their own)
// Shifts are never deleted, only deactivated.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const shiftsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/shifts?page&limit&search&status
    listShifts: build.query({
      query: (params) => '/shifts' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['Shift'],
    }),

    // POST /api/shifts { name, startTime, endTime, workingDays, graceMinutes }
    createShift: build.mutation({
      query: (body) => ({ url: '/shifts', method: 'POST', body: body }),
      transformResponse: (response) => response.data.shift,
      invalidatesTags: ['Shift'],
    }),

    // PATCH /api/shifts/:id (only the changes). The roster shows shift names too.
    updateShift: build.mutation({
      query: ({ id, changes }) => ({ url: '/shifts/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.shift,
      invalidatesTags: ['Shift', 'Roster', 'Dashboard'],
    }),

    // PATCH /api/shifts/:id/status { isActive }
    setShiftStatus: build.mutation({
      query: ({ id, isActive }) => ({ url: '/shifts/' + id + '/status', method: 'PATCH', body: { isActive: isActive } }),
      transformResponse: (response) => response.data.shift,
      invalidatesTags: ['Shift', 'Roster'],
    }),

    // GET /api/shifts/roster?page&limit&employeeId&date
    listRoster: build.query({
      query: (params) => '/shifts/roster' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['Roster'],
    }),

    // POST /api/shifts/roster { employeeId, shiftId, startDate, endDate }
    // The shift list shows how many entries use each shift, so it is refreshed too.
    createRosterEntry: build.mutation({
      query: (body) => ({ url: '/shifts/roster', method: 'POST', body: body }),
      transformResponse: (response) => response.data.entry,
      invalidatesTags: ['Roster', 'Shift', 'Dashboard'],
    }),

    // PATCH /api/shifts/roster/:id { shiftId?, startDate?, endDate? } (only the changes)
    updateRosterEntry: build.mutation({
      query: ({ id, changes }) => ({ url: '/shifts/roster/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.entry,
      invalidatesTags: ['Roster', 'Shift', 'Dashboard'],
    }),

    // DELETE /api/shifts/roster/:id (future entries only)
    deleteRosterEntry: build.mutation({
      query: (id) => ({ url: '/shifts/roster/' + id, method: 'DELETE' }),
      invalidatesTags: ['Roster', 'Shift', 'Dashboard'],
    }),
  }),
})

export const {
  useListShiftsQuery,
  useCreateShiftMutation,
  useUpdateShiftMutation,
  useSetShiftStatusMutation,
  useListRosterQuery,
  useCreateRosterEntryMutation,
  useUpdateRosterEntryMutation,
  useDeleteRosterEntryMutation,
} = shiftsApi
