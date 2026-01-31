/**
 * DTO (Data Transfer Objects) and Command Models for 10xCards API
 *
 * This file contains all the types used for API requests and responses,
 * derived from the database schema defined in src/db/database.types.ts
 */

import type { Database } from "./db/database.types";

// ============================================================================
// DATABASE ENTITY TYPE ALIASES
// ============================================================================

// Extract Row types from database schema
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type FlashcardRow = Database["public"]["Tables"]["flashcards"]["Row"];
export type DeckRow = Database["public"]["Tables"]["decks"]["Row"];
export type TagRow = Database["public"]["Tables"]["tags"]["Row"];
export type ReviewLogRow = Database["public"]["Tables"]["review_logs"]["Row"];
export type SystemSettingRow = Database["public"]["Tables"]["system_settings"]["Row"];
export type UserDailyUsageRow = Database["public"]["Tables"]["user_daily_usage"]["Row"];
export type FlashcardBackupRow = Database["public"]["Tables"]["flashcard_backups"]["Row"];
export type CardDeckRow = Database["public"]["Tables"]["card_decks"]["Row"];
export type CardTagRow = Database["public"]["Tables"]["card_tags"]["Row"];

// Extract Insert types from database schema
export type ProfileInsert = Database["public"]["Tables"]["profiles"]["Insert"];
export type FlashcardInsert = Database["public"]["Tables"]["flashcards"]["Insert"];
export type DeckInsert = Database["public"]["Tables"]["decks"]["Insert"];
export type TagInsert = Database["public"]["Tables"]["tags"]["Insert"];
export type ReviewLogInsert = Database["public"]["Tables"]["review_logs"]["Insert"];
export type SystemSettingInsert = Database["public"]["Tables"]["system_settings"]["Insert"];
export type UserDailyUsageInsert = Database["public"]["Tables"]["user_daily_usage"]["Insert"];

// Extract Update types from database schema
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];
export type FlashcardUpdate = Database["public"]["Tables"]["flashcards"]["Update"];
export type DeckUpdate = Database["public"]["Tables"]["decks"]["Update"];
export type TagUpdate = Database["public"]["Tables"]["tags"]["Update"];
export type SystemSettingUpdate = Database["public"]["Tables"]["system_settings"]["Update"];

// Enums from database
export type CardState = Database["public"]["Enums"]["card_state"];
export type ReviewRating = Database["public"]["Enums"]["review_rating"];
export type UserRole = Database["public"]["Enums"]["user_role"];

// ============================================================================
// COMMON TYPES
// ============================================================================

/**
 * Standard pagination metadata for list endpoints
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

/**
 * Standard success response
 */
export interface SuccessResponse {
  success: true;
  message: string;
}

/**
 * Standard error response
 */
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  timestamp: string;
}

// ============================================================================
// AUTHENTICATION DTOs
// ============================================================================

/**
 * User session information DTO
 * Derived from auth.users and profiles table
 */
export interface SessionUserDTO {
  id: string;
  email: string;
  role: UserRole;
}

/**
 * Session status response DTO
 * Endpoint: GET /api/auth/session
 */
export interface SessionResponseDTO {
  authenticated: boolean;
  user?: SessionUserDTO;
}

/**
 * Logout response DTO
 * Endpoint: POST /api/auth/logout
 */
export type LogoutResponseDTO = SuccessResponse;

// ============================================================================
// USER DTOs AND COMMANDS
// ============================================================================

/**
 * User profile DTO
 * Derived from: ProfileRow + email from auth.users
 * Endpoint: GET /api/users/me
 */
