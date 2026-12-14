// Employee records and their linked Employee login accounts
// (backend: routes/employee.routes.js). Creating an employee also creates the
// login account in the same transaction (rule E1).
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const employeesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/employees?page&limit&search&employmentStatus&departmentId&sort
    listEmployees: build.query({
      query: (params) => '/employees' + toQueryString(params),
      transformResponse: listResult,
      providesTags: (result) => [{ type: 'Employee', id: 'LIST' }, ...(result ? result.items.map((item) => ({ type: 'Employee', id: item.id })) : [])],
    }),

    getEmployee: build.query({
      query: (id) => '/employees/' + id,
      transformResponse: (response) => response.data.employee,
      providesTags: (result, error, id) => [{ type: 'Employee', id: id }],
    }),

    createEmployee: build.mutation({
      query: (body) => ({ url: '/employees', method: 'POST', body: body }),
      transformResponse: (response) => response.data.employee,
      invalidatesTags: [{ type: 'Employee', id: 'LIST' }, 'Dashboard'],
    }),

    // PATCH /api/employees/:id — send only the changed fields.
    // 'Department' too: when a department head moves to another department, gets
    // another login role or stops being active, the backend removes them as head.
    updateEmployee: build.mutation({
      query: ({ id, changes }) => ({ url: '/employees/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.employee,
      invalidatesTags: (result, error, { id }) => [{ type: 'Employee', id: id }, { type: 'Employee', id: 'LIST' }, 'Dashboard', 'Department'],
    }),

    // PATCH /api/employees/:id/password { newPassword, confirmPassword }
    resetEmployeePassword: build.mutation({
      query: ({ id, newPassword, confirmPassword }) => ({
        url: '/employees/' + id + '/password',
        method: 'PATCH',
        body: { newPassword: newPassword, confirmPassword: confirmPassword },
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Employee', id: id }],
    }),

    // ---- Employee documents (CV, certificates, employment documents) ----
    // HR and Super Admin: any employee; Employees: their own record (the backend decides).

    // GET /api/employees/:id/documents -> the list (without the files)
    listEmployeeDocuments: build.query({
      query: (employeeId) => '/employees/' + employeeId + '/documents',
      transformResponse: (response) => response.data.documents,
      providesTags: (result, error, employeeId) => [{ type: 'EmployeeDocument', id: employeeId }],
    }),

    // POST /api/employees/:id/documents?category=&fileName= — the body is the file itself.
    uploadEmployeeDocument: build.mutation({
      query: ({ employeeId, category, file }) => ({
        url: '/employees/' + employeeId + '/documents?category=' + category + '&fileName=' + encodeURIComponent(file.name),
        method: 'POST',
        body: file,
        headers: { 'Content-Type': file.type },
      }),
      invalidatesTags: (result, error, { employeeId }) => [{ type: 'EmployeeDocument', id: employeeId }],
    }),

    // DELETE /api/employees/:id/documents/:documentId (HR and Super Admin only)
    deleteEmployeeDocument: build.mutation({
      query: ({ employeeId, documentId }) => ({ url: '/employees/' + employeeId + '/documents/' + documentId, method: 'DELETE' }),
      invalidatesTags: (result, error, { employeeId }) => [{ type: 'EmployeeDocument', id: employeeId }],
    }),
  }),
})

export const {
  useListEmployeesQuery,
  useGetEmployeeQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useResetEmployeePasswordMutation,
  useListEmployeeDocumentsQuery,
  useUploadEmployeeDocumentMutation,
  useDeleteEmployeeDocumentMutation,
} = employeesApi
