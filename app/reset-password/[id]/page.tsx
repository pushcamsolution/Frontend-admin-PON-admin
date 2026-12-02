"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import axios from "axios";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";

const ResetPassword = () => {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" }); // success/error
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || !confirmNewPassword) {
      setMessage({
        text: "Please enter both new password and confirm password",
        type: "error",
      });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setMessage({ text: "Passwords do not match", type: "error" });
      return;
    }

    if (!id) {
      setMessage({ text: "Invalid or expired reset id", type: "error" });
      return;
    }

    if (newPassword.length < 8) {
      setMessage({
        text: "Password must be at least 8 characters long",
        type: "error",
      });
      return;
    }

    setIsLoading(true);
    setMessage({ text: "", type: "" });

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/reset-password`,
        {
          token: id,
          password: newPassword,
          confirmPassword: confirmNewPassword,
        }
      );

      setMessage({
        text: response.data?.message,
        type: "success",
      });

      // Clear form
      setNewPassword("");
      setConfirmNewPassword("");
      setTimeout(() => {
        router.push("/auth?mode=login");
      }, 2500);
    } catch (error: any) {
      console.error("Password reset error:", error);
      setMessage({
        text:
          error.response?.data?.message ||
          "Failed to reset password. Please try again.",
        type: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPasswordChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    if (name === "password") {
      setNewPassword(value);
    } else if (name === "confirmPassword") {
      setConfirmNewPassword(value);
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
                </div>
              </div>
            </motion.div>

            {message.text && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`px-4 py-3 rounded relative ${
                  message.type === "error"
                    ? "bg-red-100/80 border border-red-400/50 text-red-700"
                    : "bg-primary/10 border border-primary/20 text-primary/90"
                }`}
                role="alert"
              >
                <span className="block sm:inline">{message.text}</span>
              </motion.div>
            )}

            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.2 }}
              >
                <div className="rounded-md space-y-4">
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
                        <input
                          id="register-password"
                          name="password"
                          type="password"
                          required
                          value={newPassword}
                          onChange={handleResetPasswordChange}
                          className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                          placeholder="Password"
                        />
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
                        <input
                          id="confirm-password"
                          name="confirmPassword"
                          type="password"
                          required
                          value={confirmNewPassword}
                          onChange={handleResetPasswordChange}
                          className="appearance-none block w-full px-6 py-3  rounded-full placeholder-secondary/30 focus:outline-none focus:ring-primary/50 focus:border-primary bg-white"
                          placeholder="Confirm Password"
                        />
                      </motion.div>
                    </motion.div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.3 }}
              >
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-[33px] text-lg font-semibold text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Resetting..." : "Reset Password"}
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

export default ResetPassword;
