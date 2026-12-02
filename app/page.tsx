"use client";
import React, { useRef, useState } from "react";
import dynamic from "next/dynamic";

const Dashboard = dynamic(() => import("./components/Dashboard"), {
  ssr: false,
  loading: () => <div>Loading...</div>
});

export default function Home() {
  return (
    <div>
      <div className="relative w-full">
        <div className="background-blur-left" />

        <div className="background-blur-right" />

        {/* <div className="relative flex items-center justify-center h-full"> */}
        <Dashboard />
        {/* </div> */}
      </div>
    </div>
  );
}
