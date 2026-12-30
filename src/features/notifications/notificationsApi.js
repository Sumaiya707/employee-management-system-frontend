// Main purpose: Define backend requests for loading and marking in-app notifications as read.
// Backend requests for in-app notifications (backend: routes/notification.routes.js).
// Every user only ever receives their OWN notifications.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Load notifications received by the logged-in user
    // meta.unreadCount = how many are not read yet.
    listNotifications: build.query({
      query: (params) => '/notifications' + toQueryString(params),
      transformResponse: listResult,
      // Refresh notification queries when read state changes.
      providesTags: ['Notification'],
    }),

    // Mark one notification as read
    markNotificationRead: build.mutation({
      query: (id) => ({ url: '/notifications/' + id + '/read', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),

    // Mark all of the user's notifications as read
    markAllNotificationsRead: build.mutation({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
  }),
})

export const { useListNotificationsQuery, useMarkNotificationReadMutation, useMarkAllNotificationsReadMutation } = notificationsApi
