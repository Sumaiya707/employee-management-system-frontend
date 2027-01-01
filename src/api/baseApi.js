
// ********** BASE API: সব API request-এর common configuration **********
// এই file frontend-এর সব API request-এর shared settings manage করে।
// API URL, backend-এর সাথে connection, session handling এবং caching
// এক জায়গায় configure করা হয়েছে।

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { passwordChangeRequired, sessionEnded } from '@/features/auth/sessionActions'

// ********** API BASE URL: Backend-এর API address **********
// Environment variable থেকে API URL নেয়।
// সেটি না থাকলে default হিসেবে '/api' ব্যবহার করে।
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'


// ********** COMMON REQUEST CONFIGURATION: সব API request-এর shared settings **********
// fetchBaseQuery দিয়ে backend-এ request পাঠানোর common configuration তৈরি করা হয়েছে।
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,       // সব request-এর base URL নির্ধারণ করে।
  credentials: 'include',      // Browser-এর সাথে authentication cookie পাঠায়।
  timeout: 20000,              // Response পেতে সর্বোচ্চ 20 seconds অপেক্ষা করে।
  prepareHeaders: (headers) => {
    // Backend থেকে JSON response চাওয়া হচ্ছে।
    headers.set('Accept', 'application/json')
    return headers
  },
})


// ********** SESSION ENDPOINTS: যেসব endpoint নিজেরাই 401 handle করে **********
// Login, getMe এবং logout-এর session error আলাদাভাবে handle করা হয়।
const SESSION_ENDPOINTS = ['login', 'getMe', 'logout']


// ********** SESSION HANDLING: API response অনুযায়ী user session manage করা **********
// Backend request পাঠানোর পর response check করে।
// Session expire হলে logout state এবং cache cleanup করে।
// Password change বাধ্যতামূলক হলে সেই action dispatch করে।
async function baseQueryWithSession(args, api, extraOptions) {
  // Backend-এ request পাঠিয়ে response-এর জন্য অপেক্ষা করে।
  const result = await rawBaseQuery(args, api, extraOptions)

  // Backend থেকে কোনো error এসেছে কি না check করে।
  const error = result.error

  // Login, getMe এবং logout ছাড়া অন্য endpoint-এর error handle করে।
  if (error && !SESSION_ENDPOINTS.includes(api.endpoint)) {

    // ********** 401 UNAUTHORIZED: User-এর session শেষ হলে **********
    // Backend 401 দিলে বুঝতে পারে user-এর valid login session নেই।
    if (error.status === 401) {

      // Backend-এর message নেয়; না থাকলে default message দেখায়।
      const message = (error.data && error.data.message) || 'Your session has ended. Please log in again.'

      // User-এর session শেষ হওয়ার action dispatch করে।
      api.dispatch(sessionEnded(message))

      // আগের API cache-এর data clear করে।
      api.dispatch(baseApi.util.resetApiState())

    // ********** 403 FORBIDDEN: Password change বাধ্যতামূলক হলে **********
    // Backend-এর response-এ mustChangePassword true থাকলে
    // user-কে password change করার action dispatch করে।
    } else if (error.status === 403 && error.data && error.data.data && error.data.data.errors && error.data.data.errors.mustChangePassword) {
      api.dispatch(passwordChangeRequired())
    }
  }

  // API request-এর original result return করে।
  return result
}


// ********** CENTRAL API: পুরো application-এর shared RTK Query API **********
// createApi দিয়ে central API system তৈরি করা হয়েছে।
// অন্যান্য feature এই baseApi-তে নিজেদের endpoints যুক্ত করতে পারে।
export const baseApi = createApi({
  reducerPath: 'api',                     // Redux Store-এ API cache-এর key নির্ধারণ করে।
  baseQuery: baseQueryWithSession,        // সব API request session handling-এর মধ্য দিয়ে যায়।

  // কোন কোন data type-এর cache track করা হবে তা define করে।
  tagTypes: ['Session', 'Dashboard', 'Profile', 'Employee', 'Attendance', 'Leave', 'User', 'Role', 'Permission', 'Department', 'Designation', 'LeaveType', 'WorkCalendar', 'LeaveBalance', 'Shift', 'Roster', 'EmployeeDocument', 'Notification', 'Task'],

  // Component mount হলে বা query argument change হলে
  // 30 seconds পর cached data আবার fetch করার সুযোগ দেয়।
  refetchOnMountOrArgChange: 30,

  // Feature files এখানে injectEndpoints() দিয়ে নিজেদের API যুক্ত করে।
  endpoints: () => ({}),
})


// ********** QUERY STRING: Search, filter ও pagination URL তৈরি **********
// Object-এর parameters-গুলোকে URL query string-এ convert করে।
// যেমন: { page: 1, limit: 10 } -> ?page=1&limit=10
export function toQueryString(params) {
  const search = new URLSearchParams()

  // প্রতিটি parameter check করে valid value URL-এ যোগ করে।
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }

  // তৈরি হওয়া query string নেয়।
  const text = search.toString()

  // Parameter থাকলে '?' সহ return করে, না থাকলে empty string দেয়।
  return text ? '?' + text : ''
}


// ********** LIST RESPONSE: Employee list ও pagination information সাজানো **********
// Backend-এর response থেকে list data এবং pagination metadata আলাদা করে।
// Frontend যেন একই format-এ list data ব্যবহার করতে পারে।
export function listResult(response) {
  return {
    items: response.data || [],

    // Backend metadata না দিলে default pagination values ব্যবহার করে।
    meta: response.meta || { page: 1, limit: 10, total: 0, totalPages: 0 },
  }
}
