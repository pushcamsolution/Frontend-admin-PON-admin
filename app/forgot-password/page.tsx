"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import axios from "axios";
import { isValidEmail } from "../common/data";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      setMessage("Please enter your email address");
      return;
    }

    if (!isValidEmail(email)) {
      setMessage("Please enter a valid email address");
      return;
    }

    setIsLoading(true);
    setMessage("");

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/forgot-password`,
        { email, userType: "user" }
      );
      if (response.data?.success === true) {
        setMessage(
          "Reset link has been sent to your email. You will receive a password reset link shortly."
        );
        setEmail(""); // Clear the email field
        setIsSubmitted(true); // Mark as submitted
      } else {
        throw new Error(response.data?.message);
      }
    } catch (error: any) {
      console.error("Password reset error:", error);
      // Still show the success message even on error (for security reasons)
      setMessage(
        error.response?.data?.message ||
        "Something went wrong! Check your email for a password reset link."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="relative h-screen w-full overflow-hidden">
        <div
          className="absolute top-1/2 left-[-500px] -translate-y-1/2 w-[600px] h-[600px] rounded-full 
                  bg-[#7300FF]  blur-[60px] pointer-events-none"
        />

        <div
          className="absolute top-1/2 right-[-500px] -translate-y-1/2 w-[600px] h-[600px] rounded-full 
                  bg-[#7300FF] blur-[60px] pointer-events-none"
        />
        <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 h-[-webkit-fill-available]">
          <motion.div
            className="max-w-lg w-full space-y-6 bg-org-light p-6 sm:p-8 rounded-[33px] z-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="w-full sm:w-auto text-center">
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                    Reset your password
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Enter your email address and we'll send you a link to reset
                    your password.
                  </p>
                </div>
              </div>
            </motion.div>

            {message && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`px-4 py-3 rounded relative ${message.includes("error")
                    ? "bg-red-100/80 border border-red-400/50 text-red-700"
                    : "bg-primary/10 border border-primary/20 text-primary/90"
                  }`}
                role="alert"
              >
                <span className="block sm:inline">{message}</span>
              </motion.div>
            )}

            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.2 }}
              >
                <div>
                  <motion.div
                    whileHover={{ scale: 1.01 }}
                    whileFocus={{ scale: 1.01 }}
                  >
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                      placeholder="your@email.com"
                    />
                  </motion.div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.3 }}
              >
                <motion.button
                  type="submit"
                  disabled={isLoading || isSubmitted}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-[33px] text-lg font-semibold text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading
                    ? "Sending..."
                    : isSubmitted
                      ? "Link Sent!"
                      : "Send reset link"}
                </motion.button>
              </motion.div>
            </form>

            <motion.div
              className="text-center text-sm"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.4 }}
            >
              <Link
                href="/auth?mode=login"
                className="font-medium text-primary hover:text-primary/80 transition-colors duration-200"
              >
                Back to sign in
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </>
  );
};

export default ForgotPassword;
