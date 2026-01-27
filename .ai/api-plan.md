# REST API Plan - 10xCards

## 1. Resources

The API is structured around the following main resources, mapped to database tables:

| Resource | Database Table | Description |
|----------|---------------|-------------|
| **Users** | `profiles` | User profiles extending Supabase auth.users |
| **Flashcards** | `flashcards` | Main flashcard entities with FSRS state |
| **Tags** | `tags` | Global predefined tag list (admin-managed) |
| **Decks** | `decks` | Manual and dynamic deck collections |
| **Sessions** | *(ephemeral)* | FSRS learning sessions with deck snapshots |
| **Review Logs** | `review_logs` | Immutable history of review activities |
| **Admin Settings** | `system_settings` | Global system configuration |
| **Daily Usage** | `user_daily_usage` | Token and generation tracking per user/day |

---

## 2. Endpoints

### 2.1 Authentication

#### GET /api/auth/session
Check current user session status.

- **Authentication**: Optional
- **Query Parameters**: None
- **Request Body**: None
- **Response Body**:
```json
{
  "authenticated": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user"
  }
}
```
- **Success**: `200 OK`
- **Error**: `401 Unauthorized` - Invalid or expired session

#### POST /api/auth/logout
Logout current user and invalidate session.

- **Authentication**: Required
- **Request Body**: None
- **Response Body**:
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```
- **Success**: `200 OK`
- **Error**: `401 Unauthorized` - Not authenticated

---

### 2.2 Users

#### GET /api/users/me
Get current user profile.

- **Authentication**: Required
- **Query Parameters**: None
- **Request Body**: None
- **Response Body**:
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "role": "user",
  "preferences": {
    "language": "en",
    "theme": "dark"
  },
  "created_at": "2026-01-27T10:00:00Z",
  "updated_at": "2026-01-27T10:00:00Z"
}
```
- **Success**: `200 OK`
- **Error**: 
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Profile not found

#### PATCH /api/users/me
Update current user profile preferences.

