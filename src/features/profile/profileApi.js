// Main purpose: Logged-in user-এর নিজের profile, profile photo এবং personal information-এর জন্য Backend API requests define করে.

// ********** IMPORT: Shared API configuration ব্যবহার করার জন্য **********
// baseApi-এর মধ্যে common API configuration এবং request handling থাকে।
import { baseApi } from '@/api/baseApi'

// ********** PROFILE API: Profile-related সব API endpoint এক জায়গায় define করে **********
// injectEndpoints ব্যবহার করে existing baseApi-এর সঙ্গে profile-related endpoints যুক্ত করা হয়।
export const profileApi = baseApi.injectEndpoints({
  endpoints: (build) => ({

    // ********** GET PROFILE: Logged-in user's own profile information নিয়ে আসে **********
    // GET /api/profile → Backend থেকে account এবং employee information পাওয়া যায়।
    // HR এবং Super Admin-এর Employee record না থাকলে employee-এর value null হয়।
    getProfile: build.query({
      query: () => '/profile',

      // Backend response-এর শুধু data অংশ component-এ পাঠায়।
      transformResponse: (response) => response.data,

      // Profile data cache করে রাখে এবং Profile tag-এর সঙ্গে যুক্ত করে।
      providesTags: ['Profile'],
    }),

    // ********** UPDATE PROFILE: নিজের contact ও personal information update করে **********
    // PATCH /api/profile → Phone, address এবং emergency contact-এর মতো information update করে।
    updateProfile: build.mutation({
      query: (body) => ({ url: '/profile', method: 'PATCH', body: body }),

      // Update successful হলে Profile এবং Dashboard-এর cached data refresh হয়।
      invalidatesTags: ['Profile', 'Dashboard'],
    }),

    // ********** UPLOAD PHOTO: নিজের profile photo upload অথবা replace করে **********
    // PUT /api/profile/photo → JPG, PNG অথবা WebP image upload করে।
    // সর্বোচ্চ file size 2 MB।
    // Image file-এর নিজের type Content-Type header হিসেবে পাঠানো হয়।
    uploadPhoto: build.mutation({
      query: (file) => ({ url: '/profile/photo', method: 'PUT', body: file, headers: { 'Content-Type': file.type } }),

      // Photo update হলে Profile, Header এবং Employee pages-এর পুরোনো photo data refresh হয়।
      invalidatesTags: ['Profile', 'Session', 'Employee'],
    }),

    // ********** REMOVE PHOTO: নিজের profile photo remove করে **********
    // DELETE /api/profile/photo → Logged-in user-এর নিজের profile photo delete করে।
    removePhoto: build.mutation({
      query: () => ({ url: '/profile/photo', method: 'DELETE' }),

      // Photo remove হলে Profile, Header, Sidebar, Employee এবং Department-এর cached data refresh হয়।
      // ফলে যেখানে avatar দেখানো হয়, সেখানে updated initials দেখাতে পারে।
      invalidatesTags: ['Profile', 'Session', 'Employee', 'Department'],
    }),
  }),
})

// ********** EXPORT HOOKS: Components-এ API requests ব্যবহার করার জন্য React hooks তৈরি করে **********
// Query hook: data নিয়ে আসে। Mutation hooks: data update, upload অথবা delete করে।
export const { useGetProfileQuery, useUpdateProfileMutation, useUploadPhotoMutation, useRemovePhotoMutation } = profileApi