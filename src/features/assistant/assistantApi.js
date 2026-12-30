// Main purpose: API calls for AI Assistant conversations and usage.
// The PeopleDesk AI Assistant (backend: routes/assistant.routes.js).
//
// The browser never talks to Gemini and never sees the API key: it only calls
// the PeopleDesk backend, which checks the login, the permissions, the usage
// limits and the ownership of every conversation.
import { baseApi, listResult, toQueryString } from '@/api/baseApi'
import { normalizeError } from '@/lib/apiError'

// Gemini can take a while (up to two requests of 20 seconds each), so asking a
// question may take longer than the usual 20-second limit of baseApi.
const ASK_TIMEOUT_MS = 60000

// Add assistant cache tags and conversation request endpoints.
export const assistantApi = baseApi
  // Two cache labels used only here (added without changing baseApi.js).
  .enhanceEndpoints({ addTagTypes: ['AssistantConversation', 'AssistantUsage'] })
  .injectEndpoints({
    endpoints: (build) => ({
      // GET /api/assistant/usage -> { isConfigured, date, dailyLimit, used, remaining, minuteLimit }
      getAssistantUsage: build.query({
        query: () => '/assistant/usage',
        transformResponse: (response) => response.data.usage,
        providesTags: ['AssistantUsage'],
      }),

      // GET /api/assistant/conversations?page&limit -> my conversations, most recent first
      listConversations: build.query({
        query: (params) => '/assistant/conversations' + toQueryString(params),
        transformResponse: listResult,
        providesTags: ['AssistantConversation'],
      }),

      // GET /api/assistant/conversations/:id?before= -> { conversation, exchanges, hasMore }
      // Without "before": the newest 25 exchanges. With before=<exchange id>: the 25 before it.
      getConversation: build.query({
        query: ({ id, before }) => '/assistant/conversations/' + id + toQueryString({ before: before }),
        transformResponse: (response) => response.data,
      }),

      // POST /api/assistant/conversations { message } -> a new chat with its first answer
      // POST /api/assistant/conversations/:id/messages { message } -> continue a chat
      // Both answer { conversation, exchange, usage }.
      askAssistant: build.mutation({
        query: ({ conversationId, message }) => {
          let url = '/assistant/conversations'
          if (conversationId) {
            url = url + '/' + conversationId + '/messages'
          }
          return { url: url, method: 'POST', body: { message: message }, timeout: ASK_TIMEOUT_MS }
        },
        transformResponse: (response) => response.data,
        // The list order and the questions left today change; a failed question
        // may have been refunded, so the usage is reloaded either way.
        invalidatesTags: ['AssistantConversation', 'AssistantUsage'],
      }),

      // PATCH /api/assistant/conversations/:id { title }
      renameConversation: build.mutation({
        query: ({ id, title }) => ({ url: '/assistant/conversations/' + id, method: 'PATCH', body: { title: title } }),
        transformResponse: (response) => response.data.conversation,
        invalidatesTags: ['AssistantConversation'],
        onQueryStarted: updateOpenChat,
      }),

      // PATCH /api/assistant/conversations/:id/pin { pinned: true | false }
      pinConversation: build.mutation({
        query: ({ id, pinned }) => ({ url: '/assistant/conversations/' + id + '/pin', method: 'PATCH', body: { pinned: pinned } }),
        transformResponse: (response) => response.data.conversation,
        invalidatesTags: ['AssistantConversation'],
        onQueryStarted: updateOpenChat,
      }),

      // DELETE /api/assistant/conversations/:id (the chat and all its messages, permanently)
      deleteConversation: build.mutation({
        query: (id) => ({ url: '/assistant/conversations/' + id, method: 'DELETE' }),
        invalidatesTags: ['AssistantConversation'],
      }),
    }),
  })

// Export the generated query and mutation hooks for assistant screens.
export const {
  useGetAssistantUsageQuery,
  useListConversationsQuery,
  useGetConversationQuery,
  useLazyGetConversationQuery,
  useAskAssistantMutation,
  useRenameConversationMutation,
  usePinConversationMutation,
  useDeleteConversationMutation,
} = assistantApi

// After a rename or pin, the conversation list is loaded again (invalidatesTags).
// The chat that is open on the page is NOT loaded again (that would reset its
// messages), so its saved copy just gets the new title and pinned value here.
// Without this, renaming the open chat from the list would leave the old title
// in the chat's header.
async function updateOpenChat({ id }, { dispatch, queryFulfilled }) {
  try {
    const result = await queryFulfilled
    dispatch(
      assistantApi.util.updateQueryData('getConversation', { id: id }, (saved) => {
        saved.conversation = result.data
      }),
    )
  } catch {
    // The request failed: the page already shows the error, nothing to update.
  }
}

// The message to show when an assistant request failed.
// normalizeError hides every 5xx text, but the assistant's own 502 / 503 / 504
// answers carry short, safe messages written for users ("The AI service has
// reached its usage limit for now..."), so those are shown as they are.
export function assistantErrorMessage(error) {
  if (error && [502, 503, 504].includes(error.status) && error.data && typeof error.data.message === 'string') {
    return error.data.message
  }
  return normalizeError(error).message
}
