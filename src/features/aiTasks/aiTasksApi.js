// AI Tasks (backend: routes/aiTasks.routes.js and routes/attendanceCorrection.routes.js).
//
// "prepare" calls only return a DRAFT for the preview; nothing is saved. The
// user confirms, and only then a "send" call does the real work. The backend
// checks the permissions and the records again at that moment.
import { baseApi } from '@/api/baseApi'

// The AI can take a while (up to two Gemini requests of 20 seconds each).
const AI_TIMEOUT_MS = 60000

export const aiTasksApi = baseApi
  // Cache labels used only here (added without changing baseApi.js).
  .enhanceEndpoints({ addTagTypes: ['MyCorrections', 'PendingCorrections', 'FollowUps'] })
  .injectEndpoints({
    endpoints: (build) => ({
      // ---- Workflow 1: Fix my attendance ----

      // GET /api/attendance-corrections/mine -> { problems, requests }
      getMyCorrections: build.query({
        query: () => '/attendance-corrections/mine',
        transformResponse: (response) => response.data,
        providesTags: ['MyCorrections'],
      }),

      // POST /api/ai-tasks/corrections/prepare -> { draft } (nothing saved)
      prepareCorrection: build.mutation({
        query: (body) => ({ url: '/ai-tasks/corrections/prepare', method: 'POST', body: body, timeout: AI_TIMEOUT_MS }),
        transformResponse: (response) => response.data.draft,
      }),

      // POST /api/attendance-corrections -> sends the confirmed request to HR
      submitCorrection: build.mutation({
        query: (body) => ({ url: '/attendance-corrections', method: 'POST', body: body }),
        invalidatesTags: ['MyCorrections', 'PendingCorrections', 'FollowUps', 'MonitorCase'],
      }),

      // PATCH /api/attendance-corrections/:id/cancel
      cancelCorrection: build.mutation({
        query: (id) => ({ url: '/attendance-corrections/' + id + '/cancel', method: 'PATCH' }),
        invalidatesTags: ['MyCorrections', 'PendingCorrections', 'FollowUps', 'MonitorCase'],
      }),

      // GET /api/attendance-corrections/pending (HR)
      getPendingCorrections: build.query({
        query: () => '/attendance-corrections/pending',
        transformResponse: (response) => response.data.requests,
        providesTags: ['PendingCorrections'],
      }),

      // POST /api/attendance-corrections/:id/apply { note? } (HR)
      applyCorrection: build.mutation({
        query: ({ id, note }) => ({ url: '/attendance-corrections/' + id + '/apply', method: 'POST', body: note ? { note: note } : {} }),
        invalidatesTags: ['PendingCorrections', 'FollowUps', 'MyCorrections', 'Attendance', 'Dashboard', 'MonitorCase'],
      }),

      // POST /api/attendance-corrections/:id/reject { note } (HR)
      rejectCorrection: build.mutation({
        query: ({ id, note }) => ({ url: '/attendance-corrections/' + id + '/reject', method: 'POST', body: { note: note } }),
        invalidatesTags: ['PendingCorrections', 'MyCorrections', 'MonitorCase'],
      }),

      // ---- Workflow 2: Follow-up reminders ----

      // GET /api/ai-tasks/follow-ups -> { group, topics }
      getFollowUps: build.query({
        query: () => '/ai-tasks/follow-ups',
        transformResponse: (response) => response.data,
        providesTags: ['FollowUps'],
      }),

      // POST /api/ai-tasks/reminders/prepare { topic } -> { draft } (nothing sent)
      prepareReminder: build.mutation({
        query: (topic) => ({ url: '/ai-tasks/reminders/prepare', method: 'POST', body: { topic: topic }, timeout: AI_TIMEOUT_MS }),
        transformResponse: (response) => response.data.draft,
      }),

      // POST /api/ai-tasks/reminders { topic, employeeIds, title, text } -> { sent, skipped }
      sendReminders: build.mutation({
        query: (body) => ({ url: '/ai-tasks/reminders', method: 'POST', body: body }),
        transformResponse: (response) => response.data,
        invalidatesTags: ['FollowUps'],
      }),
    }),
  })

export const {
  useGetMyCorrectionsQuery,
  usePrepareCorrectionMutation,
  useSubmitCorrectionMutation,
  useCancelCorrectionMutation,
  useGetPendingCorrectionsQuery,
  useApplyCorrectionMutation,
  useRejectCorrectionMutation,
  useGetFollowUpsQuery,
  usePrepareReminderMutation,
  useSendRemindersMutation,
} = aiTasksApi
