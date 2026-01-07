// index.tsx

import React from 'react';
import ReactDOM from 'react-dom/client';
// Import the necessary React Router components
import { createBrowserRouter, RouterProvider } from 'react-router-dom'; 

// 1. Import your main application components
import App from './App';       
// NOTE: Adjust the path if Auth.tsx is not directly in the same directory as index.tsx
import Auth from './routes/Auth';
import AppNew from './AppNew';

// 2. DEFINE THE ROUTER CONFIGURATION HERE
const router = createBrowserRouter([
    {
        path: "/", 
        element: <AppNew />,       // This is the element that uses useNavigate()
    },
    {
        path: "/auth",
        element: <Auth />,      // Your login component
    },
    // You can add more routes here as needed
    // {
    //    path: "/settings",
    //    element: <SettingsPage />,
    // },
]);

// 3. RENDER THE APPLICATION USING THE ROUTER PROVIDER
const rootElement = document.getElementById('root');
if (!rootElement) {
    throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
    <React.StrictMode>
        {/* Pass the created router object to the RouterProvider */}
        <RouterProvider router={router} />
    </React.StrictMode>
);

// We no longer render <App /> directly. The RouterProvider handles rendering 
// <App /> or <Auth /> based on the URL path.