- **Authentication**: Required
- **Request Body**:
```json
{
  "preferences": {
    "language": "pl",
    "theme": "light"
  }
}
```
- **Response Body**:
```json
{
  "id": "uuid",
  "preferences": {
    "language": "pl",
    "theme": "light"
  },
  "updated_at": "2026-01-27T11:00:00Z"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Invalid preferences format
  - `422 Unprocessable Entity` - Validation failed

#### DELETE /api/users/me
Permanently delete user account and all associated data.

- **Authentication**: Required
- **Headers**: 
  - `X-Confirm-Deletion: true` (required for safety)
- **Request Body**: None
- **Response Body**:
```json
{
  "success": true,
  "message": "Account and all data permanently deleted"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Missing confirmation header
  - `409 Conflict` - Deletion in progress

#### GET /api/users/me/limits
Get current daily usage limits and remaining quota.

- **Authentication**: Required
- **Query Parameters**: None
- **Request Body**: None
- **Response Body**:
```json
{
  "date": "2026-01-27",
  "tokens": {
    "used": 45000,
    "limit": 100000,
    "remaining": 55000
  },
  "generations": {
    "used": 5,
    "limit": 50,
    "remaining": 45
  },
  "reset_at": "2026-01-28T00:00:00Z"
}
```
- **Success**: `200 OK`
- **Error**: `401 Unauthorized` - Not authenticated

#### GET /api/users/me/usage
Get detailed usage history for current user.

- **Authentication**: Required
- **Query Parameters**:
  - `days` (optional): Number of days to retrieve (default: 7, max: 90)
- **Request Body**: None
- **Response Body**:
```json
{
  "usage": [
    {
      "date": "2026-01-27",
      "token_count": 45000,
      "generation_count": 5
    },
    {
      "date": "2026-01-26",
      "token_count": 78000,
      "generation_count": 12
    }
  ]
}
```
- **Success**: `200 OK`
- **Error**: `401 Unauthorized` - Not authenticated

---

### 2.3 Flashcards

#### GET /api/flashcards
List flashcards with filtering, search, and pagination.

- **Authentication**: Required
- **Query Parameters**:
  - `page` (optional): Page number (default: 1)
  - `limit` (optional): Items per page (default: 20, max: 100)
  - `q` (optional): Search query for front field
  - `tags` (optional): Comma-separated tag IDs to filter
  - `deck_id` (optional): Filter by deck ID
  - `state` (optional): Filter by FSRS state ('new', 'learning', 'review', 'relearning')
  - `archived` (optional): Include archived cards (default: false)
  - `sort` (optional): Sort field ('created_at', 'updated_at', 'due') with direction (e.g., 'created_at:desc')
- **Request Body**: None
- **Response Body**:
```json
{
  "data": [
    {
      "id": "uuid",
      "front": "What is FSRS?",
      "back": "Free Spaced Repetition Scheduler - an algorithm for optimal review timing",
      "tags": [
        {
          "id": "uuid",
          "name": "learning"
        }
      ],
      "state": "review",
      "due": "2026-01-28T10:00:00Z",
      "created_at": "2026-01-20T10:00:00Z",
      "updated_at": "2026-01-27T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "total_pages": 8
  }
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Invalid query parameters

#### GET /api/flashcards/:id
Get single flashcard by ID with full details.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Flashcard UUID
- **Query Parameters**: None
- **Request Body**: None
- **Response Body**:
```json
{
  "id": "uuid",
  "front": "What is FSRS?",
  "back": "Free Spaced Repetition Scheduler",
  "tags": [
    {
      "id": "uuid",
      "name": "learning"
    }
  ],
  "decks": [
    {
      "id": "uuid",
      "name": "Computer Science"
    }
  ],
  "source_metadata": {
    "excerpt": "FSRS is an algorithm...",
    "offsets": {
      "start": 0,
      "end": 50
    }
  },
  "generation_batch_id": "uuid",
  "state": "review",
  "stability": 2.5,
  "difficulty": 0.3,
  "reps": 5,
  "lapses": 0,
  "due": "2026-01-28T10:00:00Z",
  "last_review": "2026-01-27T10:00:00Z",
  "is_archived": false,
  "has_backup": true,
  "created_at": "2026-01-20T10:00:00Z",
  "updated_at": "2026-01-27T10:00:00Z"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Flashcard not found or not owned by user

#### POST /api/flashcards
Create a new flashcard manually.

- **Authentication**: Required
- **Request Body**:
```json
{
  "front": "What is TypeScript?",
  "back": "A typed superset of JavaScript",
  "tag_ids": ["uuid1", "uuid2"],
  "deck_ids": ["uuid1"]
}
```
- **Response Body**:
```json
{
  "id": "uuid",
  "front": "What is TypeScript?",
  "back": "A typed superset of JavaScript",
  "tags": [
    {
      "id": "uuid1",
      "name": "programming"
    }
  ],
  "state": "new",
  "stability": 0,
  "difficulty": 0,
  "reps": 0,
  "lapses": 0,
  "due": null,
  "created_at": "2026-01-27T11:00:00Z",
  "updated_at": "2026-01-27T11:00:00Z"
}
```
- **Success**: `201 Created`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Missing required fields
  - `422 Unprocessable Entity` - Validation failed (e.g., invalid tag IDs)

#### PATCH /api/flashcards/:id
Update an existing flashcard.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Flashcard UUID
- **Request Body** (all fields optional):
```json
{
  "front": "Updated question",
  "back": "Updated answer",
  "tag_ids": ["uuid1", "uuid2"]
}
```
- **Response Body**: Same as GET /api/flashcards/:id
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Flashcard not found or not owned by user
  - `400 Bad Request` - Invalid request body
  - `422 Unprocessable Entity` - Validation failed

**Note**: Updating front or back fields triggers backup creation (24h TTL).

#### DELETE /api/flashcards/:id
Soft delete a flashcard (sets is_archived flag).

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Flashcard UUID
- **Request Body**: None
- **Response Body**:
```json
{
  "success": true,
  "message": "Flashcard archived successfully"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Flashcard not found or not owned by user

#### POST /api/flashcards/:id/rollback
Restore flashcard to previous version from backup.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Flashcard UUID
- **Request Body**: None
- **Response Body**: Same as GET /api/flashcards/:id
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Flashcard not found, not owned by user, or no backup available
  - `410 Gone` - Backup expired (>24h)

#### POST /api/flashcards/generate
Generate flashcards using AI from provided text.

- **Authentication**: Required
- **Request Body**:
```json
{
  "input_text": "Long text content to generate flashcards from...",
  "language": "en",
  "count": 10,
  "available_tag_ids": ["uuid1", "uuid2", "uuid3"]
}
```
- **Response Body**:
```json
{
  "batch_id": "uuid",
  "cards": [
    {
      "front": "Generated question?",
      "back": "Generated answer",
      "suggested_tags": [
        {
          "id": "uuid1",
          "name": "programming"
        }
      ],
      "source": {
        "excerpt": "Relevant text from input...",
        "offsets": {
          "start": 150,
          "end": 250
        }
      },
      "estimated_difficulty": 0.3
    }
  ],
  "tokens_used": 2500,
  "remaining_quota": {
    "tokens": 52500,
    "generations": 44
  }
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Invalid request (missing input_text, invalid count)
  - `422 Unprocessable Entity` - Validation failed (text too long, count exceeds limit)
  - `429 Too Many Requests` - Daily limit exceeded
    ```json
    {
      "error": "Daily generation limit exceeded",
      "reset_at": "2026-01-28T00:00:00Z",
      "current_usage": {
        "tokens": 100000,
        "generations": 50
      }
    }
    ```

**Note**: This endpoint does NOT save cards to database - it only generates previews.

#### POST /api/flashcards/batch
Save multiple flashcards from AI generation batch.

- **Authentication**: Required
- **Request Body**:
```json
{
  "batch_id": "uuid",
  "cards": [
    {
      "front": "Question (possibly edited)",
      "back": "Answer (possibly edited)",
      "tag_ids": ["uuid1", "uuid2"],
      "deck_ids": ["uuid1"],
      "source_metadata": {
        "excerpt": "Source text",
        "offsets": {
          "start": 150,
          "end": 250
        }
      }
    }
  ]
}
```
- **Response Body**:
```json
{
  "created": 8,
  "cards": [
    {
      "id": "uuid",
      "front": "Question",
      "back": "Answer",
      "state": "new",
      "created_at": "2026-01-27T11:00:00Z"
    }
  ]
}
```
- **Success**: `201 Created`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Invalid batch_id or missing required fields
  - `422 Unprocessable Entity` - Validation failed (source excerpt not in original input_text)

**Note**: Source validation ensures anti-hallucination by verifying excerpts exist in the original input_text associated with batch_id.

#### GET /api/flashcards/due
Get flashcards due for review (for quick stateless access).

- **Authentication**: Required
- **Query Parameters**:
  - `deck_id` (optional): Filter by specific deck
  - `limit` (optional): Max cards to return (default: 20, max: 100)
- **Request Body**: None
- **Response Body**:
```json
{
  "due_count": 45,
  "cards": [
    {
      "id": "uuid",
      "front": "Question",
      "back": "Answer",
      "state": "review",
      "due": "2026-01-27T09:00:00Z"
    }
  ]
}
```
- **Success**: `200 OK`
- **Error**: `401 Unauthorized` - Not authenticated

---

### 2.4 Tags

#### GET /api/tags
List all active tags.

- **Authentication**: Required
- **Query Parameters**:
  - `include_inactive` (optional): Include inactive tags (admin only, default: false)
- **Request Body**: None
- **Response Body**:
```json
{
  "tags": [
    {
      "id": "uuid",
      "name": "programming",
      "is_active": true,
      "created_at": "2026-01-15T10:00:00Z"
    },
    {
      "id": "uuid",
      "name": "mathematics",
      "is_active": true,
      "created_at": "2026-01-15T10:00:00Z"
    }
  ]
}
```
- **Success**: `200 OK`
- **Error**: `401 Unauthorized` - Not authenticated

#### POST /api/tags
Create a new tag (admin only).

- **Authentication**: Required (admin role)
- **Request Body**:
```json
{
  "name": "science",
  "is_active": true
}
```
- **Response Body**:
```json
{
  "id": "uuid",
  "name": "science",
  "is_active": true,
  "created_at": "2026-01-27T11:00:00Z"
}
```
- **Success**: `201 Created`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `409 Conflict` - Tag name already exists
  - `400 Bad Request` - Missing or invalid name

#### PATCH /api/tags/:id
Update a tag (admin only).

- **Authentication**: Required (admin role)
- **Path Parameters**:
  - `id`: Tag UUID
- **Request Body**:
```json
{
  "name": "computer-science",
  "is_active": false
}
```
- **Response Body**: Same as POST /api/tags
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `404 Not Found` - Tag not found
  - `409 Conflict` - New name already exists

#### DELETE /api/tags/:id
Delete a tag (admin only).

- **Authentication**: Required (admin role)
- **Path Parameters**:
  - `id`: Tag UUID
- **Request Body**: None
- **Response Body**:
```json
{
  "success": true,
  "message": "Tag deleted successfully"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `404 Not Found` - Tag not found

**Note**: Deleting a tag removes all card_tags associations (CASCADE).

---

### 2.5 Decks

#### GET /api/decks
List all decks for current user.

- **Authentication**: Required
- **Query Parameters**:
  - `include_archived` (optional): Include archived decks (default: false)
  - `type` (optional): Filter by type ('manual' or 'dynamic')
- **Request Body**: None
- **Response Body**:
```json
{
  "decks": [
    {
      "id": "uuid",
      "name": "Computer Science Basics",
      "description": "Fundamental CS concepts",
      "type": "manual",
      "card_count": 45,
      "is_archived": false,
      "created_at": "2026-01-20T10:00:00Z",
      "updated_at": "2026-01-27T10:00:00Z"
    },
    {
      "id": "uuid",
      "name": "Programming Tags",
      "description": "All cards tagged with programming",
      "type": "dynamic",
      "filter": {
        "tag_ids": ["uuid1", "uuid2"]
      },
      "card_count": 67,
      "is_archived": false,
      "created_at": "2026-01-22T10:00:00Z",
      "updated_at": "2026-01-27T10:00:00Z"
    }
  ]
}
```
- **Success**: `200 OK`
- **Error**: `401 Unauthorized` - Not authenticated

#### GET /api/decks/:id
Get single deck with details.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Deck UUID
- **Query Parameters**: None
- **Request Body**: None
- **Response Body**:
```json
{
  "id": "uuid",
  "name": "Computer Science Basics",
  "description": "Fundamental CS concepts",
  "type": "manual",
  "card_count": 45,
  "due_count": 12,
  "is_archived": false,
  "created_at": "2026-01-20T10:00:00Z",
  "updated_at": "2026-01-27T10:00:00Z"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Deck not found or not owned by user

#### POST /api/decks
Create a new deck (manual or dynamic).

- **Authentication**: Required
- **Request Body** (Manual Deck):
```json
{
  "name": "Biology 101",
  "description": "Introduction to biology",
  "type": "manual"
}
```
- **Request Body** (Dynamic Deck):
```json
{
  "name": "All Programming",
  "description": "Cards tagged with programming",
  "type": "dynamic",
  "filter": {
    "tag_ids": ["uuid1", "uuid2"]
  }
}
```
- **Response Body**: Same as GET /api/decks/:id
- **Success**: `201 Created`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Missing required fields or invalid type
  - `422 Unprocessable Entity` - Invalid filter for dynamic deck

#### PATCH /api/decks/:id
Update a deck.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Deck UUID
- **Request Body** (all fields optional):
```json
{
  "name": "Updated name",
  "description": "Updated description",
  "filter": {
    "tag_ids": ["uuid1"]
  }
}
```
- **Response Body**: Same as GET /api/decks/:id
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Deck not found or not owned by user
  - `400 Bad Request` - Invalid request body

#### DELETE /api/decks/:id
Soft delete a deck (sets is_archived flag).

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Deck UUID
- **Request Body**: None
- **Response Body**:
```json
{
  "success": true,
  "message": "Deck archived successfully"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Deck not found or not owned by user

#### POST /api/decks/:id/cards
Add cards to a manual deck.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Deck UUID
- **Request Body**:
```json
{
  "card_ids": ["uuid1", "uuid2", "uuid3"]
}
```
- **Response Body**:
```json
{
  "added": 3,
  "deck_id": "uuid",
  "card_count": 48
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Deck not found or not owned by user
  - `400 Bad Request` - Invalid card IDs or deck is not manual type
  - `422 Unprocessable Entity` - Some cards not owned by user

#### DELETE /api/decks/:id/cards/:card_id
Remove a card from a manual deck.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Deck UUID
  - `card_id`: Card UUID to remove
- **Request Body**: None
- **Response Body**:
```json
{
  "success": true,
  "message": "Card removed from deck",
  "card_count": 47
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Deck, card, or association not found
  - `400 Bad Request` - Deck is not manual type

---

### 2.6 Learning Sessions (FSRS)

#### POST /api/sessions
Create a new learning session with deck snapshot.

- **Authentication**: Required
- **Request Body**:
```json
{
  "deck_id": "uuid",
  "max_cards": 20
}
```
- **Response Body**:
```json
{
  "session_id": "uuid",
  "deck_id": "uuid",
  "deck_name": "Computer Science Basics",
  "snapshot_card_ids": ["uuid1", "uuid2", "uuid3"],
  "total_cards": 12,
  "completed_cards": 0,
  "started_at": "2026-01-27T11:00:00Z"
}
```
- **Success**: `201 Created`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Deck not found or not owned by user
  - `400 Bad Request` - No due cards available in deck

**Note**: For dynamic decks, this creates a snapshot of current matching cards that remains fixed throughout the session.

#### GET /api/sessions/:id
Get session details and progress.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Session UUID
- **Request Body**: None
- **Response Body**:
```json
{
  "session_id": "uuid",
  "deck_id": "uuid",
  "deck_name": "Computer Science Basics",
  "total_cards": 12,
  "completed_cards": 7,
  "remaining_cards": 5,
  "started_at": "2026-01-27T11:00:00Z",
  "last_activity_at": "2026-01-27T11:15:00Z"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Session not found or not owned by user

#### GET /api/sessions/:id/next
Get next card in the learning session.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Session UUID
- **Request Body**: None
- **Response Body**:
```json
{
  "card": {
    "id": "uuid",
    "front": "What is polymorphism?",
    "back": "The ability of objects to take multiple forms...",
    "state": "review",
    "due": "2026-01-27T09:00:00Z"
  },
  "progress": {
    "current": 8,
    "total": 12
  }
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Session not found or not owned by user
  - `410 Gone` - Session completed (no more cards)

#### POST /api/sessions/:id/reviews
Submit a review for a card in the session.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Session UUID
- **Request Body**:
```json
{
  "card_id": "uuid",
  "rating": "good",
  "review_duration": 15000
}
```
- **Response Body**:
```json
{
  "card_id": "uuid",
  "new_state": {
    "stability": 3.2,
    "difficulty": 0.28,
    "state": "review",
    "reps": 6,
    "lapses": 0,
    "due": "2026-01-30T11:00:00Z"
  },
  "next_review": "2026-01-30T11:00:00Z",
  "review_logged": true
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Session or card not found
  - `400 Bad Request` - Invalid rating or card not in session snapshot
  - `422 Unprocessable Entity` - Invalid rating value

**Valid rating values**: 'manual', 'again', 'hard', 'good', 'easy'

**Note**: This endpoint updates FSRS state and creates an immutable review_log entry with before/after state snapshots.

#### POST /api/sessions/:id/complete
Mark session as complete.

- **Authentication**: Required
- **Path Parameters**:
  - `id`: Session UUID
- **Request Body**: None
- **Response Body**:
```json
{
  "session_id": "uuid",
  "completed_cards": 12,
  "total_cards": 12,
  "started_at": "2026-01-27T11:00:00Z",
  "completed_at": "2026-01-27T11:25:00Z",
  "duration_seconds": 1500
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `404 Not Found` - Session not found or not owned by user
  - `409 Conflict` - Session already completed

---

### 2.7 Review Logs

#### GET /api/review-logs
Get review history for analytics.

- **Authentication**: Required
- **Query Parameters**:
  - `card_id` (optional): Filter by specific card
  - `from` (optional): Start date (ISO 8601)
  - `to` (optional): End date (ISO 8601)
  - `page` (optional): Page number (default: 1)
  - `limit` (optional): Items per page (default: 50, max: 200)
- **Request Body**: None
- **Response Body**:
```json
{
  "data": [
    {
      "id": "uuid",
      "card_id": "uuid",
      "rating": "good",
      "state_before": {
        "stability": 2.5,
        "difficulty": 0.3,
        "state": "review",
        "reps": 5,
        "lapses": 0
      },
      "state_after": {
        "stability": 3.2,
        "difficulty": 0.28,
        "state": "review",
        "reps": 6,
        "lapses": 0
      },
      "review_duration": 15000,
      "created_at": "2026-01-27T11:15:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 234,
    "total_pages": 5
  }
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `400 Bad Request` - Invalid date format

**Note**: Review logs are immutable and cannot be updated or deleted.

---

### 2.8 Admin

#### GET /api/admin/settings
Get all system settings (admin only).

- **Authentication**: Required (admin role)
- **Query Parameters**: None
- **Request Body**: None
- **Response Body**:
```json
{
  "settings": [
    {
      "key": "daily_token_limit_per_user",
      "value": {
        "limit": 100000
      },
      "description": "Daily AI token limit per user",
      "updated_at": "2026-01-15T10:00:00Z"
    },
    {
      "key": "daily_generation_limit_per_user",
      "value": {
        "limit": 50
      },
      "description": "Daily flashcard generation limit per user",
      "updated_at": "2026-01-15T10:00:00Z"
    },
    {
      "key": "max_cards_per_batch",
      "value": {
        "limit": 20
      },
      "description": "Maximum flashcards per AI generation batch",
      "updated_at": "2026-01-15T10:00:00Z"
    },
    {
      "key": "max_session_cards",
      "value": {
        "limit": 100
      },
      "description": "Maximum cards per learning session",
      "updated_at": "2026-01-15T10:00:00Z"
    }
  ]
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin

#### GET /api/admin/settings/:key
Get specific system setting (admin only).

- **Authentication**: Required (admin role)
- **Path Parameters**:
  - `key`: Setting key
- **Request Body**: None
- **Response Body**:
```json
{
  "key": "daily_token_limit_per_user",
  "value": {
    "limit": 100000
  },
  "description": "Daily AI token limit per user",
  "updated_at": "2026-01-15T10:00:00Z"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `404 Not Found` - Setting not found

#### PUT /api/admin/settings/:key
Update or create system setting (admin only).

- **Authentication**: Required (admin role)
- **Path Parameters**:
  - `key`: Setting key
- **Request Body**:
```json
{
  "value": {
    "limit": 150000
  },
  "description": "Updated daily token limit"
}
```
- **Response Body**: Same as GET /api/admin/settings/:key
- **Success**: `200 OK` (updated) or `201 Created` (new setting)
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `400 Bad Request` - Invalid value format

#### DELETE /api/admin/settings/:key
Delete a system setting (admin only).

- **Authentication**: Required (admin role)
- **Path Parameters**:
  - `key`: Setting key
- **Request Body**: None
- **Response Body**:
```json
{
  "success": true,
  "message": "Setting deleted successfully"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `404 Not Found` - Setting not found

#### GET /api/admin/stats
Get system-wide statistics (admin only).

- **Authentication**: Required (admin role)
- **Query Parameters**:
  - `from` (optional): Start date for stats (ISO 8601)
  - `to` (optional): End date for stats (ISO 8601)
- **Request Body**: None
- **Response Body**:
```json
{
  "period": {
    "from": "2026-01-20T00:00:00Z",
    "to": "2026-01-27T23:59:59Z"
  },
  "users": {
    "total": 1250,
    "active_last_7_days": 823,
    "new_this_period": 45
  },
  "flashcards": {
    "total": 145000,
    "ai_generated": 108750,
    "manual": 36250,
    "acceptance_rate": 0.78
  },
  "usage": {
    "total_tokens": 25000000,
    "total_generations": 8500,
    "avg_tokens_per_user": 20000,
    "avg_generations_per_user": 6.8
  },
  "reviews": {
    "total": 67000,
    "avg_per_user": 53.6,
    "rating_distribution": {
      "again": 0.12,
      "hard": 0.18,
      "good": 0.55,
      "easy": 0.15
    }
  }
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `400 Bad Request` - Invalid date format

#### POST /api/admin/flashcards/:id/reset
Reset FSRS schedule for a flashcard (admin only, for debugging).

- **Authentication**: Required (admin role)
- **Path Parameters**:
  - `id`: Flashcard UUID
- **Request Body**: None
- **Response Body**:
```json
{
  "id": "uuid",
  "state": "new",
  "stability": 0,
  "difficulty": 0,
  "reps": 0,
  "lapses": 0,
  "due": null,
  "last_review": null,
  "reset_at": "2026-01-27T11:30:00Z"
}
```
- **Success**: `200 OK`
- **Error**:
  - `401 Unauthorized` - Not authenticated
  - `403 Forbidden` - Not an admin
  - `404 Not Found` - Flashcard not found

---

### 2.9 Health & Utility

#### GET /api/health
Health check endpoint.

- **Authentication**: None
- **Query Parameters**: None
- **Request Body**: None
- **Response Body**:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-27T11:30:00Z",
  "version": "1.0.0",
  "database": "connected"
}
```
- **Success**: `200 OK`
- **Error**: `503 Service Unavailable` - System unhealthy

---

## 3. Authentication and Authorization

### Authentication Mechanism

**OAuth 2.0 with Google** (via Supabase Auth)

1. **Client-side flow**:
   - User clicks "Sign in with Google"
   - Frontend redirects to Supabase Auth URL
   - User authenticates with Google
   - Supabase returns JWT access token and refresh token
   - Frontend stores tokens securely (httpOnly cookies recommended)

2. **API Authentication**:
   - All authenticated endpoints require `Authorization: Bearer <jwt_token>` header
   - Middleware validates JWT signature and expiration
   - JWT contains user claims: `user_id`, `email`, `role`
   - Invalid/expired tokens return `401 Unauthorized`

3. **Session Management**:
   - Access tokens expire after 1 hour (configurable in Supabase)
   - Refresh tokens expire after 30 days
   - Frontend automatically refreshes tokens using Supabase client
   - Logout invalidates refresh token server-side

### Authorization Model

**Role-Based Access Control (RBAC)** with Row Level Security (RLS)

1. **Roles**:
   - `user` (default): Standard user with access to own resources
   - `admin`: Elevated privileges for system management

2. **RLS Policies**:
   - Database enforces ownership via `user_id = auth.uid()` checks
   - All queries automatically filtered by RLS policies
   - Admin role bypasses user-level restrictions for management endpoints

3. **Authorization Rules**:

| Resource | Read | Create | Update | Delete | Special |
|----------|------|--------|--------|--------|---------|
| **Users** | Own only | Own (auto) | Own only | Own only | - |
| **Flashcards** | Own only | Own only | Own only | Own (soft) | Rollback (own) |
| **Tags** | All users | Admin only | Admin only | Admin only | - |
| **Decks** | Own only | Own only | Own only | Own (soft) | - |
| **Sessions** | Own only | Own only | N/A | N/A | - |
| **Review Logs** | Own only | Own (auto) | None | None | Immutable |
| **Admin Settings** | Admin only | Admin only | Admin only | Admin only | - |
| **Daily Usage** | Own only | Auto (RPC) | Auto (RPC) | None | Read-only for users |

4. **Implementation**:
   ```typescript
   // Middleware checks JWT and attaches user to request
   const user = await validateJWT(token);
   request.user = user;
   
   // RLS automatically filters queries
   // No additional checks needed for owned resources
   
   // Admin checks for privileged endpoints
   if (user.role !== 'admin') {
     throw new ForbiddenError('Admin access required');
   }
   ```

### Security Headers

All API responses include security headers:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`

---

## 4. Validation and Business Logic

### Input Validation

#### Flashcard Content Validation
- **front** and **back** fields:
  - Required, non-empty strings
  - Max length: 5000 characters each (configurable via admin settings)
  - Must be valid Markdown (no HTML tags allowed)
  - Sanitized server-side to prevent XSS
  
#### Source Metadata Validation (Anti-Hallucination)
- **excerpt**: 
  - Required for AI-generated cards
  - Must exist verbatim in original `input_text`
  - Max length: 500 characters
  
- **offsets**:
  - `start` and `end` must be valid integers
  - `0 <= start < end <= input_text.length`
  - `input_text.substring(start, end)` must equal `excerpt`
  
- **Validation occurs during**:
  - POST /api/flashcards/batch (when saving AI-generated cards)
  - Prevents hallucinated sources from being stored

#### FSRS State Validation
- **stability**: `float >= 0` (days until next review)
- **difficulty**: `0 <= float <= 1`
- **state**: enum `['new', 'learning', 'review', 'relearning']`
- **reps**: `integer >= 0` (total reviews)
- **lapses**: `integer >= 0` (times marked 'again')
- **due**: `timestamp or null` (null for 'new' cards)
- **last_review**: `timestamp or null`

**Database constraints enforce these rules** (CHECK constraints).

#### Tag and Deck Validation
- **Tag names**: 
  - 2-50 characters
  - Alphanumeric, hyphens, underscores only
  - Unique (case-insensitive)
  
- **Deck names**:
  - 1-100 characters
  - No uniqueness constraint (user can have duplicate names)
  
- **Dynamic deck filters**:
  - Must contain valid `tag_ids` array
  - All tag IDs must exist and be active

#### Token and Generation Limits
- **Enforcement before AI generation**:
  1. Query `user_daily_usage` for today's usage
  2. Get limits from `system_settings`
  3. Estimate tokens for current request
  4. Block if `current_usage + estimated > limit`
  5. Return `429 Too Many Requests` with reset time
  
- **Reset mechanism**:
  - Daily reset at `00:00 UTC`
  - No automatic cleanup (query filters by date)
  - Frontend shows countdown to reset

### Business Logic Rules

#### AI Flashcard Generation
1. **Input text processing**:
   - Min length: 100 characters
   - Max length: 50,000 characters (configurable)
   - Strip excessive whitespace
   - Detect language if not provided
   
2. **Generation constraints**:
   - Min cards: 1
   - Max cards per batch: 20 (configurable via admin settings)
   - Tags must be from predefined list only
   - Each card must have valid source reference
   
3. **Token estimation**:
   - Use tiktoken library for accurate counting
   - Formula: `~(input_text.length / 4) + (card_count * 200)`
   - Check against daily limit before calling AI API
   
4. **Post-generation**:
   - Increment `user_daily_usage.token_count` with actual usage
   - Increment `user_daily_usage.generation_count` by 1
   - Store `batch_id` with generated cards for tracking
   - Cards not saved until user confirms via POST /api/flashcards/batch

#### FSRS Algorithm Implementation
1. **Review rating mapping**:
   - `again`: Failed recall, reset stability
   - `hard`: Difficult recall, slight increase
   - `good`: Successful recall, normal increase
   - `easy`: Very easy recall, large increase
   - `manual`: Skip FSRS update (user-initiated review outside schedule)
   
2. **State transitions**:
   - `new` → `learning`: First review
   - `learning` → `review`: After successful reviews
   - `review` → `relearning`: When marked 'again'
   - `relearning` → `review`: After successful re-learning
   
3. **Snapshot logging**:
   - Capture full FSRS state before review
   - Apply FSRS algorithm
   - Capture full FSRS state after review
   - Store both in `review_logs` for debugging
   
4. **Deterministic updates**:
   - FSRS implementation must be deterministic
   - Same input state + rating → same output state
   - Unit tested with known examples
   - Admin can reset schedule if corrupted

#### Session Management
1. **Session creation**:
   - Query due cards from deck (or filtered by tags for dynamic decks)
   - Take snapshot of card IDs (fixed for session duration)
   - Limit to `max_cards` parameter or admin setting
   - Store session state (in-memory or short-lived DB table)
   
2. **During session**:
   - Only cards in initial snapshot can be reviewed
   - Even if new cards become due, they're not added mid-session
   - Session expires after 24 hours of inactivity
   
3. **Session completion**:
   - Mark all reviewed cards
   - Calculate session statistics
   - Clean up session state
   - Return summary to frontend

#### Rollback Logic
1. **Backup creation** (automatic via trigger):
   - Before every UPDATE on `flashcards` table
   - Only if `front` or `back` changed
   - Overwrites previous backup (1 level only)
   - Sets `valid_until = NOW() + INTERVAL '24 hours'`
   
2. **Rollback execution**:
   - Retrieve backup from `flashcard_backups`
   - Check `valid_until > NOW()`
   - Restore `front` and `back` from backup
   - Delete backup after restoration
   - If backup expired: return `410 Gone`
   
3. **Backup cleanup**:
   - Scheduled function `cleanup_expired_backups()`
   - Runs daily via pg_cron at 02:00 UTC
   - Deletes backups where `valid_until < NOW()`

#### Soft Delete Handling
1. **Flashcards**:
   - DELETE sets `is_archived = true`, keeps record
   - List endpoints filter `WHERE is_archived = false`
   - Include archived via `?archived=true` query param
   - Hard delete only on account deletion (cascade)
   
2. **Decks**:
   - Same soft delete pattern as flashcards
   - Archived decks don't appear in session creation
   
3. **Review logs**:
   - Never deleted (immutable audit trail)
   - ON DELETE SET NULL for `card_id` if flashcard deleted

#### Account Deletion
1. **Confirmation required**:
   - Header `X-Confirm-Deletion: true` must be present
   - Prevents accidental deletions
   
2. **Cascade deletion** (automatic via DB constraints):
   - `profiles` (user row)
   - All `flashcards` → also deletes from `card_decks`, `card_tags`, `flashcard_backups`
   - All `decks`
   - All `user_daily_usage` entries
   - All `review_logs`
   - Supabase `auth.users` entry (via API call)
   
3. **Process**:
   - Validate confirmation header
   - Start transaction
   - Delete from Supabase Auth
   - DB cascade handles rest via ON DELETE CASCADE
   - Commit transaction
   - Invalidate session tokens

### Error Response Format

All API errors follow consistent format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      "field": "additional context if applicable"
    }
  },
  "timestamp": "2026-01-27T11:30:00Z"
}
```

**Common error codes**:
- `UNAUTHORIZED`: 401 - Missing or invalid authentication
- `FORBIDDEN`: 403 - Insufficient permissions
- `NOT_FOUND`: 404 - Resource not found
- `VALIDATION_ERROR`: 422 - Request validation failed
- `RATE_LIMIT_EXCEEDED`: 429 - Too many requests
- `CONFLICT`: 409 - Resource conflict (e.g., duplicate name)
- `GONE`: 410 - Resource expired (e.g., backup TTL)
- `INTERNAL_ERROR`: 500 - Server error

### Rate Limiting

**Per-user rate limits** (enforced via middleware):
- API requests: 1000 per minute (prevents abuse)
- AI generation: Per daily token/generation limits (via business logic)

**Rate limit headers** (included in all responses):
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 847
X-RateLimit-Reset: 1706356800
```

**429 Response** when exceeded:
```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Daily AI generation limit reached.",
    "reset_at": "2026-01-28T00:00:00Z",
    "current_usage": {
      "tokens": 100000,
      "generations": 50
    }
  }
}
```

### Pagination

**Query parameters** for list endpoints:
- `page`: Page number (1-indexed, default: 1)
- `limit`: Items per page (default: 20, max: 100)

**Response format**:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "total_pages": 8
  }
}
```

**Link header** for navigation:
```
Link: <https://api.10xcards.com/api/flashcards?page=2&limit=20>; rel="next",
      <https://api.10xcards.com/api/flashcards?page=8&limit=20>; rel="last"
```

---

## 5. Technology-Specific Implementation Notes

### Astro 5 Integration
- **API routes**: Implement endpoints as Astro API routes in `src/pages/api/`
- **Middleware**: Use Astro middleware (`src/middleware/index.ts`) for:
  - JWT validation
  - RLS context setting (user_id)
  - Error handling
  - Rate limiting
  - CORS headers
  
- **Example structure**:
  ```
  src/pages/api/
  ├── auth/
  │   ├── session.ts
  │   └── logout.ts
  ├── flashcards/
  │   ├── index.ts          # GET list, POST create
  │   ├── [id].ts           # GET single, PATCH update, DELETE
  │   ├── generate.ts       # POST generate
  │   ├── batch.ts          # POST batch save
  │   └── [id]/
  │       └── rollback.ts   # POST rollback
  ├── tags/
  │   ├── index.ts          # GET list, POST create (admin)
  │   └── [id].ts           # PATCH, DELETE (admin)
  └── ... (other resources)
  ```

### Supabase Client Usage
- **Server-side client**: 
  ```typescript
  import { createClient } from '@supabase/supabase-js';
  
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, // Service role for RLS bypass in RPC
    { auth: { persistSession: false } }
  );
  ```
  
- **RLS enforcement**:
  ```typescript
  // For authenticated endpoints, set auth context
  const { data, error } = await supabase
    .from('flashcards')
    .select('*')
    .eq('user_id', request.user.id); // RLS automatically filters
  ```
  
- **RPC calls for protected operations**:
  ```typescript
  // Increment daily usage (bypasses RLS, uses SECURITY DEFINER)
  await supabase.rpc('increment_daily_usage', {
    p_user_id: userId,
    p_token_count: tokensUsed,
    p_generation_count: 1
  });
  ```

### OpenRouter.ai Integration
- **AI generation endpoint**:
  ```typescript
  import OpenAI from 'openai';
  
  const client = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY!,
  });
  
  const completion = await client.chat.completions.create({
    model: 'anthropic/claude-3-sonnet',
    messages: [
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: generateFlashcardsPrompt(inputText, count, tags)
      }
    ],
    response_format: { type: 'json_object' } // Structured output
  });
  ```
  
- **Prompt engineering**:
  - System prompt includes available tags list
  - Instructs AI to only use provided tags
  - Requires source excerpts with offsets for each card
  - Specifies JSON output schema
  
- **Token counting**:
  ```typescript
  import { encoding_for_model } from 'tiktoken';
  
  const enc = encoding_for_model('gpt-4');
  const tokens = enc.encode(text);
  const tokenCount = tokens.length;
  enc.free();
  ```

### TypeScript Types
- **Shared types** in `src/types.ts`:
  ```typescript
  // Database entities
  export interface Profile {
    id: string;
    role: 'user' | 'admin';
    preferences: Record<string, any>;
    created_at: string;
    updated_at: string;
  }
  
  export interface Flashcard {
    id: string;
    user_id: string;
    front: string;
    back: string;
    tags?: Tag[];
    state: CardState;
    stability: number;
    difficulty: number;
    reps: number;
    lapses: number;
    due: string | null;
    last_review: string | null;
    is_archived: boolean;
    created_at: string;
    updated_at: string;
  }
  
  export type CardState = 'new' | 'learning' | 'review' | 'relearning';
  export type ReviewRating = 'manual' | 'again' | 'hard' | 'good' | 'easy';
  
  // API request/response DTOs
  export interface GenerateFlashcardsRequest {
    input_text: string;
    language: string;
    count: number;
    available_tag_ids: string[];
  }
  
  export interface GenerateFlashcardsResponse {
    batch_id: string;
    cards: GeneratedCard[];
    tokens_used: number;
    remaining_quota: {
      tokens: number;
      generations: number;
    };
  }
  
  // ... more types
  ```

### Error Handling
- **Consistent error handling middleware**:
  ```typescript
  export class ApiError extends Error {
    constructor(
      public statusCode: number,
      public code: string,
      message: string,
      public details?: Record<string, any>
    ) {
      super(message);
    }
  }
  
  export async function errorHandler(error: unknown) {
    if (error instanceof ApiError) {
      return new Response(JSON.stringify({
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        },
        timestamp: new Date().toISOString()
      }), {
        status: error.statusCode,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Log unexpected errors
    console.error('Unexpected error:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred'
      },
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  ```

### FSRS Implementation
- **Use official FSRS library** or port to TypeScript
- **Deterministic calculations**:
  ```typescript
  import { FSRS, Rating, State } from 'ts-fsrs';
  
  const fsrs = new FSRS();
  
  export function applyReview(
    card: FSRSCard,
    rating: Rating,
    reviewTime: Date
  ): { card: FSRSCard; log: ReviewLog } {
    const scheduling = fsrs.repeat(card, reviewTime);
    const result = scheduling[rating];
    
    return {
      card: result.card,
      log: result.log
    };
  }
  ```
  
- **State snapshot for review_logs**:
  ```typescript
  const stateBefore = {
    stability: card.stability,
    difficulty: card.difficulty,
    state: card.state,
    reps: card.reps,
    lapses: card.lapses
  };
  
  const { card: updatedCard, log } = applyReview(card, rating, now);
  
  const stateAfter = {
    stability: updatedCard.stability,
    difficulty: updatedCard.difficulty,
    state: updatedCard.state,
    reps: updatedCard.reps,
    lapses: updatedCard.lapses
  };
  
  await supabase.from('review_logs').insert({
    user_id: userId,
    card_id: cardId,
    rating,
    state_before: stateBefore,
    state_after: stateAfter,
    review_duration: durationMs,
    created_at: now.toISOString()
  });
  ```

---

## Summary

This REST API plan provides a comprehensive, production-ready design for the 10xCards application. Key highlights:

1. **Complete CRUD operations** for all resources (flashcards, tags, decks, users)
2. **AI-powered generation** with token limiting and anti-hallucination validation
3. **FSRS learning sessions** with deck snapshots and deterministic updates
4. **Robust authentication and authorization** via Supabase Auth and RLS
5. **Admin panel** for system configuration and analytics
6. **Rollback capability** with 24-hour TTL backups
7. **Comprehensive validation** enforcing database constraints and business rules
8. **Technology-specific guidance** for Astro, Supabase, and OpenRouter.ai integration

The API design aligns with REST best practices, leverages the tech stack effectively, and fulfills all requirements from the PRD while maintaining security, performance, and scalability for 1000+ flashcards per user.
