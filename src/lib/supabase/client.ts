"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { supabaseAnonKey, supabaseUrl } from "./env";

/** Browser client. Only used for auth; data goes through the service layer. */
export const createClient = () => createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
