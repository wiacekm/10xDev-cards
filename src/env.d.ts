/// <reference types="astro/client" />

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/database.types.ts";
import type { SessionUserDTO } from "./types.ts";

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient<Database>;
      user?: SessionUserDTO;
    }
  }
}

interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_KEY: string;
  readonly OPENROUTER_API_KEY: string;
  /** Optional: AI model for flashcard generation (default: openai/gpt-4o-mini) */
  readonly AI_MODEL?: string;
  /** Optional: enable Google OAuth on login page (default: false) */
  readonly ENABLE_GOOGLE_OAUTH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
