import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import i18n from "./next-intl.config";

const TOKEN_COOKIE_NAME = "auth_token";

// Public routes that don't require authentication
const publicRoutes = [
    "/auth",
    "/forgot-password",
    "/reset-password",
];

// Private routes that require authentication
const privateRoutes = [
    "/live",
];

// Check if a path is a public route
function isPublicRoute(pathname: string): boolean {
    // Normalize pathname - remove leading/trailing slashes for comparison
    const normalizedPath = pathname.startsWith("/") ? pathname : "/" + pathname;

    // Check exact matches (e.g., /auth)
    if (publicRoutes.some(route => normalizedPath === route || normalizedPath.startsWith(route + "/"))) {
        return true;
    }

    // Check localized public routes (e.g., /en/auth, /fr/auth)
    const pathSegments = normalizedPath.split("/").filter(Boolean);
    if (pathSegments.length >= 2) {
        const locale = pathSegments[0];
        const route = "/" + pathSegments.slice(1).join("/");
        if (publicRoutes.some(publicRoute => route === publicRoute || route.startsWith(publicRoute + "/"))) {
            return true;
        }
    }

    return false;
}

// Check if a path is a private route
function isPrivateRoute(pathname: string): boolean {
    // Normalize pathname - remove leading/trailing slashes for comparison
    const normalizedPath = pathname.startsWith("/") ? pathname : "/" + pathname;

    // Check exact matches (e.g., /live)
    if (privateRoutes.some(route => normalizedPath === route || normalizedPath.startsWith(route + "/"))) {
        return true;
    }

    // Check localized private routes (e.g., /en/live, /fr/live)
    const pathSegments = normalizedPath.split("/").filter(Boolean);
    if (pathSegments.length >= 2) {
        const locale = pathSegments[0];
        const route = "/" + pathSegments.slice(1).join("/");
        // Check if the route (without locale) matches any private route
        if (privateRoutes.some(privateRoute => {
            return route === privateRoute || route.startsWith(privateRoute + "/");
        })) {
            return true;
        }
    }

    return false;
}

// Check if user is authenticated
function isAuthenticated(request: NextRequest): boolean {
    const token = request.cookies.get(TOKEN_COOKIE_NAME);
    return !!token?.value;
}

// Get locale from pathname
function getLocaleFromPath(pathname: string): string {
    const supportedLocales = i18n.locales || ["en"];
    const pathSegments = pathname.split("/").filter(Boolean);

    // Check if first segment is a supported locale
    if (pathSegments.length > 0) {
        const possibleLocale = pathSegments[0];
        if (supportedLocales.includes(possibleLocale)) {
            return possibleLocale;
        }
    }
    return i18n.defaultLocale || "en"; // default locale
}

export default function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Skip middleware for API routes, static files, and Next.js internals
    if (
        pathname.startsWith("/api") ||
        pathname.startsWith("/_next") ||
        pathname.includes(".") ||
        pathname.startsWith("/favicon.ico")
    ) {
        return NextResponse.next();
    }

    // Check authentication BEFORE next-intl processes the route
    const authenticated = isAuthenticated(request);
    const isPublic = isPublicRoute(pathname);
    const isPrivate = isPrivateRoute(pathname);

    // Handle private routes - require authentication
    if (isPrivate && !authenticated) {
        const locale = getLocaleFromPath(pathname);
        const loginUrl = new URL(`/${locale}/auth?mode=login`, request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
    }

    // Handle public auth routes - redirect authenticated users to home
    if (isPublic && authenticated && (pathname.includes("/auth") || pathname === "/auth")) {
        const locale = getLocaleFromPath(pathname) || (i18n.defaultLocale || "en");
        const homeUrl = new URL(`/${locale}`, request.url);
        return NextResponse.redirect(homeUrl);
    }

    // Apply next-intl middleware for locale handling
    const intlMiddleware = createMiddleware(i18n as any);
    return intlMiddleware(request);
}

export const config = {
    matcher: ["/((?!api|_next|.*\\..*).*)"],
};


