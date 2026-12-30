// Main purpose: Connects the Redux store, theme, router, and notifications at app startup.

// Import Provider to make the Redux store available to all components in the application.        MAIN SETUP
import { Provider } from 'react-redux'

// Import RouterProvider to display the correct page based on the current URL.
import { RouterProvider } from 'react-router/dom'

// Import the Redux store from the app folder. It manages shared application data.
import { store } from '@/app/store'

// Import ThemeProvider to manage the light and dark themes of the application.
import { ThemeProvider } from '@/app/ThemeProvider'

// Import AppToaster to show success, error and other notification messages.
import { AppToaster } from '@/components/AppToaster'

// Import the router that contains all application page routes.
import { router } from '@/routes/router'

// Main App component: connects Redux, theme, page routing and notifications.
function App() {
  return (
    // Make the Redux store available to all components inside the application.
    <Provider store={store}>
      {/* Apply the selected light or dark theme to the application. */}
      <ThemeProvider>
        {/* Show the page that matches the current URL. */}
        <RouterProvider router={router} />

        {/* Display notification messages to the user. */}
        <AppToaster />
      </ThemeProvider>
    </Provider>
  )
}

// Export App so it can be imported and used in other files.
export default App