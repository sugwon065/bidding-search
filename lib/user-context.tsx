"use client";

import { createContext, useContext } from "react";
import type { User } from "@/lib/client-store";

export const UserContext = createContext<User | null>(null);
export const useUser = () => useContext(UserContext)!;
