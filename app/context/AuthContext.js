"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useAppSelector, useAppDispatch } from "../store/hooks";
import { clearToken, setLoginResponse } from "../store/authSlice";
import { getAuthTokenCookie, removeAuthTokenCookie } from "../store/cookieUtils";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const token = useAppSelector((state) => state.auth.token);
  const dispatch = useAppDispatch();

  // Create a pre-configured axios instance
  const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL + "/api",
    // withCredentials: true, // Important for HttpOnly cookies
  });

  // Fetch user info from /me API
  const fetchUser = async () => {
    try {
      if (typeof window !== "undefined" && token) {
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        const res = await api.get("/user-profile");
        setUser(res.data?.data);
      } else {
        setUser(null);
      }
    } catch (err) {
      console.log(err);
      setUser(null); // If token invalid or not logged in
      // Clear token if invalid
      if (token) {
        dispatch(clearToken());
        removeAuthTokenCookie(); // Clear cookie as well
      }
    } finally {
      setLoading(false);
    }
  };

  // Check for token in cookies on mount and restore to Redux if needed
  useEffect(() => {
    if (!token && typeof window !== "undefined") {
      const cookieToken = getAuthTokenCookie();
      if (cookieToken) {
        // Restore token from cookie to Redux
        dispatch(setLoginResponse({ token: cookieToken }));
      }
    }
    // eslint-disable-next-line
  }, []);

  // Auto-fetch user on app load or when token changes
  useEffect(() => {
    // fetchUser();
    // eslint-disable-next-line
  }, [token]);

  const logout = async () => {
    try {
      if (typeof window !== "undefined" && token) {
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        await api.post("/logout");
      }
      dispatch(clearToken());
      removeAuthTokenCookie(); // Clear cookie
      setUser(null);
    } catch (err) {
      console.error("Logout Error:", err);

      // Clear token even if logout fails
      dispatch(clearToken());
      removeAuthTokenCookie(); // Clear cookie
      setUser(null);

      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }

      if (err.request) {
        throw new Error("No response from server. Please try again later.");
      }

      throw new Error("Something went wrong during logout. Please try again.");
    }
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        logout,
        api,
        setUser,
        fetchUser,
        isProfileOpen,
        setIsProfileOpen,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use AuthContext
export const useAuth = () => useContext(AuthContext);
