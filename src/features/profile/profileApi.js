// My Profile (backend: routes/profile.routes.js).
import { baseApi } from '@/api/baseApi'

export const profileApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/profile (profile:view) → { account, employee } (employee is null
    // for accounts without an employee record, e.g. HR and Super Admin).
    getProfile: build.query({
      query: () => '/profile',
      transformResponse: (response) => response.data,
      providesTags: ['Profile'],
    }),

    // PATCH /api/profile (profile:update): phone, address, emergencyContact only.
    updateProfile: build.mutation({
      query: (body) => ({ url: '/profile', method: 'PATCH', body: body }),
      invalidatesTags: ['Profile', 'Dashboard'],
    }),

    // PUT /api/profile/photo (profile:update): upload or replace your OWN photo.
    // The body is the image file itself (JPG, PNG or WebP, at most 2 MB), with its
    // type as Content-Type. Afterwards the profile, the header (Session) and the
    // employee pages are refreshed, so the new photo shows everywhere.
    uploadPhoto: build.mutation({
      query: (file) => ({ url: '/profile/photo', method: 'PUT', body: file, headers: { 'Content-Type': file.type } }),
      invalidatesTags: ['Profile', 'Session', 'Employee'],
    }),
  }),
})

export const { useGetProfileQuery, useUpdateProfileMutation, useUploadPhotoMutation } = profileApi
