"use client";

// Reports Navigation Shell connecting TopHeader + UserContext to nested Server Component routes
import type { ReactNode } from "react";
import TopHeader from "./top-header";
import { useUser } from "@/lib/user-context";

export default function ReportsShell({ children }: { children: ReactNode }) {
  const { user } = useUser();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#141413] font-sans selection:bg-[#141413] selection:text-[#FAF9F5]">
      <TopHeader currentUser={user} />
      <div className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-5 space-y-4">
        {children}
      </div>
    </div>
  );
}
