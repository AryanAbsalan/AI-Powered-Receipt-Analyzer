import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
// Assuming the store path is correct relative to this component:
import { usePuterStore } from "../lib/puter"; 

// This function is for meta tags and is often used in Remix/Vite-based setups
export const meta = () => ([
    { title: 'Smart Food Insights | Log In' },
    { name: 'description', content: 'Log into your account to access your receipt analysis.' },
])

const Auth: React.FC = () => {
    // 1. Select the necessary state and actions from the Zustand store
    // We select the top-level 'isLoading' and assign it to a clearer local variable name 'isGlobalLoading'.
    const { 
        isGlobalLoading, // Using a new variable name for clarity
        isAuthenticated, 
        signIn, 
        signOut 
    } = usePuterStore(state => ({
        // CORRECT: Access the top-level 'isLoading' property
        isGlobalLoading: state.isLoading, 
        
        // Access nested properties for auth status and actions
        isAuthenticated: state.auth.isAuthenticated,
        signIn: state.auth.signIn,
        signOut: state.auth.signOut,
    }));

    // 2. Access React Router hooks
    const location = useLocation();
    const navigate = useNavigate();

    // 3. Extract the 'next' parameter from the URL query string
    // This allows the user to be redirected back to the page they originally tried to access.
    const urlParams = new URLSearchParams(location.search);
    const next = urlParams.get('next') || '/';

    // 4. Redirection Logic on Authentication Change
    useEffect(() => {
        // If the user successfully authenticates while on this page, redirect them.
        if (isAuthenticated) {
            // navigate(next) redirects the user to the intended protected page 
            // { replace: true } prevents the user from navigating back to the login page with the back button.
            navigate(next, { replace: true });
        }
    }, [isAuthenticated, next, navigate]); // Dependencies ensure this runs only when auth status or next path changes


    // 5. Conditional Rendering for Loading and Auth States
    
    // Show a loading state while the store is initializing or checking the initial session status
    if (isGlobalLoading) {
        return (
            <main className="min-h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 p-10 bg-white rounded-2xl shadow-lg">
                    <button className="auth-button animate-pulse">
                        <p>Checking session status...</p>
                    </button>
                </div>
            </main>
        );
    }

    // Render the main sign-in/sign-out UI
    return (
        <main className="bg-[url('/images/bg-auth.svg')] bg-cover min-h-screen flex items-center justify-center">
            <div className="gradient-border shadow-lg">
                <section className="flex flex-col gap-8 bg-white rounded-2xl p-10">
                    <div className="flex flex-col items-center gap-2 text-center">
                        <h1>Welcome</h1>
                        <h2>Log In to Analyze Your Receipts</h2>
                    </div>
                    <div>
                        {/* If isAuthenticated is true, show Log Out. Otherwise, show Log In. */}
                        {isAuthenticated ? (
                            <button 
                                className="auth-button bg-red-500 hover:bg-red-600" // Use distinct style for logout
                                onClick={signOut} // Calls the Puter sign out function
                            >
                                <p>Log Out ({isAuthenticated ? "Current User" : ""})</p>
                            </button>
                        ) : (
                            <button 
                                className="auth-button bg-blue-500 hover:bg-blue-600"
                                onClick={signIn} // Calls the Puter sign in function (opens popup)
                            >
                                <p>Log In with Puter</p>
                            </button>
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
};

export default Auth;