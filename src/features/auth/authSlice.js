
// Main purpose: Manages the user's authentication state in Redux.

import { createSlice, isAnyOf } from '@reduxjs/toolkit'
import { authApi } from './authApi'
import { passwordChangeRequired, sessionEnded } from './sessionActions'

// Defines the initial authentication state.
const initialState = {
  status: 'checking',
  user: null,
  notice: null,
}

// Creates the authentication reducer and its actions.
const authSlice = createSlice({
  name: 'auth',
  initialState: initialState,

  // Handles actions created inside this slice.
  reducers: {
    clearNotice(state) {
      state.notice = null
    },
    retrySessionCheck(state) {
      state.status = 'checking'
    },
  },

  // Handles external actions and API results.
  extraReducers: (builder) => {
    // Handles an expired session.
    builder.addCase(sessionEnded, (state, action) => {
      state.status = 'guest'
      state.user = null
      state.notice = action.payload || 'Your session has ended. Please log in again.'
    })

    // Marks that the user must change their password.
    builder.addCase(passwordChangeRequired, (state) => {
      if (state.user) {
        state.user.mustChangePassword = true
      }
    })

    // Handles successful login or session verification.
    builder.addMatcher(
      isAnyOf(
        authApi.endpoints.getMe.matchFulfilled,
        authApi.endpoints.login.matchFulfilled
      ),
      (state, action) => {
        state.status = 'authenticated'
        state.user = action.payload
        state.notice = null
      }
    )

    // Handles failed session verification.
    builder.addMatcher(
      authApi.endpoints.getMe.matchRejected,
      (state, action) => {
        if (!action.payload) {
          return
        }

        if (action.payload.status === 401) {
          if (state.status === 'authenticated') {
            state.notice =
              (action.payload.data && action.payload.data.message) ||
              'Your session has ended. Please log in again.'
          }

          state.status = 'guest'
          state.user = null
        } else if (state.status === 'checking') {
          state.status = 'unreachable'
        }
      }
    )

    // Handles successful logout.
    builder.addMatcher(
      authApi.endpoints.logout.matchFulfilled,
      (state) => {
        state.status = 'guest'
        state.user = null
        state.notice = 'You have been logged out.'
      }
    )

    // Removes the password-change requirement after success.
    builder.addMatcher(
      authApi.endpoints.changePassword.matchFulfilled,
      (state) => {
        if (state.user) {
          state.user.mustChangePassword = false
        }
      }
    )
  },
})

// Exports the actions created inside this slice.
export const { clearNotice, retrySessionCheck } = authSlice.actions

// Exports the authentication reducer for the Redux store.
export default authSlice.reducer

// Selects authentication information from the Redux store.
export const selectAuth = (state) => state.auth
export const selectUser = (state) => state.auth.user
