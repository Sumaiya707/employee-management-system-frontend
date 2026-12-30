// Main purpose: Creates the central Redux store for shared app state and API cache.

//store.js => creates the central Redux Store where the application's shared data is managed.

import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { baseApi } from '@/api/baseApi'
import authReducer from '@/features/auth/authSlice'

export const store = configureStore({ //Creates the central Redux Store for the application.
  reducer: {
    auth: authReducer,                 //stores authentication information such as login status and user details under state.auth
    [baseApi.reducerPath]: baseApi.reducer,    //Stores API request results and cache under state.api.
  },
  // Connects RTK Query middleware so API requests and cache updates work.
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
})

// Enables refetchOnFocus / refetchOnReconnect for queries that ask for it.
setupListeners(store.dispatch)
