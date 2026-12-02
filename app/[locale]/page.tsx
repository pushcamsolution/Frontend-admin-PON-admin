"use client";
import React from "react";
import Dashboard from "../components/Dashboard";
import { EditAllSettingProvider } from "../context/EditAllSettingContext";
import AuthForm from "./auth/page";

export default function HomePage() {
    return (
        <>
            {/* <div className="background-blur-left" /> */}
            {/* <div className="background-blur-right" /> */}
            <EditAllSettingProvider>
                {/* <Dashboard /> */}
                <AuthForm />
            </EditAllSettingProvider>
        </>
    );
}


