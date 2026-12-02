import Cookies from "js-cookie";

const TOKEN_COOKIE_NAME = "auth_token";
const COOKIE_OPTIONS = {
    expires: 7, // 7 days
    secure: process.env.NODE_ENV === "production", // Only send over HTTPS in production
    sameSite: "strict" as const,
    path: "/",
};

export const setAuthTokenCookie = (token: string): void => {
    if (typeof window !== "undefined") {
        Cookies.set(TOKEN_COOKIE_NAME, token, COOKIE_OPTIONS);
    }
};

export const getAuthTokenCookie = (): string | undefined => {
    if (typeof window !== "undefined") {
        return Cookies.get(TOKEN_COOKIE_NAME);
    }
    return undefined;
};

export const removeAuthTokenCookie = (): void => {
    if (typeof window !== "undefined") {
        Cookies.remove(TOKEN_COOKIE_NAME, { path: "/" });
    }
};

