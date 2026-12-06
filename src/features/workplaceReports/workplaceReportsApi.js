// All backend requests for workplace reports (backend: routes/workplaceReport.routes.js).
//
//   Employee requests use /workplace-reports/mine...  (only their OWN reports)
//   HR requests use /workplace-reports...              (all reports)
// The backend checks the role on every request; the Super Admin gets 403.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const workplaceReportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // ---- Employee requests (My Reports) ----

    // Load reports belonging to the logged-in employee
    listMyReports: build.query({
      query: (params) => '/workplace-reports/mine' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['WorkplaceReport'],
    }),

    // Load one report of the logged-in employee
    getMyReport: build.query({
      query: (id) => '/workplace-reports/mine/' + id,
      transformResponse: (response) => response.data.report,
      providesTags: ['WorkplaceReport'],
    }),

    // Submit employee report details to the backend
    createReport: build.mutation({
      query: (body) => ({ url: '/workplace-reports', method: 'POST', body: body }),
      transformResponse: (response) => response.data.report,
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Save the employee's changes while status is New
    updateMyReport: build.mutation({
      query: ({ id, changes }) => ({ url: '/workplace-reports/mine/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.report,
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Delete the employee's own report while New
    deleteMyReport: build.mutation({
      query: (id) => ({ url: '/workplace-reports/mine/' + id, method: 'DELETE' }),
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Upload one attachment to the employee's report
    // The body is the file itself; its type is sent as Content-Type.
    uploadAttachment: build.mutation({
      query: ({ reportId, file }) => ({
        url: '/workplace-reports/mine/' + reportId + '/attachments?fileName=' + encodeURIComponent(file.name),
        method: 'POST',
        body: file,
        headers: { 'Content-Type': file.type },
      }),
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Remove one attachment while the report is New
    removeAttachment: build.mutation({
      query: ({ reportId, attachmentId }) => ({ url: '/workplace-reports/mine/' + reportId + '/attachments/' + attachmentId, method: 'DELETE' }),
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Send the employee's message to HR
    sendMyMessage: build.mutation({
      query: ({ id, text }) => ({ url: '/workplace-reports/mine/' + id + '/messages', method: 'POST', body: { text: text } }),
      invalidatesTags: ['WorkplaceReport'],
    }),

    // ---- HR requests (Workplace Reports) ----

    // Load all reports with HR's chosen filters
    listAllReports: build.query({
      query: (params) => '/workplace-reports' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['WorkplaceReport'],
    }),

    // Load one report for HR review
    getReportForHr: build.query({
      query: (id) => '/workplace-reports/' + id,
      transformResponse: (response) => response.data.report,
      providesTags: ['WorkplaceReport'],
    }),

    // Move the report to its next status
    changeReportStatus: build.mutation({
      query: ({ id, status }) => ({ url: '/workplace-reports/' + id + '/status', method: 'PATCH', body: { status: status } }),
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Change the report priority chosen by HR
    changeReportPriority: build.mutation({
      query: ({ id, priority }) => ({ url: '/workplace-reports/' + id + '/priority', method: 'PATCH', body: { priority: priority } }),
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Send HR's message to the reporting employee
    sendHrMessage: build.mutation({
      query: ({ id, text }) => ({ url: '/workplace-reports/' + id + '/messages', method: 'POST', body: { text: text } }),
      invalidatesTags: ['WorkplaceReport'],
    }),

    // Permanently delete a report as HR
    deleteReportAsHr: build.mutation({
      query: (id) => ({ url: '/workplace-reports/' + id, method: 'DELETE' }),
      invalidatesTags: ['WorkplaceReport'],
    }),
  }),
})

export const {
  useListMyReportsQuery,
  useGetMyReportQuery,
  useCreateReportMutation,
  useUpdateMyReportMutation,
  useDeleteMyReportMutation,
  useUploadAttachmentMutation,
  useRemoveAttachmentMutation,
  useSendMyMessageMutation,
  useListAllReportsQuery,
  useGetReportForHrQuery,
  useChangeReportStatusMutation,
  useChangeReportPriorityMutation,
  useSendHrMessageMutation,
  useDeleteReportAsHrMutation,
} = workplaceReportsApi
