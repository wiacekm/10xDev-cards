/*
 * Migration: Enable PostgreSQL Extensions
 * Purpose: Enable required PostgreSQL extensions for UUID generation and timestamp management
 * Affected: PostgreSQL extensions
 * Special considerations: These extensions must be enabled before creating any tables
 */

-- enable uuid generation extension for gen_random_uuid() function
create extension if not exists "uuid-ossp";

-- enable moddatetime extension for automatic updated_at timestamp management
create extension if not exists "moddatetime";
