// Salary records, Payroll Phase 1 (backend: routes/salary.routes.js).
//   getMySalary        → everyone with an employee record: their OWN salary only
//   listSalaries, getEmployeeSalary → payroll:view (HR and Super Admin)
//   addSalaryRecord    → payroll:manage (HR and Super Admin)
// The backend checks every rule again (HR never reaches HR staff salaries), so
// hiding a button here is never the only protection.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const salariesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/salaries/me → { employee, currentMonth, currentSalary, history }
    getMySalary: build.query({
      query: () => '/salaries/me',
      transformResponse: (response) => response.data,
      providesTags: ['Salary'],
    }),

    // GET /api/salaries?page&limit&search → rows of { employee, currentSalary }
    listSalaries: build.query({
      query: (params) => '/salaries' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['Salary'],
    }),

    // GET /api/salaries/:employeeId → { employee, currentMonth, currentSalary, history }
    getEmployeeSalary: build.query({
      query: (employeeId) => '/salaries/' + employeeId,
      transformResponse: (response) => response.data,
      providesTags: ['Salary'],
    }),

    // POST /api/salaries/:employeeId: a new salary or a correction.
    // After saving, every salary list and page is loaded again ('Salary' tag).
    addSalaryRecord: build.mutation({
      query: ({ employeeId, body }) => ({ url: '/salaries/' + employeeId, method: 'POST', body: body }),
      transformResponse: (response) => response.data,
      invalidatesTags: ['Salary'],
    }),
  }),
})

export const { useGetMySalaryQuery, useListSalariesQuery, useGetEmployeeSalaryQuery, useAddSalaryRecordMutation } = salariesApi
