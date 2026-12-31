// Main purpose: Defines the API query that loads dashboard data for the current user.
// GET /api/dashboard (permission dashboard:view). One endpoint for every role;
// the backend adds only the sections the user may see (data.layout tells which).
import { baseApi } from '@/api/baseApi'

// Add the dashboard endpoint to the shared API client.
export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Load the dashboard for the signed-in user and cache it under the Dashboard tag.
    // GET /dashboard; backend role অনুযায়ী শুধু দেখানো যাওয়া section পাঠায়।
    getDashboard: build.query({
      query: () => '/dashboard',
      // ব্যাকএন্ডের { data } থেকে শুধু dashboard অংশ টেনে নেওয়া হয়।
      transformResponse: (response) => response.data,
      providesTags: ['Dashboard'],   
    }),
  }),
})

// Generated hook used by the dashboard page.*************
// এই hook-টি DashboardPage-এ ডেটা লোড ও রিফ্রেশে ব্যবহৃত হয়।
export const { useGetDashboardQuery } = dashboardApi 