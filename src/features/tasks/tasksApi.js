// Main purpose: Defines all API queries and mutations for task management.
// Task Management (backend: routes/task.routes.js).
// Stages: Assigned → Pending → Ongoing → In Review → Completed
//   the assigned employee moves it forward (Pending may be skipped)
//   a manager: Completed (from In Review) or back to Assigned (with a reason)
//   In Review → Ongoing                 (a manager returns it for changes)
//   any open stage → Cancelled          (a manager, with a reason)
// The backend decides who may do what; it also sends allowedActions with each
// task, so the page only shows the buttons the user may really use.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

// Task API endpoints shared by the task pages.
export const tasksApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/tasks?view&status&priority&deadline&employeeId&departmentId&search&page&limit
    // status: a stage, "cancelled", "open", or "returned" (Ongoing tasks sent back for changes)
    listTasks: build.query({
      query: (params) => '/tasks' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['Task'],
    }),

    // GET /api/tasks/summary?view&employeeId&departmentId → the numbers for the summary cards
    getTaskSummary: build.query({
      query: (params) => '/tasks/summary' + toQueryString(params),
      transformResponse: (response) => response.data.summary,
      providesTags: ['Task'],
    }),

    // GET /api/tasks/assignees → the people this manager may give a task to
    listTaskAssignees: build.query({
      query: () => '/tasks/assignees',
      transformResponse: (response) => response.data.employees,
    }),

    // GET /api/tasks/:id → one task with comments, history and allowedActions
    getTask: build.query({
      query: (id) => '/tasks/' + id,
      transformResponse: (response) => response.data.task,
      providesTags: ['Task'],
    }),

    // POST /api/tasks { title, description, assignedTo, priority, startDate, dueDate, notes }
    createTask: build.mutation({
      query: (body) => ({ url: '/tasks', method: 'POST', body: body }),
      transformResponse: (response) => response.data.task,
      invalidatesTags: ['Task'],
    }),

    // PATCH /api/tasks/:id (only the changed fields; a new assignedTo reassigns the task)
    updateTask: build.mutation({
      query: ({ id, body }) => ({ url: '/tasks/' + id, method: 'PATCH', body: body }),
      transformResponse: (response) => response.data.task,
      invalidatesTags: ['Task'],
    }),

    // PATCH /api/tasks/:id/status { status, note, fileIds }: the stage dropdown.
    // status = a stage from allowedActions.stages; the note is required except for
    // Completed; fileIds (the employee's uploaded files to attach) only for the employee.
    // The files themselves are uploaded in pieces by taskFileUpload.js.
    setTaskStatus: build.mutation({
      query: ({ id, body }) => ({ url: '/tasks/' + id + '/status', method: 'PATCH', body: body }),
      transformResponse: (response) => response.data.task,
      invalidatesTags: ['Task'],
    }),

    // PATCH /api/tasks/:id/<action>, action = return | cancel, body { reason }
    changeTaskStatus: build.mutation({
      query: ({ id, action, body }) => ({ url: '/tasks/' + id + '/' + action, method: 'PATCH', body: body }),
      transformResponse: (response) => response.data.task,
      invalidatesTags: ['Task'],
    }),

    // GET /api/tasks/storage-usage (Super Admin and HR) → how full the file storage is
    getTaskStorageUsage: build.query({
      query: () => '/tasks/storage-usage',
      transformResponse: (response) => response.data.usage,
      providesTags: ['Task'],
    }),

    // POST /api/tasks/:id/comments { text }
    addTaskComment: build.mutation({
      query: ({ id, text }) => ({ url: '/tasks/' + id + '/comments', method: 'POST', body: { text: text } }),
      transformResponse: (response) => response.data.task,
      invalidatesTags: ['Task'],
    }),
  }),
})

// React hooks generated for each task endpoint.
export const {
  useListTasksQuery,
  useGetTaskSummaryQuery,
  useListTaskAssigneesQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useSetTaskStatusMutation,
  useChangeTaskStatusMutation,
  useAddTaskCommentMutation,
  useGetTaskStorageUsageQuery,
} = tasksApi
