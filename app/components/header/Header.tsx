"use client";
import { useEffect, useRef, useState } from "react";
import { IoMoonOutline } from "react-icons/io5";
import { BsTranslate } from "react-icons/bs";
import { FaAngleDown } from "react-icons/fa6";
import Link from "next/link";
import { usePathname, useRouter, useParams } from "next/navigation";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import { clearToken } from "../../store/authSlice";
import { removeAuthTokenCookie } from "../../store/cookieUtils";
import axios from "axios";
import { useTranslations } from "next-intl";

export default function Header() {
  const [isDark, setIsDark] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const t = useTranslations();
  const pathname = usePathname();
  const params = useParams();
  const locale = (params?.locale as string) || pathname?.split('/')[1] || 'en';

  const router = useRouter();
  const dispatch = useAppDispatch();

  // Function to get the path with new locale while preserving the current route
  const getLocalizedPath = (newLocale: string) => {
    if (!pathname) return `/${newLocale}`;

    // Remove the current locale from pathname
    const pathWithoutLocale = pathname.replace(/^\/[^/]+/, '') || '/';

    // If path is just '/', return the locale root
    if (pathWithoutLocale === '/') {
      return `/${newLocale}`;
    }

    // Return new locale + the rest of the path
    return `/${newLocale}${pathWithoutLocale}`;
  };

  // Get auth data from Redux
  const token = useAppSelector((state) => state.auth.token);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const user = useAppSelector((state) => state.auth.loginResponse);

  // Extract user from loginResponse (user data might be directly in loginResponse or in loginResponse.user)
  // Since login response spreads all data, user fields might be directly in loginResponse
  // console.log("user", user)
  // Logout function
  const handleLogout = async () => {
    try {
      if (typeof window !== "undefined" && token) {
        const api = axios.create({
          // baseURL: process.env.NEXT_PUBLIC_API_BASE_URL + "/api",
          baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ,

        });
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        await api.post("/logout");
      }
    } catch (err) {
      console.error("Logout Error:", err);
      // Continue with logout even if API call fails
    } finally {
      dispatch(clearToken());
      removeAuthTokenCookie();
      setIsProfileOpen(false);
      router.push(`/${locale}`);
      
    }
  };

  // Get user initial for avatar
  const getUserInitial = () => {
    if (user?.fullName) {
      return user.fullName.charAt(0).toUpperCase();
    }
    if (user?.name) {
      return user.name.charAt(0).toUpperCase();
    }
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return "U";
  };
  const toggleDarkMode = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle("dark");
  };
  const headerRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updatePadding = () => {
      if (headerRef.current) {
        const headerHeight = headerRef.current.offsetHeight;
        document.body.style.paddingTop = `${headerHeight}px`;
      }
    };

    updatePadding(); // set initially
    window.addEventListener("resize", updatePadding); // update on resize

    return () => window.removeEventListener("resize", updatePadding);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target as Node) &&
        isProfileOpen
      ) {
        setIsProfileOpen(false);
      }
    };

    if (isProfileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isProfileOpen]);
  return (
    <header ref={headerRef} className="w-full text-white fixed top-0 left-0 z-[99] bg-[#080716]">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 md:px-6">
        <div className="flex justify-between items-center py-2 sm:py-3 md:py-4">
          {/* Logo */}
          <div
            className="text-lg sm:text-xl md:text-2xl tracking-wide cursor-pointer"
            onClick={() => router.push("/")}
          >
            <span className="text-org font-extrabold">POT</span>
            <span className="text-white">OF</span>
            <span className="text-org font-extrabold">NAMES</span>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-2 sm:gap-4 md:gap-6 relative">
            {/* Dark Mode Toggle */}
            <button
              onClick={toggleDarkMode}
              className="flex items-center gap-1 sm:gap-2 transition cursor-pointer"
            >
              <IoMoonOutline className="inline w-5 h-5 sm:w-7 sm:h-7" />

              <span className="hidden md:block font-bold text-sm sm:text-base">{t("dark")}</span>
            </button>

            {/* Language Selector */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsLangOpen(!isLangOpen);
                  setIsProfileOpen(false);
                }}
                className="flex items-center gap-1 sm:gap-2 transition cursor-pointer"
              >
                <BsTranslate className="inline w-5 h-5 sm:w-7 sm:h-7" />

                {/* current locale is part of pathname: /[locale]/...; we derive label by pathname */}
                <span className="hidden md:block font-bold text-sm sm:text-base">
                  {pathname?.startsWith("/de")
                    ? t("languageGerman")
                    : pathname?.startsWith("/ar")
                      ? t("languageArabic")
                      : t("languageEnglish")}
                </span>
                {/* <ChevronDown className="h-4 w-4" /> */}
              </button>

              {isLangOpen && (
                <div className="absolute top-[30px] right-0 mt-2 w-32 bg-[#141321] border border-gray-700 rounded-lg shadow-lg z-[1000]">
                  <ul className="py-1">
                    <Link href={getLocalizedPath('en')}>
                      <li className="px-4 py-2 hover:bg-gray-700 cursor-pointer text-sm">
                        {t("languageEnglish")}
                      </li>
                    </Link>
                    <Link href={getLocalizedPath('de')}>
                      <li className="px-4 py-2 hover:bg-gray-700 cursor-pointer text-sm">
                        {t("languageGerman")}
                      </li>
                    </Link>
                    <Link href={getLocalizedPath('ar')}>
                      <li className="px-4 py-2 hover:bg-gray-700 cursor-pointer text-sm">
                        {t("languageArabic")}
                      </li>
                    </Link>
                  </ul>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            {isAuthenticated && (user?.userId) && (
              <div ref={profileDropdownRef} className="relative flex items-center gap-1 sm:gap-2">
                <button
                  onClick={() => {
                    setIsProfileOpen(!isProfileOpen);
                    setIsLangOpen(false);
                  }}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-org border-2 border-white hover:ring-2 hover:ring-org transition cursor-pointer flex items-center justify-center text-white font-bold text-sm sm:text-base"
                >
                  {getUserInitial()}
                </button>
                <FaAngleDown
                  className="inline cursor-pointer w-3 h-3 sm:w-4 sm:h-4"
                  onClick={() => {
                    setIsProfileOpen(!isProfileOpen);
                    setIsLangOpen(false);
                  }}
                />

                {isProfileOpen && (
                  <div className="absolute z-[1000] top-[40px] right-0 mt-2 w-48 sm:w-56 bg-[#141321] border border-gray-700 rounded-lg shadow-lg">
                    <ul className="py-2">
                      <li
                        className="px-4 py-2.5 hover:bg-gray-700 cursor-pointer text-sm sm:text-base transition-colors"
                        onClick={() => {
                          setIsProfileOpen(false);
                          router.push(`/${locale}/profile`);
                        }}
                      >
                        {t("myProfile")}
                      </li>
                      <li
                        className="px-4 py-2.5 hover:bg-gray-700 cursor-pointer text-sm sm:text-base transition-colors"
                        onClick={() => {
                          setIsProfileOpen(false);
                          router.push(`/${locale}/live`);
                        }}
                      >
                        {t("liveEvent")}
                      </li>
                      <li
                        className="px-4 py-2.5 hover:bg-gray-700 cursor-pointer text-red-500 text-sm sm:text-base transition-colors border-t border-gray-700 mt-1"
                        onClick={handleLogout}
                      >
                        {t("logout")}
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            )}
            {!isAuthenticated && (
              <div>
                <Link href={`/${locale}/auth?mode=login`}>
                  <button className="border-2 border-white rounded-xl px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 bg-transparent hover:bg-white hover:text-black font-bold duration-500 text-xs sm:text-sm md:text-base">
                    {t("login")}
                  </button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
