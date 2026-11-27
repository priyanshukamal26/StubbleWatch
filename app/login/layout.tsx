// SYLLABUS: Metadata API (Next.js Unit V)
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Authority Sign In",
  description:
    "Role-Based Access Control (RBAC) portal for Central Command coordinators and District Nodal Officers.",
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
