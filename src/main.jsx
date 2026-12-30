// Main purpose: Starts the React app inside the HTML root element.

// Import StrictMode from React. It helps find problems in our code during development.
import { StrictMode } from 'react'

// Import createRoot to create a place where React will run inside the HTML page.
import { createRoot } from 'react-dom/client'

// Import the global CSS file. It contains common styles used across the website.
import './index.css'

// Import the main App component from App.jsx. It contains the main structure of PeopleDesk.
import App from './App.jsx'

// Find the HTML element with id="root". Create a React root there and display the App component inside it.
createRoot(document.getElementById('root')).render(
  // Use StrictMode to help find problems while developing the application.
  <StrictMode>
    {/* Display the main PeopleDesk application. */}
    <App />
  </StrictMode>,
)