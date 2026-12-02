/**
 * EXAMPLE: How to use server authentication in Server Components
 * 
 * This file shows examples - you can delete it or use it as reference
 */

import { getServerToken, isServerAuthenticated, getServerUser } from "./serverAuth";

// Example 1: Simple token check in a Server Component
export async function ExampleServerComponent() {
    const token = await getServerToken();

    if (!token) {
        return <div>Please log in</div>;
    }

    return <div>You are authenticated! Token: {token.substring(0, 20)}...</div>;
}

// Example 2: Check authentication status
export async function AuthStatusComponent() {
    const isAuth = await isServerAuthenticated();

    return (
        <div>
            {isAuth ? "You are logged in" : "You are not logged in"}
        </div>
    );
}

// Example 3: Get user data in Server Component
export async function UserProfileComponent() {
    const user = await getServerUser();

    if (!user) {
        return <div>Not authenticated</div>;
    }

    return (
        <div>
            <h1>Welcome, {user.name || user.email}!</h1>
            <p>Email: {user.email}</p>
        </div>
    );
}

// Example 4: Conditional rendering based on auth
export async function ProtectedContentComponent() {
    const isAuth = await isServerAuthenticated();

    return (
        <div>
            {isAuth ? (
                <div>Protected content here</div>
            ) : (
                <div>Please log in to see this content</div>
            )}
        </div>
    );
}

// Example 5: Using in Server Actions
export async function serverActionExample() {
    "use server";

    const token = await getServerToken();

    if (!token) {
        throw new Error("Unauthorized");
    }

    // Use token to make authenticated API calls
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/some-endpoint`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.json();
}





