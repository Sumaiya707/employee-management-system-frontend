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
async function baseQueryWithSession(args, api, extraOptions) {
  const result = await rawBaseQuery(args, api, extraOptions)
  const error = result.error

  if (error && !SESSION_ENDPOINTS.includes(api.endpoint)) {
    if (error.status === 401) {
      // Ends the session and clears cached data after an unauthorized request.
      const message = (error.data && error.data.message) || 'Your session has ended. Please log in again.'
      api.dispatch(sessionEnded(message))
      api.dispatch(baseApi.util.resetApiState())
    } else if (error.status === 403 && error.data && error.data.data && error.data.data.errors && error.data.data.errors.mustChangePassword) {
      // Redirects users who must change their password before continuing.
      api.dispatch(passwordChangeRequired())
    }
  }

  return result
}

// Creates the central RTK Query API and its shared cache.
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithSession,
  tagTypes: ['Session', 'Dashboard', 'Profile', 'Employee', 'Attendance', 'Leave', 'User', 'Role', 'Permission', 'Department', 'Designation', 'LeaveType', 'WorkCalendar', 'LeaveBalance', 'Shift', 'Roster', 'EmployeeDocument', 'Notification', 'Task'],
  refetchOnMountOrArgChange: 30,
  endpoints: () => ({}),
})

// Converts filter and pagination parameters into a URL query string.
export function toQueryString(params) {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }

  const text = search.toString()
  return text ? '?' + text : ''
}

// Separates list data from pagination information with default values.
export function listResult(response) {
  return {
    items: response.data || [],
    meta: response.meta || { page: 1, limit: 10, total: 0, totalPages: 0 },
  }
}