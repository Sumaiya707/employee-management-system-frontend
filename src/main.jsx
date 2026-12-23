// Import StrictMode from React. It helps detect potential problems in our code during development.
import { StrictMode } from 'react'

// Import createRoot to connect React with an HTML element and allow React to display the application there.
import { createRoot } from 'react-dom/client'

// Import the global CSS file. It contains styling used throughout the application.
import './index.css'

// Import the main App component. App contains the main structure of our PeopleDesk application.
import App from './App.jsx'

// Find the HTML element with id="root" in index.html. Create a React root inside that element and tell React to display the App component there.
createRoot(document.getElementById('root')).render(
  // StrictMode enables additional development checks for React.
  <StrictMode>
    {/* Start displaying the main PeopleDesk application. */}
    <App />
  </StrictMode>,
)