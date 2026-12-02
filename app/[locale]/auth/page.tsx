"use client";

import axios from "axios";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import React, { useState, useEffect, Suspense } from "react";
import { isValidEmail } from "../../common/data";
import { IoEyeSharp } from "react-icons/io5";
import { FaEyeSlash } from "react-icons/fa6";
import { FaGoogle } from "react-icons/fa6";
import { FaXTwitter } from "react-icons/fa6";
import { FaFacebookSquare } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import { useAppDispatch } from "../../store/hooks";
import { setLoginResponse } from "../../store/authSlice";
import { setAuthTokenCookie } from "../../store/cookieUtils";

import { useSession, signIn, signOut } from "next-auth/react";

function AuthFormContent() {
    const session = useSession();
    const sessionData = session?.data;
    const router = useRouter();
    const params = useParams();
    const locale = params?.locale as string || "en";
    const searchParams = useSearchParams();
    const [activeTab, setActiveTab] = useState<"login" | "register">("login");
    // const { fetchUser } = useAuth();
    const dispatch = useAppDispatch();
    // Update active tab when URL changes

    useEffect(() => {
        const mode = searchParams.get("mode");
        if (mode === "signup") {
            setActiveTab("register");
        } else {
            setActiveTab("login");
        }
    }, [searchParams]);

    // Login form state
    const [loginData, setLoginData] = useState({
        email: "",
        password: "",
    });

    // Register form state
    const [registerData, setRegisterData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        agreeToTerms: false,
    });

    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [showRegisterPassword, setShowRegisterPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setLoginData((prev) => ({
            ...prev,
            [name]: value,
        }));
        setError("");
    };

    const handleRegisterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setRegisterData((prev) => ({
            ...prev,
            [name]:
                type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
        }));
        setError("");
    };

    const handleTabChange = (tab: "login" | "register") => {
        setActiveTab(tab);
        router.push(`/${locale}/auth?mode=${tab === "login" ? "login" : "signup"}`);
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!loginData.email || !loginData.password) {
            setError("Please fill in all fields");
            return;
        }

        if (!isValidEmail(loginData.email)) {
            setError("Please enter a valid email address");
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            const response = await axios.post(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/login`,
                {
                    email: loginData.email.trim(),
                    password: loginData.password,
                    userType: "admin",
                }
            );


            // Store the full response in Redux
            const loginResponse = {
                token: response.data?.data?.token,
                ...response.data?.data, // Include all other response data
            };
            dispatch(setLoginResponse(loginResponse));

            // Store token in cookie
            if (loginResponse.token) {
                setAuthTokenCookie(loginResponse.token);
            }

            // fetchUser();

            // Check for redirect parameter from middleware
            const redirect = searchParams.get("redirect");
            if (redirect) {
                router.push(redirect);
            } else {
                // Redirect to home page after successful login
                // router.push(`/${locale}`);
                router.push(`/${locale}/dashboard`);
            }
            // router.refresh(); // Refresh to update auth state
        } catch (error: any) {
            console.error("Login error:", error);
            setError(
                error.response?.data?.message ||
                error.message ||
                "Login failed. Please try again."
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!isValidEmail(registerData.email)) {
            setError("Please enter a valid email address");
            return;
        }

        if (registerData.password !== registerData.confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        if (registerData.password.length < 8) {
            setError("Password must be at least 8 characters long");
            return;
        }

        if (!registerData.agreeToTerms) {
            setError("Please agree to the terms and conditions");
            return;
        }
        if (registerData.name.trim().length < 3) {
            setError("Name must be at least 3 characters long");
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            const r = await axios.post(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/signup`,
                {
                    fullName: registerData.name.trim(),
                    email: registerData.email.trim(),
                    password: registerData.password,
                    confirmPassword: registerData.confirmPassword,
                    userType: "user",
                }
            );

            // Show success message
            if (r.data?.data?.id) {
                setError(
                    "We have sent a verification link. Please verify your profile."
                );
            } else {
                setError("Registration failed. Please try again.");
            }

            // Clear form
            setRegisterData({
                name: "",
                email: "",
                password: "",
                confirmPassword: "",
                agreeToTerms: false,
            });

            // Switch to login tab after a short delay
            setTimeout(() => {
                handleTabChange("login");
                setError("");
            }, 6500);
        } catch (error: any) {
            console.error("Registration error:", error);
            setError(
                error.response?.data?.message ||
                error.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <div className="relative w-full h-screen overflow-hidden">
                <div
                    className="absolute top-1/2 left-[-500px] -translate-y-1/2 w-[600px] h-[600px] rounded-full 
              bg-[#7300FF]  blur-[60px] pointer-events-none"
                />

                <div
                    className="absolute top-1/2 right-[-500px] -translate-y-1/2 w-[600px] h-[600px] rounded-full 
              bg-[#7300FF] blur-[60px] pointer-events-none"
                />
                <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 h-[-webkit-fill-available]">
                    <div className="max-w-lg w-full bg-org-light py-8 px-12 rounded-[33px] shadow-md z-10">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            {activeTab === "login" ? (
                                <h1 className="text-[35px] my-2 font-semibold text-center">
                                    Login to Your Account
                                </h1>
                            ) : (
                                <h1 className="text-[35px] my-2 font-semibold text-center">
                                    Sign Up to Your Account
                                </h1>
                            )}
                        </motion.div>

                        {/* Tabs */}
                        <motion.div
                            className="flex border-b border-gray-200 mb-6"
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: 0.1 }}
                        >
                            <button
                                onClick={() => handleTabChange("login")}
                                className={`flex-1 py-4 px-1 text-center border-b-2 font-medium text-sm ${activeTab === "login"
                                    ? "border-primary text-primary"
                                    : "border-transparent text-secondary/60 hover:text-secondary hover:border-secondary/30"
                                    } transition-colors duration-200`}
                            >
                                Sign in
                            </button>
                            <button
                                onClick={() => handleTabChange("register")}
                                className={`flex-1 py-4 px-1 text-center border-b-2 font-medium text-sm ${activeTab === "register"
                                    ? "border-primary text-primary"
                                    : "border-transparent text-secondary/60 hover:text-secondary hover:border-secondary/30"
                                    } transition-colors duration-200`}
                            >
                                Register
                            </button>
                        </motion.div>

                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="bg-red-100/80 border border-red-400/50 text-red-700 px-4 py-3 rounded relative mb-4"
                                role="alert"
                            >
                                <span className="block sm:inline">{error}</span>
                            </motion.div>
                        )}

                        {/* Login Form */}
                        {activeTab === "login" && (
                            <form className="space-y-6" onSubmit={handleLogin}>
                                <div className="rounded-md space-y-8">
                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.3, delay: 0.2 }}
                                    >
                                        <motion.div
                                            whileHover={{ scale: 1.01 }}
                                            whileFocus={{ scale: 1.01 }}
                                        >
                                            <input
                                                id="login-email"
                                                name="email"
                                                type="email"
                                                autoComplete="email"
                                                required
                                                value={loginData.email}
                                                onChange={handleLoginChange}
                                                className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                                                placeholder="Login"
                                            />
                                        </motion.div>
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ duration: 0.3, delay: 0.25 }}
                                    >
                                        <motion.div
                                            whileHover={{ scale: 1.01 }}
                                            whileFocus={{ scale: 1.01 }}
                                        >
                                            <div className="relative">
                                                <input
                                                    id="login-password"
                                                    name="password"
                                                    type={showLoginPassword ? "text" : "password"}
                                                    autoComplete="current-password"
                                                    required
                                                    value={loginData.password}
                                                    onChange={handleLoginChange}
                                                    className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                                                    placeholder="Password"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowLoginPassword((p) => !p)}
                                                    className="absolute inset-y-0 right-0 px-3 flex items-center text-secondary/60 hover:text-secondary focus:outline-none"
                                                    aria-label={
                                                        showLoginPassword
                                                            ? "Hide password"
                                                            : "Show password"
                                                    }
                                                >
                                                    {showLoginPassword ? (
                                                        // Eye-off icon
                                                        <FaEyeSlash size={20} />
                                                    ) : (
                                                        // Eye icon
                                                        <IoEyeSharp size={20} />
                                                    )}
                                                </button>
                                            </div>
                                        </motion.div>
                                    </motion.div>
                                </div>

                                <motion.div
                                    className="flex items-center justify-between"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.3, delay: 0.3 }}
                                >
                                    <div className="flex items-center space-x-2">
                                        <input
                                            type="checkbox"
                                            id="rememberMe"
                                            className="text-sm text-gray-600"
                                        />
                                        <div className="text-sm text-gray-600">Remember me</div>
                                    </div>
                                    <Link
                                        href={`/${locale}/forgot-password`}
                                        className="text-sm text-primary hover:text-secondary p-0 h-auto transition-colors duration-200"
                                    >
                                        Forgot password?
                                    </Link>
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.3, delay: 0.4 }}
                                >
                                    <motion.button
                                        type="submit"
                                        disabled={isLoading}
                                        whileHover={{ scale: 1.01 }}
                                        whileTap={{ scale: 0.99 }}
                                        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-[33px] text-lg font-semibold text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isLoading ? "Signing in..." : "Sign in"}
                                    </motion.button>

                                    <h1 className="text-center text-[#666666] text-xl mt-3">
                                        OR Continue with
                                    </h1>
                                    <div className="flex items-center justify-center gap-8 mt-3">
                                        <Image
                                            src="/auth/google.svg"
                                            alt="google"
                                            width={22}
                                            onClick={() => signIn("google")}
                                            height={22}
                                            className="hover:scale-125 cursor-pointer"
                                        />
                                        <Image
                                            src="/auth/fb.svg"
                                            className="hover:scale-125 cursor-pointer"
                                            alt="fb"
                                            width={22}
                                            height={22}
                                            onClick={() => signIn("facebook")}
                                        />
                                        <Image
                                            src="/auth/x.svg"
                                            className="hover:scale-125 cursor-pointer"
                                            alt="x"
                                            width={22}
                                            height={22}
                                            onClick={() => signIn("twitter")}
                                        />
                                    </div>
                                </motion.div>
                            </form>
                        )}

                        {/* Register Form */}
                        {activeTab === "register" && (
                            <form className="space-y-6" onSubmit={handleRegister}>
                                <div className="rounded-md space-y-8">
                                    <div>
                                        <motion.div
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ duration: 0.3, delay: 0.2 }}
                                        >
                                            <motion.div
                                                whileHover={{ scale: 1.01 }}
                                                whileFocus={{ scale: 1.01 }}
                                            >
                                                <input
                                                    id="register-name"
                                                    name="name"
                                                    type="text"
                                                    required
                                                    value={registerData.name}
                                                    onChange={handleRegisterChange}
                                                    className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                                                    placeholder="John Doe"
                                                />
                                            </motion.div>
                                        </motion.div>
                                    </div>

                                    <div>
                                        <motion.div
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ duration: 0.3, delay: 0.25 }}
                                        >
                                            <motion.div
                                                whileHover={{ scale: 1.01 }}
                                                whileFocus={{ scale: 1.01 }}
                                            >
                                                <input
                                                    id="register-email"
                                                    name="email"
                                                    type="email"
                                                    autoComplete="email"
                                                    required
                                                    value={registerData.email}
                                                    onChange={handleRegisterChange}
                                                    className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                                                    placeholder="your@email.com"
                                                />
                                            </motion.div>
                                        </motion.div>
                                    </div>

                                    <div>
                                        <motion.div
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ duration: 0.3, delay: 0.3 }}
                                        >
                                            <motion.div
                                                whileHover={{ scale: 1.01 }}
                                                whileFocus={{ scale: 1.01 }}
                                            >
                                                <div className="relative">
                                                    <input
                                                        id="register-password"
                                                        name="password"
                                                        type={showRegisterPassword ? "text" : "password"}
                                                        required
                                                        value={registerData.password}
                                                        onChange={handleRegisterChange}
                                                        className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                                                        placeholder="Password"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowRegisterPassword((p) => !p)}
                                                        className="absolute inset-y-0 right-0 px-3 flex items-center text-secondary/60 hover:text-secondary focus:outline-none"
                                                        aria-label={
                                                            showRegisterPassword
                                                                ? "Hide password"
                                                                : "Show password"
                                                        }
                                                    >
                                                        {showRegisterPassword ? (
                                                            <FaEyeSlash size={20} />
                                                        ) : (
                                                            <IoEyeSharp size={20} />
                                                        )}
                                                    </button>
                                                </div>
                                            </motion.div>
                                        </motion.div>
                                    </div>

                                    <div>
                                        <motion.div
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ duration: 0.3, delay: 0.35 }}
                                        >
                                            <motion.div
                                                whileHover={{ scale: 1.01 }}
                                                whileFocus={{ scale: 1.01 }}
                                            >
                                                <div className="relative">
                                                    <input
                                                        id="confirm-password"
                                                        name="confirmPassword"
                                                        type={showConfirmPassword ? "text" : "password"}
                                                        required
                                                        value={registerData.confirmPassword}
                                                        onChange={handleRegisterChange}
                                                        className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                                                        placeholder="Confirm Password"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowConfirmPassword((p) => !p)}
                                                        className="absolute inset-y-0 right-0 px-3 flex items-center text-secondary/60 hover:text-secondary focus:outline-none"
                                                        aria-label={
                                                            showConfirmPassword
                                                                ? "Hide password"
                                                                : "Show password"
                                                        }
                                                    >
                                                        {showConfirmPassword ? (
                                                            <FaEyeSlash size={20} />
                                                        ) : (
                                                            <IoEyeSharp size={20} />
                                                        )}
                                                    </button>
                                                </div>
                                            </motion.div>
                                        </motion.div>
                                    </div>
                                </div>

                                <motion.div
                                    className="space-y-2"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.3, delay: 0.5 }}
                                >
                                    <div className="flex items-start space-x-2">
                                        <input
                                            type="checkbox"
                                            id="agreeToTerms"
                                            checked={registerData.agreeToTerms}
                                            onChange={(e) =>
                                                setRegisterData((prev) => ({
                                                    ...prev,
                                                    agreeToTerms: e.target.checked,
                                                }))
                                            }
                                            className="mt-1"
                                        />
                                        <div className="text-sm text-gray-600 leading-relaxed">
                                            I agree to the{" "}
                                            <Link
                                                href={`/${locale}/terms-condition`}
                                                className="text-primary hover:text-secondary p-0 h-auto text-sm transition-colors duration-200"
                                            >
                                                Terms of Service
                                            </Link>{" "}
                                            and{" "}
                                            <Link
                                                href={`/${locale}/privacy-policy`}
                                                className="text-primary hover:text-secondary p-0 h-auto text-sm transition-colors duration-200"
                                            >
                                                Privacy Policy
                                            </Link>
                                        </div>
                                    </div>
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.3, delay: 0.5 }}
                                >
                                    <motion.button
                                        type="submit"
                                        disabled={isLoading}
                                        whileHover={{ scale: 1.01 }}
                                        whileTap={{ scale: 0.99 }}
                                        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-[33px] text-lg font-semibold text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isLoading ? "Creating account..." : "Create account"}
                                    </motion.button>
                                </motion.div>
                                <h1 className="text-center text-[#666666] text-xl mb-3">
                                    OR Continue with
                                </h1>
                                <div className="flex items-center justify-center gap-8 mt-3">
                                    <Image
                                        src="/auth/google.svg"
                                        alt="google"
                                        width={22}
                                        height={22}
                                        onClick={() => signIn("google")}
                                        className="hover:scale-125 cursor-pointer"
                                    />
                                    <Image
                                        className="hover:scale-125 cursor-pointer"
                                        src="/auth/fb.svg"
                                        alt="fb"
                                        width={22}
                                        height={22}
                                        onClick={() => signIn("facebook")}
                                    />
                                    <Image
                                        className="hover:scale-125 cursor-pointer"
                                        src="/auth/x.svg"
                                        alt="x"
                                        width={22}
                                        height={22}
                                        onClick={() => signIn("twitter")}
                                    />
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

export default function AuthForm() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <AuthFormContent />
        </Suspense>
    );
}

