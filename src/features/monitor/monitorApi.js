// AI Work Coordinator (backend: routes/monitor.routes.js).
//
// Reading only: the list of cases, one case, an explanation and a PREPARED
// form. Preparing never saves anything. When the user confirms a form, it is
// sent through the normal PeopleDesk endpoint (leave, corrections, reviews),
// which checks the permissions and the records again.
import { baseApi, toQueryString } from '@/api/baseApi'

// The explanation can take a while (Gemini).
const AI_TIMEOUT_MS = 60000

export const monitorApi = baseApi
  // Cache label used only here (added without changing baseApi.js).
  .enhanceEndpoints({ addTagTypes: ['MonitorCase'] })
  .injectEndpoints({
    endpoints: (build) => ({
      // GET /api/ai-monitor/cases?state=active|closed -> { cases }
      listMonitorCases: build.query({
        query: (state) => '/ai-monitor/cases' + toQueryString({ state: state }),
        transformResponse: (response) => response.data.cases,
        providesTags: ['MonitorCase'],
      }),

      // GET /api/ai-monitor/cases/:id -> the case (with history and earlier cases)
      getMonitorCase: build.query({
        query: (id) => '/ai-monitor/cases/' + id,
        transformResponse: (response) => response.data,
        providesTags: ['MonitorCase'],
      }),

      // POST /api/ai-monitor/cases/:id/explain -> the explanation (nothing saved)
      explainMonitorCase: build.mutation({
        query: (id) => ({ url: '/ai-monitor/cases/' + id + '/explain', method: 'POST', timeout: AI_TIMEOUT_MS }),
        transformResponse: (response) => response.data,
      }),

      // GET /api/ai-monitor/cases/:id/prepare?action=&date= -> the prepared action (nothing saved)
      prepareMonitorAction: build.query({
        query: ({ id, action, date }) => '/ai-monitor/cases/' + id + '/prepare' + toQueryString({ action: action, date: date }),
        transformResponse: (response) => response.data,
        // A prepared form is always fresh: the records may have changed.
        keepUnusedDataFor: 0,
      }),
    }),
  })

export const { useListMonitorCasesQuery, useGetMonitorCaseQuery, useExplainMonitorCaseMutation, useLazyPrepareMonitorActionQuery } = monitorApi
