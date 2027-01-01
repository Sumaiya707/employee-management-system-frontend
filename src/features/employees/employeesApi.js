
// ********** EMPLOYEE API: Employee-related সব API request এখানে define করা হয়েছে **********
// Employee Records, Employee Profile, Login Account এবং Employee Documents-এর
// frontend থেকে backend-এর সাথে communication এই file-এর মাধ্যমে হয়।
//
// Backend route file: routes/employee.routes.js
//
// Rule E1: নতুন Employee create হলে তার linked login account-ও
// একই database transaction-এর মধ্যে create হয়।

// ********** IMPORT: API তৈরির জন্য প্রয়োজনীয় helper আনা হয়েছে **********
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const employeesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({

    // ********** 1. EMPLOYEE LIST: সব Employee-এর list আনার API **********
    // Method: GET
    // URL: /api/employees
    // Query parameters: page, limit, search, employmentStatus, departmentId, sort
    //
    // params-এর মধ্যে page, search, filter ইত্যাদি পাঠানো হয়।
    // toQueryString(params) এগুলোকে URL query string-এ convert করে।
    //
    // transformResponse: backend থেকে আসা response-কে listResult দিয়ে
    // frontend-এর ব্যবহারের উপযোগী list format-এ convert করে।
    //
    // providesTags: এই Employee list-কে cache হিসেবে identify করে।
    // LIST tag দিয়ে পুরো list এবং item.id দিয়ে প্রতিটি Employee-কে
    // আলাদাভাবে identify করা হয়।

    listEmployees: build.query({
      query: (params) => '/employees' + toQueryString(params),
      transformResponse: listResult,
      providesTags: (result) => [
        { type: 'Employee', id: 'LIST' },
        ...(result
          ? result.items.map((item) => ({
              type: 'Employee',
              id: item.id,
            }))
          : []),
      ],
    }),

    // ********** 2. SINGLE EMPLOYEE: নির্দিষ্ট একজন Employee-এর details আনা **********
    // Method: GET
    // URL: /api/employees/:id
    //
    // id দিয়ে কোন Employee-এর তথ্য লাগবে তা identify করা হয়।
    // Backend response থেকে শুধু employee object নেওয়া হচ্ছে।
    //
    // providesTags: এই নির্দিষ্ট Employee-এর cache-কে তার id দিয়ে identify করে।

    getEmployee: build.query({
      query: (id) => '/employees/' + id,
      transformResponse: (response) => response.data.employee,
      providesTags: (result, error, id) => [
        { type: 'Employee', id: id },
      ],
    }),

    // ********** 3. CREATE EMPLOYEE: নতুন Employee তৈরি করা **********
    // Method: POST
    // URL: /api/employees
    //
    // body-এর মধ্যে নতুন Employee-এর form data পাঠানো হয়।
    // Backend Employee record এবং তার linked login account create করে।
    //
    // transformResponse: response থেকে তৈরি হওয়া Employee object নেওয়া হয়।
    //
    // invalidatesTags: নতুন Employee তৈরি হলে পুরোনো Employee list
    // এবং Dashboard cache stale হয়ে যায়।
    // তাই RTK Query প্রয়োজন অনুযায়ী আবার data fetch করে।

    createEmployee: build.mutation({
      query: (body) => ({
        url: '/employees',
        method: 'POST',
        body: body,
      }),
      transformResponse: (response) => response.data.employee,
      invalidatesTags: [
        { type: 'Employee', id: 'LIST' },
        'Dashboard',
      ],
    }),

    // ********** 4. UPDATE EMPLOYEE: আগের Employee-এর তথ্য update করা **********
    // Method: PATCH
    // URL: /api/employees/:id
    //
    // এখানে id দিয়ে Employee identify করা হয়।
    // changes-এর মধ্যে শুধু যেসব field পরিবর্তন হয়েছে সেগুলো পাঠানো হয়।
    // পুরো Employee form আবার পাঠানোর প্রয়োজন হয় না।
    //
    // invalidatesTags:
    // Employee id: নির্দিষ্ট Employee-এর cache refresh করার জন্য।
    // Employee LIST: Employee list-এর updated information দেখানোর জন্য।
    // Dashboard: Dashboard-এর related data refresh করার জন্য।
    // Department: Department Head-এর তথ্য বা assignment পরিবর্তন হলে
    // Department-related cache refresh করার জন্য।

    updateEmployee: build.mutation({
      query: ({ id, changes }) => ({
        url: '/employees/' + id,
        method: 'PATCH',
        body: changes,
      }),
      transformResponse: (response) => response.data.employee,
      invalidatesTags: (result, error, { id }) => [
        { type: 'Employee', id: id },
        { type: 'Employee', id: 'LIST' },
        'Dashboard',
        'Department',
      ],
    }),

    // ********** 5. RESET PASSWORD: Employee-এর login password পরিবর্তন **********
    // Method: PATCH
    // URL: /api/employees/:id/password
    //
    // id দিয়ে কোন Employee-এর password reset হবে তা identify করা হয়।
    // newPassword: নতুন password।
    // confirmPassword: নতুন password আবার লিখে confirmation দেওয়া হয়।
    //
    // Backend password validation এবং update-এর কাজ করে।
    // invalidatesTags দিয়ে ওই Employee-এর cache refresh করা হয়।

    resetEmployeePassword: build.mutation({
      query: ({ id, newPassword, confirmPassword }) => ({
        url: '/employees/' + id + '/password',
        method: 'PATCH',
        body: {
          newPassword: newPassword,
          confirmPassword: confirmPassword,
        },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Employee', id: id },
      ],
    }),

    // ********** EMPLOYEE DOCUMENTS: Employee-এর documents handle করার API **********
    // Documents-এর উদাহরণ: CV, Education Certificate, Training Certificate,
    // Employment Documents ইত্যাদি।
    //
    // Permission backend check করে:
    // HR এবং Super Admin: যেকোনো Employee-এর documents access করতে পারে।
    // Employee: নিজের documents access করতে পারে।
    // Document delete: শুধু HR এবং Super Admin করতে পারে।

    // ********** 6. LIST DOCUMENTS: Employee-এর document list আনা **********
    // Method: GET
    // URL: /api/employees/:id/documents
    //
    // employeeId দিয়ে কোন Employee-এর documents লাগবে তা identify করা হয়।
    // এখানে document-এর information আসে, actual file content নয়।
    //
    // transformResponse: response থেকে documents array নেওয়া হয়।
    // providesTags: EmployeeDocument এবং employeeId দিয়ে
    // এই document list-এর cache identify করা হয়।

    listEmployeeDocuments: build.query({
      query: (employeeId) => '/employees/' + employeeId + '/documents',
      transformResponse: (response) => response.data.documents,
      providesTags: (result, error, employeeId) => [
        { type: 'EmployeeDocument', id: employeeId },
      ],
    }),

    // ********** 7. UPLOAD DOCUMENT: Employee-এর document upload করা **********
    // Method: POST
    // URL: /api/employees/:id/documents?category=&fileName=
    //
    // employeeId: কোন Employee-এর document upload হবে।
    // category: document-এর category, যেমন CV বা Education।
    // file: user যে actual file select করেছে।
    //
    // file.name দিয়ে original filename নেওয়া হয়।
    // encodeURIComponent() filename-কে URL-এর জন্য safe format-এ convert করে।
    //
    // body: এখানে JSON object নয়, সরাসরি actual file পাঠানো হচ্ছে।
    // Content-Type: file.type দিয়ে file-এর MIME type পাঠানো হয়।
    //
    // invalidatesTags: upload সফল হলে ওই Employee-এর document list
    // আবার fetch হয়, ফলে নতুন document list-এ দেখা যায়।

    uploadEmployeeDocument: build.mutation({
      query: ({ employeeId, category, file }) => ({
        url:
          '/employees/' +
          employeeId +
          '/documents?category=' +
          category +
          '&fileName=' +
          encodeURIComponent(file.name),
        method: 'POST',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      }),
      invalidatesTags: (result, error, { employeeId }) => [
        { type: 'EmployeeDocument', id: employeeId },
      ],
    }),

    // ********** 8. DELETE DOCUMENT: Employee-এর document delete করা **********
    // Method: DELETE
    // URL: /api/employees/:id/documents/:documentId
    //
    // employeeId: কোন Employee-এর document delete হবে।
    // documentId: ওই Employee-এর কোন নির্দিষ্ট document delete হবে।
    //
    // Backend permission check করে document delete করে।
    // invalidatesTags: delete সফল হলে ওই Employee-এর document list
    // আবার fetch হয়, ফলে deleted document list থেকে চলে যায়।

    deleteEmployeeDocument: build.mutation({
      query: ({ employeeId, documentId }) => ({
        url:
          '/employees/' +
          employeeId +
          '/documents/' +
          documentId,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { employeeId }) => [
        { type: 'EmployeeDocument', id: employeeId },
      ],
    }),
  }),
})

// ********** EXPORT HOOKS: React component-এ API ব্যবহার করার জন্য hooks export **********
//
// Query hooks: server থেকে data আনার জন্য ব্যবহার হয়।
// Mutation hooks: server-এ data create, update, delete করার জন্য ব্যবহার হয়।
//
// React component-এ এই hooks import করে API call করা হয়।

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
