"use client";

// Reports Navigation Shell connecting TopHeader + UserContext to nested Server Component routes
import type { ReactNode } from "react";
import TopHeader from "./top-header";
import StatusFooter from "./status-footer";
import { useUser } from "@/lib/user-context";

export default function ReportsShell({ children }: { children: ReactNode }) {
  const { user, userKey, setUserKey } = useUser();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 font-sans">
      <TopHeader
        currentUser={user}
        currentUserKey={userKey}
        onSelectUserKey={setUserKey}
        locationLabel={
          user.districtName
            ? `${user.districtName}, ${user.state || "India"} // Reports`
            : "Central Command // All-India Reports"
        }
      />
      <div className="flex-1 max-w-[1600px] w-full mx-auto p-3 sm:p-4 space-y-4">
        {children}
      </div>
      <StatusFooter />
    </div>
  );
}
