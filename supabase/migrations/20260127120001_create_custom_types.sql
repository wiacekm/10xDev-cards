/*
 * Migration: Create Custom Types (Enums)
 * Purpose: Define custom enum types for user roles, card states, and review ratings
 * Affected: Custom types (enums)
 * Special considerations: These types must be created before tables that reference them
 */

-- user role enum: defines available user roles in the system
create type user_role as enum ('user', 'admin');

-- card state enum: represents the current state of a flashcard in the FSRS algorithm
create type card_state as enum ('new', 'learning', 'review', 'relearning');

-- review rating enum: represents the user's rating of how well they recalled a card
create type review_rating as enum ('manual', 'again', 'hard', 'good', 'easy');
