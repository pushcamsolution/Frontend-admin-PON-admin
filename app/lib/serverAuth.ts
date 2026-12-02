import { cookies } from "next/headers";

const TOKEN_COOKIE_NAME = "auth_token";

/**
 * Get the authentication token from cookies in server components
 * @returns The token string or null if not found
 */
export async function getServerToken(): Promise<string | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(TOKEN_COOKIE_NAME);
    return token?.value || null;
}

/**
 * Check if user is authenticated in server components
 * @returns true if token exists, false otherwise
 */
export async function isServerAuthenticated(): Promise<boolean> {
    const token = await getServerToken();
    return !!token;
}

/**
 * Get authenticated user data from API in server components
 * @returns User data or null if not authenticated or invalid token
 */
export async function getServerUser(): Promise<any | null> {
    const token = await getServerToken();

    if (!token) {
        return null;
    }

    try {
        const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_BASE_URL}/user-profile`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                cache: "no-store", // Don't cache user data
            }
        );

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data?.data || null;
    } catch (error) {
        console.error("Error fetching user in server component:", error);
        return null;
    }
}





