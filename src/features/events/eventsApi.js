// Company events (backend: routes/event.routes.js).
// Everyone lists them; HR and the Super Admin create, edit, delete and see who
// registered. Registering is always for the logged-in person: no employee id is sent.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const eventsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/events?period=upcoming|past&page&limit
    listEvents: build.query({
      query: (params) => '/events' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['Event'],
    }),

    // POST /api/events { title, description, date, startTime, endTime, location, registrationEnabled }
    createEvent: build.mutation({
      query: (body) => ({ url: '/events', method: 'POST', body: body }),
      transformResponse: (response) => response.data.event,
      invalidatesTags: ['Event'],
    }),

    // PATCH /api/events/:id — only the changed fields.
    updateEvent: build.mutation({
      query: ({ id, changes }) => ({ url: '/events/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.event,
      invalidatesTags: ['Event'],
    }),

    // DELETE /api/events/:id (permanent)
    deleteEvent: build.mutation({
      query: (id) => ({ url: '/events/' + id, method: 'DELETE' }),
      invalidatesTags: ['Event'],
    }),

    // PUT /api/events/:id/cover (HR / Super Admin): upload or replace the cover image.
    // The body is the image file itself (JPG, PNG or WebP, at most 2 MB), with its
    // type as Content-Type (the same way as profile photos).
    uploadEventCover: build.mutation({
      query: ({ id, file }) => ({ url: '/events/' + id + '/cover', method: 'PUT', body: file, headers: { 'Content-Type': file.type } }),
      invalidatesTags: ['Event'],
    }),

    // DELETE /api/events/:id/cover (HR / Super Admin): remove the cover image.
    removeEventCover: build.mutation({
      query: (id) => ({ url: '/events/' + id + '/cover', method: 'DELETE' }),
      invalidatesTags: ['Event'],
    }),

    // GET /api/events/:id/registrations (HR / Super Admin) -> { event, registrations }
    listEventRegistrations: build.query({
      query: (id) => '/events/' + id + '/registrations',
      transformResponse: (response) => response.data,
      providesTags: ['Event'],
    }),

    // POST /api/events/:id/registration — register myself.
    registerForEvent: build.mutation({
      query: (id) => ({ url: '/events/' + id + '/registration', method: 'POST' }),
      invalidatesTags: ['Event'],
    }),

    // DELETE /api/events/:id/registration — cancel my registration.
    cancelEventRegistration: build.mutation({
      query: (id) => ({ url: '/events/' + id + '/registration', method: 'DELETE' }),
      invalidatesTags: ['Event'],
    }),
  }),
})

export const {
  useListEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  useUploadEventCoverMutation,
  useRemoveEventCoverMutation,
  useListEventRegistrationsQuery,
  useRegisterForEventMutation,
  useCancelEventRegistrationMutation,
} = eventsApi
