// Leave requests (backend: routes/leave.routes.js).
// Flow: pending → approved / rejected (reviewer), or pending → cancelled (owner).
// Every change to a request also changes leave balances, so 'LeaveBalance' is
// refreshed after submit, cancel and review.
// A cancel or a decision also changes the request's AI Monitor case, so
// 'MonitorCase' is refreshed after those two as well.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const leaveApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/leaves?page&limit&status&employeeId&from&to&sort (leave:view, scoped)
    listLeaves: build.query({
      query: (params) => '/leaves' + toQueryString(params),
      transformResponse: listResult,
      providesTags: [{ type: 'Leave', id: 'LIST' }],
    }),

    // GET /api/leaves/balances?employeeId&year (leave:view, scoped)
    // → { employee, year, balances: [{ code, name, isPaid, allowanceRule, allowanceDays,
    //     approvedDays, pendingDays, remainingDays }] }
    // Employees always get their own balance (the backend ignores employeeId for them).
    getLeaveBalances: build.query({
      query: (params) => '/leaves/balances' + toQueryString(params),
      transformResponse: (response) => response.data,
      providesTags: ['LeaveBalance'],
    }),

    // POST /api/leaves { leaveType, startDate, endDate, reason } (leave:request)
    submitLeave: build.mutation({
      query: (body) => ({ url: '/leaves', method: 'POST', body: body }),
      transformResponse: (response) => response.data.leave,
      invalidatesTags: ['Leave', 'LeaveBalance', 'Dashboard'],
    }),

    // PATCH /api/leaves/:id/cancel (leave:request, own pending request)
    cancelLeave: build.mutation({
      query: (id) => ({ url: '/leaves/' + id + '/cancel', method: 'PATCH' }),
      transformResponse: (response) => response.data.leave,
      invalidatesTags: ['Leave', 'LeaveBalance', 'Dashboard', 'MonitorCase'],
    }),

    // PATCH /api/leaves/:id/review { decision, note, excess? } (leave:approve)
    // excess: only when approving sick leave above the balance, see LeaveDetailsDialog.
    reviewLeave: build.mutation({
      query: ({ id, decision, note, excess }) => ({ url: '/leaves/' + id + '/review', method: 'PATCH', body: { decision: decision, note: note, excess: excess } }),
      transformResponse: (response) => response.data.leave,
      invalidatesTags: ['Leave', 'LeaveBalance', 'Dashboard', 'MonitorCase'],
    }),

    // Supporting documents (own pending request, at most 2). The body is the file
    // itself, with its type as Content-Type; its name goes in the address.
    // POST /api/leaves/:id/documents?fileName=
    addLeaveDocument: build.mutation({
      query: ({ leaveId, file }) => ({
        url: '/leaves/' + leaveId + '/documents?fileName=' + encodeURIComponent(file.name),
        method: 'POST',
        body: file,
        headers: { 'Content-Type': file.type },
      }),
      transformResponse: (response) => response.data.leave,
      invalidatesTags: ['Leave'],
    }),

    // PUT /api/leaves/:id/documents/:documentId?fileName= (replace one document)
    replaceLeaveDocument: build.mutation({
      query: ({ leaveId, documentId, file }) => ({
        url: '/leaves/' + leaveId + '/documents/' + documentId + '?fileName=' + encodeURIComponent(file.name),
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      }),
      transformResponse: (response) => response.data.leave,
      invalidatesTags: ['Leave'],
    }),
  }),
})

export const {
  useListLeavesQuery,
  useGetLeaveBalancesQuery,
  useSubmitLeaveMutation,
  useCancelLeaveMutation,
  useReviewLeaveMutation,
  useAddLeaveDocumentMutation,
  useReplaceLeaveDocumentMutation,
} = leaveApi