export interface UserProfileDTO {
  id: string;
  email: string;
  role: UserRole;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

/**
 * Command for updating user preferences
 * Endpoint: PATCH /api/users/me
 */
export interface UpdateUserPreferencesCommand {
  preferences: Record<string, unknown>;
}

/**
 * User preferences update response DTO
 * Endpoint: PATCH /api/users/me
 */
export interface UpdateUserPreferencesResponseDTO {
  id: string;
  preferences: Record<string, unknown>;
  updated_at: string;
}

/**
 * User daily limits DTO
 * Derived from: UserDailyUsageRow + system_settings
 * Endpoint: GET /api/users/me/limits
 */
export interface UserLimitsDTO {
  date: string;
  tokens: {
    used: number;
    limit: number;
    remaining: number;
  };
  generations: {
    used: number;
    limit: number;
    remaining: number;
  };
  reset_at: string;
}

/**
 * Single usage record DTO
 * Derived from: UserDailyUsageRow
 */
export interface UsageRecordDTO {
  date: string;
  token_count: number;
  generation_count: number;
}

/**
 * User usage history DTO
 * Endpoint: GET /api/users/me/usage
 */
export interface UsageHistoryDTO {
  usage: UsageRecordDTO[];
}

// ============================================================================
// TAG DTOs AND COMMANDS
// ============================================================================

/**
 * Tag DTO
 * Derived from: TagRow
 * Used in multiple endpoints
 */
export interface TagDTO {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

/**
 * Tags list response DTO
 * Endpoint: GET /api/tags
 */
export interface TagsListResponseDTO {
  tags: TagDTO[];
}

/**
 * Command for creating a new tag (admin only)
 * Endpoint: POST /api/tags
 */
export interface CreateTagCommand {
  name: string;
  is_active?: boolean;
}

/**
 * Command for updating a tag (admin only)
 * Endpoint: PATCH /api/tags/:id
 */
export interface UpdateTagCommand {
  name?: string;
  is_active?: boolean;
}

// ============================================================================
// FLASHCARD DTOs AND COMMANDS
// ============================================================================

/**
 * Source metadata for AI-generated flashcards
 * Used for anti-hallucination validation
 */
export interface SourceMetadata {
  excerpt: string;
  offsets: {
    start: number;
    end: number;
  };
}

/**
 * Minimal tag reference (used in flashcard DTOs)
 */
export interface TagReference {
  id: string;
  name: string;
}

/**
 * Minimal deck reference (used in flashcard DTOs)
 */
export interface DeckReference {
  id: string;
  name: string;
}

/**
 * Flashcard list item DTO
 * Derived from: FlashcardRow + related tags
 * Endpoint: GET /api/flashcards (list)
 */
export interface FlashcardListItemDTO {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  state: CardState;
  due: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Flashcard detail DTO with full information
 * Derived from: FlashcardRow + related tags and decks + backup status
 * Endpoint: GET /api/flashcards/:id
 */
export interface FlashcardDetailDTO {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  decks: DeckReference[];
  source_metadata: SourceMetadata | null;
  generation_batch_id: string | null;
  state: CardState;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  last_review: string | null;
  is_archived: boolean;
  has_backup: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Command for creating a new flashcard manually
 * Endpoint: POST /api/flashcards
 */
export interface CreateFlashcardCommand {
  front: string;
  back: string;
  tag_ids?: string[];
  deck_ids?: string[];
}

/**
 * Flashcard creation response DTO
 * Derived from: FlashcardRow + related tags
 * Endpoint: POST /api/flashcards
 */
export interface CreateFlashcardResponseDTO {
  id: string;
  front: string;
  back: string;
  tags: TagReference[];
  state: CardState;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Command for updating an existing flashcard
 * Endpoint: PATCH /api/flashcards/:id
 */
export interface UpdateFlashcardCommand {
  front?: string;
  back?: string;
  tag_ids?: string[];
}

/**
 * Command for AI flashcard generation
 * Endpoint: POST /api/flashcards/generate
 */
export interface GenerateFlashcardsCommand {
  input_text: string;
  language: string;
  count: number;
  available_tag_ids: string[];
}

/**
 * Generated flashcard preview (before saving)
 */
export interface GeneratedCardDTO {
  front: string;
  back: string;
  suggested_tags: TagReference[];
  source: SourceMetadata;
  estimated_difficulty: number;
}

/**
 * Remaining quota information
 */
export interface RemainingQuotaDTO {
  tokens: number;
  generations: number;
}

/**
 * AI generation response DTO
 * Endpoint: POST /api/flashcards/generate
 */
export interface GenerateFlashcardsResponseDTO {
  batch_id: string;
  cards: GeneratedCardDTO[];
  tokens_used: number;
  remaining_quota: RemainingQuotaDTO;
}

/**
 * Single card data for batch save
 */
export interface BatchCardData {
  front: string;
  back: string;
  tag_ids: string[];
  deck_ids?: string[];
  source_metadata: SourceMetadata;
}

/**
 * Command for saving multiple flashcards from AI batch
 * Endpoint: POST /api/flashcards/batch
 */
export interface SaveBatchCommand {
  batch_id: string;
  cards: BatchCardData[];
}

/**
 * Minimal saved card info
 */
export interface SavedCardDTO {
  id: string;
  front: string;
  back: string;
  state: CardState;
  created_at: string;
}

/**
 * Batch save response DTO
 * Endpoint: POST /api/flashcards/batch
 */
export interface SaveBatchResponseDTO {
  created: number;
  cards: SavedCardDTO[];
}

/**
 * Due cards DTO
 * Endpoint: GET /api/flashcards/due
 */
export interface DueCardsDTO {
  due_count: number;
  cards: FlashcardListItemDTO[];
}

// ============================================================================
// DECK DTOs AND COMMANDS
// ============================================================================

/**
 * Deck type: manual (explicit card selection) or dynamic (tag-based filter)
 */
export type DeckType = "manual" | "dynamic";

/**
 * Dynamic deck filter configuration
 */
export interface DeckFilter {
  tag_ids: string[];
}

/**
 * Deck list item DTO
 * Derived from: DeckRow + card count + type determination
 * Endpoint: GET /api/decks
 */
export interface DeckListItemDTO {
  id: string;
  name: string;
  description: string | null;
  type: DeckType;
  filter?: DeckFilter;
  card_count: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Deck detail DTO with additional stats
 * Derived from: DeckRow + card count + due count
 * Endpoint: GET /api/decks/:id
 */
export interface DeckDetailDTO {
  id: string;
  name: string;
  description: string | null;
  type: DeckType;
  filter?: DeckFilter;
  card_count: number;
  due_count: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Command for creating a manual deck
 * Endpoint: POST /api/decks (manual variant)
 */
export interface CreateManualDeckCommand {
  name: string;
  description?: string;
  type: "manual";
}

/**
 * Command for creating a dynamic deck
 * Endpoint: POST /api/decks (dynamic variant)
 */
export interface CreateDynamicDeckCommand {
  name: string;
  description?: string;
  type: "dynamic";
  filter: DeckFilter;
}

/**
 * Union type for deck creation commands
 */
export type CreateDeckCommand = CreateManualDeckCommand | CreateDynamicDeckCommand;

/**
 * Command for updating a deck
 * Endpoint: PATCH /api/decks/:id
 */
export interface UpdateDeckCommand {
  name?: string;
  description?: string;
  filter?: DeckFilter;
}

/**
 * Command for adding cards to a manual deck
 * Endpoint: POST /api/decks/:id/cards
 */
export interface AddCardsToDeckCommand {
  card_ids: string[];
}

/**
 * Add cards response DTO
 * Endpoint: POST /api/decks/:id/cards
 */
export interface AddCardsToDeckResponseDTO {
  added: number;
  deck_id: string;
  card_count: number;
}

/**
 * Remove card from deck response DTO
 * Endpoint: DELETE /api/decks/:id/cards/:card_id
 */
export interface RemoveCardFromDeckResponseDTO {
  success: true;
  message: string;
  card_count: number;
}

/**
 * Decks list response DTO
 * Endpoint: GET /api/decks
 */
export interface DecksListResponseDTO {
  decks: DeckListItemDTO[];
}

// ============================================================================
// SESSION DTOs AND COMMANDS (FSRS Learning)
// ============================================================================

/**
 * Command for creating a new learning session
 * Endpoint: POST /api/sessions
 */
export interface CreateSessionCommand {
  deck_id: string;
  max_cards?: number;
}

/**
 * Session creation response DTO
 * Endpoint: POST /api/sessions
 */
export interface CreateSessionResponseDTO {
  session_id: string;
  deck_id: string;
  deck_name: string;
  snapshot_card_ids: string[];
  total_cards: number;
  completed_cards: number;
  started_at: string;
}

/**
 * Session progress DTO
 * Endpoint: GET /api/sessions/:id
 */
export interface SessionDTO {
  session_id: string;
  deck_id: string;
  deck_name: string;
  total_cards: number;
  completed_cards: number;
  remaining_cards: number;
  started_at: string;
  last_activity_at: string;
}

/**
 * Card data for session review
 */
export interface SessionCardDTO {
  id: string;
  front: string;
  back: string;
  state: CardState;
  due: string | null;
}

/**
 * Progress info within session
 */
export interface SessionProgressDTO {
  current: number;
  total: number;
}

/**
 * Next card in session DTO
 * Endpoint: GET /api/sessions/:id/next
 */
export interface NextCardDTO {
  card: SessionCardDTO;
  progress: SessionProgressDTO;
}

/**
 * Command for submitting a card review
 * Endpoint: POST /api/sessions/:id/reviews
 */
export interface SubmitReviewCommand {
  card_id: string;
  rating: ReviewRating;
  review_duration?: number;
}

/**
 * FSRS card state after review
 */
export interface FSRSStateDTO {
  stability: number;
  difficulty: number;
  state: CardState;
  reps: number;
  lapses: number;
  due: string;
}

/**
 * Review result DTO
 * Endpoint: POST /api/sessions/:id/reviews
 */
export interface ReviewResultDTO {
  card_id: string;
  new_state: FSRSStateDTO;
  next_review: string;
  review_logged: boolean;
}

/**
 * Session completion response DTO
 * Endpoint: POST /api/sessions/:id/complete
 */
export interface CompleteSessionDTO {
  session_id: string;
  completed_cards: number;
  total_cards: number;
  started_at: string;
  completed_at: string;
  duration_seconds: number;
}

// ============================================================================
// REVIEW LOG DTOs
// ============================================================================

/**
 * FSRS state snapshot (stored in review logs)
 */
export interface FSRSStateSnapshot {
  stability: number;
  difficulty: number;
  state: CardState;
  reps: number;
  lapses: number;
}

/**
 * Review log DTO
 * Derived from: ReviewLogRow
 * Endpoint: GET /api/review-logs
 */
export interface ReviewLogDTO {
  id: string;
  card_id: string | null;
  rating: ReviewRating;
  state_before: FSRSStateSnapshot;
  state_after: FSRSStateSnapshot;
  review_duration: number | null;
  created_at: string;
}

// ============================================================================
// ADMIN DTOs AND COMMANDS
// ============================================================================

/**
 * System setting DTO
 * Derived from: SystemSettingRow
 * Endpoint: GET /api/admin/settings
 */
export interface SystemSettingDTO {
  key: string;
  value: Record<string, unknown>;
  description: string | null;
  updated_at: string;
}

/**
 * System settings list response DTO
 * Endpoint: GET /api/admin/settings
 */
export interface SystemSettingsListDTO {
  settings: SystemSettingDTO[];
}

/**
 * Command for updating/creating system setting
 * Endpoint: PUT /api/admin/settings/:key
 */
export interface UpdateSystemSettingCommand {
  value: Record<string, unknown>;
  description?: string;
}

/**
 * System statistics DTO
 * Endpoint: GET /api/admin/stats
 */
export interface SystemStatsDTO {
  period: {
    from: string;
    to: string;
  };
  users: {
    total: number;
    active_last_7_days: number;
    new_this_period: number;
  };
  flashcards: {
    total: number;
    ai_generated: number;
    manual: number;
    acceptance_rate: number;
  };
  usage: {
    total_tokens: number;
    total_generations: number;
    avg_tokens_per_user: number;
    avg_generations_per_user: number;
  };
  reviews: {
    total: number;
    avg_per_user: number;
    rating_distribution: {
      again: number;
      hard: number;
      good: number;
      easy: number;
    };
  };
}

/**
 * Flashcard reset response DTO (admin only)
 * Endpoint: POST /api/admin/flashcards/:id/reset
 */
export interface ResetFlashcardResponseDTO {
  id: string;
  state: CardState;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  due: string | null;
  last_review: string | null;
  reset_at: string;
}

// ============================================================================
// HEALTH & UTILITY DTOs
// ============================================================================

/**
 * Health check response DTO
 * Endpoint: GET /api/health
 */
export interface HealthCheckDTO {
  status: "healthy" | "unhealthy";
  timestamp: string;
  version: string;
  database: "connected" | "disconnected";
}

// ============================================================================
// RATE LIMITING DTOs
// ============================================================================

/**
 * Rate limit error details (included in 429 responses)
 */
export interface RateLimitErrorDTO extends ErrorResponse {
  error: {
    code: "RATE_LIMIT_EXCEEDED";
    message: string;
    details?: {
      reset_at: string;
      current_usage: {
        tokens: number;
        generations: number;
      };
    };
  };
}
