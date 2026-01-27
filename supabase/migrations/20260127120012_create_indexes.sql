/*
 * Migration: Create Performance Indexes
 * Purpose: Add indexes to optimize common query patterns
 * Affected: flashcards, card_tags, card_decks, user_daily_usage, decks, review_logs, flashcard_backups
 * Special considerations: Includes partial indexes for better performance on filtered queries
 */

-- indexes for flashcards table

-- critical index for fetching cards due for review
create index idx_flashcards_user_due on flashcards(user_id, due) 
where due is not null and is_archived = false;

-- index for displaying cards from recent generation batch
create index idx_flashcards_batch on flashcards(generation_batch_id) 
where generation_batch_id is not null;

-- index for listing user's cards with archive filter
create index idx_flashcards_user_archived on flashcards(user_id, is_archived, created_at desc);

-- indexes for card_tags table

-- index for filtering cards by tag in dynamic decks
create index idx_card_tags_tag on card_tags(tag_id);

-- index for finding tags assigned to a card
create index idx_card_tags_card on card_tags(card_id);

-- indexes for card_decks table

-- index for finding all cards in a deck
create index idx_card_decks_deck on card_decks(deck_id);

-- index for finding all decks containing a card
create index idx_card_decks_card on card_decks(card_id);

-- indexes for user_daily_usage table

-- index for checking user limits by date
create index idx_usage_user_date on user_daily_usage(user_id, date desc);

-- indexes for decks table

-- index for listing user's decks with archive filter
create index idx_decks_user on decks(user_id, is_archived, created_at desc);

-- indexes for review_logs table

-- index for user's review history analytics
create index idx_review_logs_user on review_logs(user_id, created_at desc);

-- index for per-card review history
create index idx_review_logs_card on review_logs(card_id, created_at desc) 
where card_id is not null;

-- indexes for flashcard_backups table

-- index for cleaning up expired backups
-- note: cannot use 'where valid_until < now()' as now() is not immutable
create index idx_flashcard_backups_valid_until on flashcard_backups(valid_until);
