// Task Management (backend: routes/task.routes.js).
// Flow: Assigned → In Progress → Submitted → Completed
//       Submitted → Returned → In Progress → Submitted   (the manager asks for changes)
//       any open status → Cancelled                       (the manager, with a reason)
// The backend decides who may do what; it also sends allowedActions with each
// task, so the page only shows the buttons the user may really use.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const tasksApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/tasks?view&status&priority&deadline&employeeId&departmentId&search&page&limit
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

    // PATCH /api/tasks/:id/<action>, action = start | submit | complete | return | cancel
    // body: { note } for start and complete (optional); submit: { note (required), fileIds };
    // { reason } for return and cancel.
    changeTaskStatus: build.mutation({
      query: ({ id, action, body }) => ({ url: '/tasks/' + id + '/' + action, method: 'PATCH', body: body }),
      transformResponse: (response) => response.data.task,
      invalidatesTags: ['Task'],
    }),

    // PATCH /api/tasks/:id/progress { progress (0–100, steps of 10), note (required),
    //   confirmLower (true when the progress goes down), fileIds (uploaded files to attach) }
    // The files themselves are uploaded in pieces by taskFileUpload.js.
    updateTaskProgress: build.mutation({
      query: ({ id, body }) => ({ url: '/tasks/' + id + '/progress', method: 'PATCH', body: body }),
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

export const {
  useListTasksQuery,
  useGetTaskSummaryQuery,
  useListTaskAssigneesQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useChangeTaskStatusMutation,
  useUpdateTaskProgressMutation,
  useAddTaskCommentMutation,
  useGetTaskStorageUsageQuery,
} = tasksApi
