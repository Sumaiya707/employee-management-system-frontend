
// এই file AI Assistant-এর সব API request manage করে।
// Frontend থেকে Backend-এ question পাঠানো, conversation load করা,
// rename, pin, delete এবং daily usage information আনার কাজ এখানে হয়.
// Gemini-এর সাথে frontend সরাসরি কথা বলে না; PeopleDesk Backend-এর মাধ্যমে কাজ করে।

import { baseApi, listResult, toQueryString } from '@/api/baseApi'
import { normalizeError } from '@/lib/apiError'

// ********** API REQUEST TIMEOUT **********

// AI response আসতে সময় লাগতে পারে, তাই question request-এর জন্য 60 seconds রাখা হয়েছে।
const ASK_TIMEOUT_MS = 60000

// ********** ASSISTANT API ENDPOINTS **********

// Base API-এর সাথে AI Assistant-এর cache tags এবং endpoints যোগ করে।
export const assistantApi = baseApi
  .enhanceEndpoints({
    addTagTypes: ['AssistantConversation', 'AssistantUsage'],
  })
  .injectEndpoints({
    endpoints: (build) => ({

      // ********** GET ASSISTANT USAGE **********

      // Backend থেকে daily question limit এবং remaining usage নিয়ে আসে।
      // GET /api/assistant/usage
      getAssistantUsage: build.query({
        query: () => '/assistant/usage',
        transformResponse: (response) => response.data.usage,
        providesTags: ['AssistantUsage'],
      }),

      // ********** LIST CONVERSATIONS **********

      // Logged-in user-এর saved conversations নিয়ে আসে।
      // GET /api/assistant/conversations?page&limit
      listConversations: build.query({
        query: (params) => '/assistant/conversations' + toQueryString(params),
        transformResponse: listResult,
        providesTags: ['AssistantConversation'],
      }),

      // ********** GET SINGLE CONVERSATION **********

      // একটি নির্দিষ্ট conversation-এর messages নিয়ে আসে।
      // before না দিলে latest 25 exchanges নিয়ে আসে।
      // before দিলে ওই exchange-এর আগের 25 exchanges নিয়ে আসে।
      // GET /api/assistant/conversations/:id?before=
      getConversation: build.query({
        query: ({ id, before }) =>
          '/assistant/conversations/' + id + toQueryString({ before: before }),
        transformResponse: (response) => response.data,
      }),

      // ********** ASK AI ASSISTANT **********

      // নতুন conversation তৈরি করে অথবা existing conversation-এ question পাঠায়।
      // POST /api/assistant/conversations
      // POST /api/assistant/conversations/:id/messages
      askAssistant: build.mutation({
        query: ({ conversationId, message }) => {
          let url = '/assistant/conversations'

          // Conversation ID থাকলে existing chat-এ question পাঠায়।
          if (conversationId) {
            url = url + '/' + conversationId + '/messages'
          }

          return {
            url: url,
            method: 'POST',
            body: { message: message },
            timeout: ASK_TIMEOUT_MS,
          }
        },
        transformResponse: (response) => response.data,

        // Question পাঠানোর পর conversation list এবং daily usage refresh করে।
        // Failed question-এর usage refund হলেও updated information নিয়ে আসে।
        invalidatesTags: ['AssistantConversation', 'AssistantUsage'],
      }),

      // ********** RENAME CONVERSATION **********

      // Existing conversation-এর title পরিবর্তন করে।
      // PATCH /api/assistant/conversations/:id
      renameConversation: build.mutation({
        query: ({ id, title }) => ({
          url: '/assistant/conversations/' + id,
          method: 'PATCH',
          body: { title: title },
        }),
        transformResponse: (response) => response.data.conversation,
        invalidatesTags: ['AssistantConversation'],
        onQueryStarted: updateOpenChat,
      }),

      // ********** PIN / UNPIN CONVERSATION **********

      // Conversation pin অথবা unpin করে।
      // PATCH /api/assistant/conversations/:id/pin
      pinConversation: build.mutation({
        query: ({ id, pinned }) => ({
          url: '/assistant/conversations/' + id + '/pin',
          method: 'PATCH',
          body: { pinned: pinned },
        }),
        transformResponse: (response) => response.data.conversation,
        invalidatesTags: ['AssistantConversation'],
        onQueryStarted: updateOpenChat,
      }),

      // ********** DELETE CONVERSATION **********

      // Conversation এবং তার সব messages permanently delete করে।
      // DELETE /api/assistant/conversations/:id
      deleteConversation: build.mutation({
        query: (id) => ({
          url: '/assistant/conversations/' + id,
          method: 'DELETE',
        }),
        invalidatesTags: ['AssistantConversation'],
      }),
    }),
  })

// ********** EXPORT API HOOKS **********

// React components যেন এই API endpoints ব্যবহার করতে পারে,
// তাই generated query এবং mutation hooks export করা হয়েছে।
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

// ********** UPDATE OPEN CONVERSATION CACHE **********

// Rename অথবা Pin করার পর conversation list refresh হয়।
// কিন্তু বর্তমানে open থাকা chat আবার load না করে তার cached data update করে।
async function updateOpenChat({ id }, { dispatch, queryFulfilled }) {
  try {
    // Backend request সফল হলে updated conversation data নেয়।
    const result = await queryFulfilled

    // Open conversation-এর cached title এবং pin status update করে।
    dispatch(
      assistantApi.util.updateQueryData(
        'getConversation',
        { id: id },
        (saved) => {
          saved.conversation = result.data
        }
      )
    )
  } catch {
    // Request fail হলে cached data update করার প্রয়োজন নেই।
  }
}

// ********** ASSISTANT ERROR MESSAGE **********

// AI Assistant-এর request fail হলে user-friendly error message তৈরি করে।
export function assistantErrorMessage(error) {

  // AI service-এর 502, 503 বা 504 error হলে
  // Backend থেকে আসা safe message সরাসরি দেখায়।
  if (
    error &&
    [502, 503, 504].includes(error.status) &&
    error.data &&
    typeof error.data.message === 'string'
  ) {
    return error.data.message
  }

  // অন্য error হলে common API error handler ব্যবহার করে।
  return normalizeError(error).message
}
