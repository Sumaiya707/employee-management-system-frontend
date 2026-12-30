// Main purpose: Configures shared API requests and session handling.

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { passwordChangeRequired, sessionEnded } from '@/features/auth/sessionActions'

// Shared API configuration for all backend requests.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

// Configures the common settings for every API request.
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: 'include',
  timeout: 20000,
  prepareHeaders: (headers) => {
    // Requests JSON responses from the backend.
    headers.set('Accept', 'application/json')
    return headers
  },
})

// These authentication endpoints handle their own 401 responses.
const SESSION_ENDPOINTS = ['login', 'getMe', 'logout']

// Handles expired sessions and mandatory password changes.
async function baseQueryWithSession(args, api, extraOptions) {     // Checks backend responses and handles user sessions.
  const result = await rawBaseQuery(args, api, extraOptions)      // Sends the user's request to the backend and waits for its reply.
  const error = result.error                                     // Gets the error, if the backend returned one.

  if (error && !SESSION_ENDPOINTS.includes(api.endpoint)) {      // Skips automatic session handling for login, getMe and logout.
    if (error.status === 401) {                                 // Checks if the user's login session has expired.
      // Ends the session and clears cached data after an unauthorized request.
      const message = (error.data && error.data.message) || 'Your session has ended. Please log in again.'  // Gets the error message or uses a default message.
      api.dispatch(sessionEnded(message))                 // Ends the user's current session.
      api.dispatch(baseApi.util.resetApiState())         // Clears previously cached API data.
    } else if (error.status === 403 && error.data && error.data.data && error.data.data.errors && error.data.data.errors.mustChangePassword) {
      // Redirects users who must change their password before continuing.
      api.dispatch(passwordChangeRequired())           // Requires the user to change their password.
    }
  }
  return result
}

// Creates the central RTK Query API and its shared cache.
export const baseApi = createApi({               //Central API System তৈরি করে, যার নাম baseApi
  reducerPath: 'api',                          //Redux Store-এর মধ্যে API-এর তথ্য কোথায় রাখা হবে, সেই নাম ঠিক করে।
  baseQuery: baseQueryWithSession,          // Sends every endpoint request through session handling.
  tagTypes: ['Session', 'Dashboard', 'Profile', 'Employee', 'Attendance', 'Leave', 'User', 'Role', 'Permission', 'Department', 'Designation', 'LeaveType', 'WorkCalendar', 'LeaveBalance', 'Shift', 'Roster', 'EmployeeDocument', 'Notification', 'Task'],
  refetchOnMountOrArgChange: 30,
  endpoints: () => ({}),
})

// Converts filter and pagination parameters into a URL query string.
export function toQueryString(params) {   //Converts search and pagination parameters into a URL query string.
  const search = new URLSearchParams()   

  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }

  const text = search.toString()
  return text ? '?' + text : ''
}

// Organizes employee list data and pagination details.
export function listResult(response) {
  return {
    items: response.data || [],          // Stores the employee list.
    meta: response.meta || { page: 1, limit: 10, total: 0, totalPages: 0 },
  }
}