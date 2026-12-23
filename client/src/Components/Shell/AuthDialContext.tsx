"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type AuthDialStatus = "idle" | "error" | "success";

interface AuthDialContextValue {
  progress: number;
  status: AuthDialStatus;
  setProgress: (value: number) => void;
  setStatus: (value: AuthDialStatus) => void;
}

const AuthDialContext = createContext<AuthDialContextValue>({
  progress: 0.45,
  status: "idle",
  setProgress: () => {},
  setStatus: () => {},
});

export function AuthDialProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(0.45);
  const [status, setStatus] = useState<AuthDialStatus>("idle");

  return (
    <AuthDialContext.Provider value={{ progress, status, setProgress, setStatus }}>
      {children}
    </AuthDialContext.Provider>
  );
}

export function useAuthDial() {
  return useContext(AuthDialContext);
}
