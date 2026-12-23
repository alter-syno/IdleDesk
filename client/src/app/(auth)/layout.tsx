import type { ReactNode } from "react";
import { AuthLayout } from "@/Components/Shell/AuthShell";

export default function AuthRouteGroupLayout({ children }: { children: ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
