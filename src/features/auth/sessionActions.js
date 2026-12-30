// Main purpose: Defines session event actions shared by the API and auth slice.
// Session events raised by the API layer (src/api/baseApi.js). They live in their own file so the API layer and the auth slice do not import each other.
//It creates Redux actions to handle session expiration and mandatory password change events."

// Import the Redux Toolkit helper used to create actions.
import { createAction } from '@reduxjs/toolkit'     //Imports createAction to create Redux actions.

// The backend answered 401 to a normal request: the session ended. // Creates an action for when the user's session has ended.
export const sessionEnded = createAction('auth/sessionEnded')

// The backend answered 403 "You must change your password before continuing."
export const passwordChangeRequired = createAction('auth/passwordChangeRequired')
     