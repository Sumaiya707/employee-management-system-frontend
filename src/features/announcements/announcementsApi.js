// Company announcements (backend: routes/announcement.routes.js).
// Everyone lists them (Employees get only live ones); HR and the Super Admin
// create, edit (and publish drafts) and delete. There is no unpublishing.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const announcementsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // GET /api/announcements?page&limit&state (state: draft, scheduled, live, expired; HR / Super Admin only)
    listAnnouncements: build.query({
      query: (params) => '/announcements' + toQueryString(params),
      transformResponse: listResult,
      providesTags: ['Announcement'],
    }),

    // POST /api/announcements { title, description, isImportant, publishDate, expiryDate, status }
    createAnnouncement: build.mutation({
      query: (body) => ({ url: '/announcements', method: 'POST', body: body }),
      transformResponse: (response) => response.data.announcement,
      invalidatesTags: ['Announcement'],
    }),

    // PATCH /api/announcements/:id — only the changed fields; { status: 'published' } publishes a draft.
    updateAnnouncement: build.mutation({
      query: ({ id, changes }) => ({ url: '/announcements/' + id, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data.announcement,
      invalidatesTags: ['Announcement'],
    }),

    // DELETE /api/announcements/:id (permanent)
    deleteAnnouncement: build.mutation({
      query: (id) => ({ url: '/announcements/' + id, method: 'DELETE' }),
      invalidatesTags: ['Announcement'],
    }),
  }),
})

export const { useListAnnouncementsQuery, useCreateAnnouncementMutation, useUpdateAnnouncementMutation, useDeleteAnnouncementMutation } =
  announcementsApi
