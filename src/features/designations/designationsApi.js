// Designations (backend: routes/designation.routes.js).
// designations:view lists and views them; designations:manage (Super Admin and HR)
// creates, edits, activates/deactivates and deletes them.
// An ordinary designation belongs to one department (designation.department);
// a company-level one has none (department null, isCompanyLevel true).
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const designationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/designations?page&limit&search&status&departmentId&sort
    // departmentId: a department id, or 'company' for the company-level designations.
    listDesignations: build.query({
      query: (params) => '/designations' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['Designation'],
    }),

    // POST /api/designations { department, name, description } (department null = company level)
    createDesignation: build.mutation({
      query: (body) => ({ url: '/designations', method: 'POST', body: body }),
      transformResponse: (response) => response.data.designation,
      invalidatesTags: ['Designation'],
    }),

    // PATCH /api/designations/:id — department, name and/or description (only the changes).
    // The department cannot change while employees have the designation.
    // Employees show the designation name, so their cached data is refreshed too.
    updateDesignation: build.mutation({
      query: ({ id, changes }) => ({ url: '/designations/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.designation,
      invalidatesTags: ['Designation', 'Employee', 'Profile'],
    }),

    // PATCH /api/designations/:id/status { isActive }
    setDesignationStatus: build.mutation({
      query: ({ id, isActive }) => ({ url: '/designations/' + id + '/status', method: 'PATCH', body: { isActive: isActive } }),
      transformResponse: (response) => response.data.designation,
      invalidatesTags: ['Designation', 'Employee', 'Profile'],
    }),

    // DELETE /api/designations/:id
    // Only works for a designation that no employee has; otherwise the backend
    // answers 409 with the reason. Its department's designation count changes too.
    deleteDesignation: build.mutation({
      query: (id) => ({ url: '/designations/' + id, method: 'DELETE' }),
      invalidatesTags: ['Designation'],
    }),
  }),
})

export const {
  useListDesignationsQuery,
  useCreateDesignationMutation,
  useUpdateDesignationMutation,
  useSetDesignationStatusMutation,
  useDeleteDesignationMutation,
} = designationsApi
