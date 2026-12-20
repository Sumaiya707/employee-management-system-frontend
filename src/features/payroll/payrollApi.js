// Monthly payroll (backend: routes/payroll.routes.js).
//   myPayslips            → everyone with an employee record: their OWN payslips only
//   runs and lines        → payroll:view / payroll:manage (HR and Super Admin)
//   approve and return    → Super Admin only
// The backend checks every rule again, so hiding a button is never the only protection.
import { baseApi } from '@/api/baseApi'

// After any change, every payroll page is loaded again ('Payroll' tag).
export const payrollApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMyPayslips: build.query({
      query: () => '/payroll/my-payslips',
      transformResponse: (response) => response.data.payslips,
      providesTags: ['Payroll'],
    }),

    listPayrollRuns: build.query({
      query: () => '/payroll/runs',
      transformResponse: (response) => response.data.runs,
      providesTags: ['Payroll'],
    }),

    getPayrollRun: build.query({
      query: (runId) => '/payroll/runs/' + runId,
      transformResponse: (response) => response.data.run,
      providesTags: ['Payroll'],
    }),

    // One person in a run, with every day, decision and adjustment.
    getPayrollLine: build.query({
      query: ({ runId, lineId }) => '/payroll/runs/' + runId + '/lines/' + lineId,
      transformResponse: (response) => response.data.line,
      providesTags: ['Payroll'],
    }),

    // One employee's line in every payroll of the last 12 payroll months, newest first:
    // [{ runId, status, line }]. The backend has no address for this, so the payrolls
    // are asked one after the other. It answers only the payrolls this user may see.
    getPayrollHistory: build.query({
      queryFn: async (employeeId, api, extraOptions, baseQuery) => {
        const runsResult = await baseQuery('/payroll/runs')
        if (runsResult.error) {
          return { error: runsResult.error }
        }
        const runs = runsResult.data.data.runs
        const history = []
        if (runs.length === 0) {
          return { data: history }
        }
        // The same month one year before the newest payroll, e.g. "2026-11" → "2025-11".
        const newestMonth = runs[0].month
        const yearAgo = Number(newestMonth.slice(0, 4)) - 1 + newestMonth.slice(4)

        for (const run of runs) {
          if (run.month > yearAgo) {
            const result = await baseQuery('/payroll/runs/' + run.id)
            if (result.error) {
              return { error: result.error }
            }
            const line = result.data.data.run.lines.find((item) => item.employeeId === employeeId)
            if (line) {
              history.push({ runId: run.id, status: run.status, line: line })
            }
          }
        }
        return { data: history }
      },
      providesTags: ['Payroll'],
    }),

    // body: { month: "2026-11", group: "staff" | "hr" }
    createPayrollRun: build.mutation({
      query: (body) => ({ url: '/payroll/runs', method: 'POST', body: body }),
      transformResponse: (response) => response.data.run,
      invalidatesTags: ['Payroll'],
    }),

    // action: "recalculate" | "submit" | "return" | "approve"
    // body: { note } for return, { version } for approve
    changePayrollRun: build.mutation({
      query: ({ runId, action, body }) => ({ url: '/payroll/runs/' + runId + '/' + action, method: 'POST', body: body }),
      transformResponse: (response) => response.data.run,
      // Show the returned run at once, so the page never shows the old status and buttons.
      async onQueryStarted({ runId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(payrollApi.util.updateQueryData('getPayrollRun', runId, () => data))
        } catch {
          // The page shows the error itself.
        }
      },
      // Also after an error: submitting calculates again before it is refused.
      invalidatesTags: ['Payroll', 'Notification'],
    }),

    // body: { dates, decision: "paid" | "deduct", reason }
    reviewPayrollDays: build.mutation({
      query: ({ runId, lineId, body }) => ({ url: '/payroll/runs/' + runId + '/lines/' + lineId + '/day-reviews', method: 'POST', body: body }),
      invalidatesTags: ['Payroll'],
    }),

    // body: { type: "addition" | "deduction", amount, reason }
    addPayrollAdjustment: build.mutation({
      query: ({ runId, lineId, body }) => ({ url: '/payroll/runs/' + runId + '/lines/' + lineId + '/adjustments', method: 'POST', body: body }),
      invalidatesTags: ['Payroll'],
    }),

    removePayrollAdjustment: build.mutation({
      query: ({ runId, lineId, adjustmentId, reason }) => ({
        url: '/payroll/runs/' + runId + '/lines/' + lineId + '/adjustments/' + adjustmentId + '/remove',
        method: 'POST',
        body: { reason: reason },
      }),
      invalidatesTags: ['Payroll'],
    }),

    // body: { paidOn, method, note, people: [{ lineId, reference }] }
    recordPayments: build.mutation({
      query: ({ runId, body }) => ({ url: '/payroll/runs/' + runId + '/payments', method: 'POST', body: body }),
      invalidatesTags: ['Payroll'],
    }),

    // Super Admin only
    cancelPayment: build.mutation({
      query: ({ runId, paymentId, reason }) => ({
        url: '/payroll/runs/' + runId + '/payments/' + paymentId + '/cancel',
        method: 'POST',
        body: { reason: reason },
      }),
      invalidatesTags: ['Payroll'],
    }),
  }),
})

export const {
  useGetMyPayslipsQuery,
  useListPayrollRunsQuery,
  useGetPayrollRunQuery,
  useGetPayrollLineQuery,
  useGetPayrollHistoryQuery,
  useCreatePayrollRunMutation,
  useChangePayrollRunMutation,
  useReviewPayrollDaysMutation,
  useAddPayrollAdjustmentMutation,
  useRemovePayrollAdjustmentMutation,
  useRecordPaymentsMutation,
  useCancelPaymentMutation,
} = payrollApi
