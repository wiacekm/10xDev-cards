/**
 * AI Generation Service
 *
 * Service for generating flashcards using OpenRouter.ai API.
 * Handles prompt construction, API communication, and response parsing.
 *
 * Key features:
 * - Structured prompt generation for flashcard creation
 * - OpenRouter.ai API integration with timeout handling
 * - JSON response parsing and validation
 * - Source metadata extraction for anti-hallucination validation
 * - Error handling with specific error types
 */

import type { GeneratedCardDTO, TagReference } from "@/types";
import { AIServiceError, AIServiceTimeoutError } from "@/lib/errors";
import type { SupportedLanguage } from "@/lib/validation/flashcard.validation";

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * Request timeout in milliseconds.
 */
const REQUEST_TIMEOUT_MS = 45_000;

/**
 * Default AI model to use for generation.
 */
const DEFAULT_AI_MODEL = "openai/gpt-4o-mini";

/**
 * OpenRouter API base URL.
 */
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

// ============================================================================
// TYPES
// ============================================================================

/**
 * Parameters for flashcard generation.
 */
export interface GenerateFlashcardsParams {
  inputText: string;
  language: SupportedLanguage;
  count: number;
  availableTags: TagReference[];
}

/**
 * Result of AI flashcard generation.
 */
export interface GenerateFlashcardsResult {
  cards: GeneratedCardDTO[];
  tokensUsed: number;
}

/**
 * Structure of a single card in AI response.
 */
interface AICardResponse {
  front: string;
  back: string;
  suggested_tag_ids: string[];
  source_excerpt: string;
  source_start: number;
  source_end: number;
  estimated_difficulty: number;
}

/**
 * Structure of the AI response.
 */
interface AIResponse {
  cards: AICardResponse[];
}

/**
 * OpenRouter API response structure.
 */
interface OpenRouterResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
  usage?: {
    total_tokens: number;
    prompt_tokens: number;
    completion_tokens: number;
  };
}

// ============================================================================
// PROMPT GENERATION
// ============================================================================

/**
 * Language names for prompt context.
 */
const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: "English",
  pl: "Polish",
  de: "German",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  pt: "Portuguese",
  ru: "Russian",
  uk: "Ukrainian",
  ja: "Japanese",
  zh: "Chinese",
  ko: "Korean",
};

/**
 * Builds the system prompt for flashcard generation.
 */
function buildSystemPrompt(language: SupportedLanguage, availableTags: TagReference[]): string {
  const languageName = LANGUAGE_NAMES[language];
  const tagList =
    availableTags.length > 0
      ? availableTags.map((t) => `- "${t.name}" (id: ${t.id})`).join("\n")
      : "No tags available";

  return `You are an expert educator and flashcard creator. Your task is to create high-quality flashcards from the provided text.

## Instructions

1. Create flashcards in ${languageName} language.
2. Each flashcard should test a single concept or fact.
3. Questions (front) should be clear and specific.
4. Answers (back) should be concise but complete.
5. Include the exact source excerpt from the input text that supports each answer.
6. Provide character offsets (start and end positions) for the source excerpt in the original text.
7. Estimate difficulty on a scale of 0.0 to 1.0 (0 = easy, 1 = hard).
8. Suggest relevant tags from the available list (use tag IDs).

## Available Tags
${tagList}

## Response Format

Respond with a valid JSON object in this exact format:
{
  "cards": [
    {
      "front": "Question text here",
      "back": "Answer text here",
      "suggested_tag_ids": ["tag-uuid-1", "tag-uuid-2"],
      "source_excerpt": "Exact text from input that supports the answer",
      "source_start": 0,
      "source_end": 50,
      "estimated_difficulty": 0.3
    }
  ]
}

## Important Rules

- ONLY use tags from the available list above. If no tags are relevant, use an empty array.
- The source_excerpt MUST be an exact substring of the input text.
- source_start and source_end MUST be valid character positions in the input text.
- Do not invent information not present in the source text.
- Ensure questions are not trivially answerable without the source material.
- Vary question types: definitions, explanations, comparisons, applications.`;
}

/**
 * Builds the user prompt with the input text and count.
 */
function buildUserPrompt(inputText: string, count: number): string {
  return `Create exactly ${count} flashcards from the following text:

---
${inputText}
---

Remember to:
1. Include exact source excerpts with correct character offsets
2. Only suggest tags from the available list
3. Respond with valid JSON only`;
}

// ============================================================================
// API COMMUNICATION
// ============================================================================

/**
 * Calls the OpenRouter API with timeout handling.
 *
 * @param apiKey - OpenRouter API key
 * @param model - AI model identifier
 * @param systemPrompt - System prompt for the AI
 * @param userPrompt - User prompt with input text
 * @returns OpenRouter API response
 * @throws AIServiceTimeoutError if request times out
 * @throws AIServiceError if API returns an error
 */
async function callOpenRouterAPI(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<OpenRouterResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://10xcards.app",
        "X-Title": "10xCards Flashcard Generator",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: 4096,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error("[AIGenerationService.callOpenRouterAPI] API error:", {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
        timestamp: new Date().toISOString(),
      });

      if (response.status === 401) {
        throw new AIServiceError("Invalid API key");
      }
      if (response.status === 429) {
        throw new AIServiceError("AI service rate limit exceeded");
      }
      throw new AIServiceError(`AI service error: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as OpenRouterResponse;
    return data;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof AIServiceError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new AIServiceTimeoutError();
    }

    console.error("[AIGenerationService.callOpenRouterAPI] Unexpected error:", {
      error: error instanceof Error ? error.message : "Unknown error",
      timestamp: new Date().toISOString(),
    });

    throw new AIServiceError(
      "Failed to communicate with AI service",
      error
    );
  }
}

// ============================================================================
// RESPONSE PARSING
// ============================================================================

/**
 * Parses and validates the AI response.
 *
 * @param content - Raw JSON content from AI response
 * @param availableTags - List of available tags for validation
 * @returns Array of GeneratedCardDTO
 * @throws AIServiceError if response is invalid
 */
function parseAIResponse(content: string, availableTags: TagReference[]): GeneratedCardDTO[] {
  let parsed: AIResponse;

  try {
    parsed = JSON.parse(content) as AIResponse;
  } catch {
    console.error("[AIGenerationService.parseAIResponse] Invalid JSON:", {
      content: content.substring(0, 500),
      timestamp: new Date().toISOString(),
    });
    throw new AIServiceError("AI returned invalid JSON response");
  }

  if (!parsed.cards || !Array.isArray(parsed.cards)) {
    throw new AIServiceError("AI response missing cards array");
  }

  // Create a map for quick tag lookup
  const tagMap = new Map(availableTags.map((t) => [t.id, t]));

  // Transform and validate each card
  const cards: GeneratedCardDTO[] = parsed.cards.map((card, index) => {
    // Validate required fields
    if (!card.front || typeof card.front !== "string") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid 'front' field`);
    }
    if (!card.back || typeof card.back !== "string") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid 'back' field`);
    }
    if (!card.source_excerpt || typeof card.source_excerpt !== "string") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid 'source_excerpt' field`);
    }
    if (typeof card.source_start !== "number" || typeof card.source_end !== "number") {
      throw new AIServiceError(`Card ${index + 1}: missing or invalid source offsets`);
    }

    // Filter suggested tags to only include valid ones
    const suggestedTags: TagReference[] = [];
    if (Array.isArray(card.suggested_tag_ids)) {
      for (const tagId of card.suggested_tag_ids) {
        const tag = tagMap.get(tagId);
        if (tag) {
          suggestedTags.push(tag);
        }
      }
    }

    // Normalize difficulty to 0-1 range
    let difficulty = card.estimated_difficulty ?? 0.5;
    if (typeof difficulty !== "number" || isNaN(difficulty)) {
      difficulty = 0.5;
    }
    difficulty = Math.max(0, Math.min(1, difficulty));

    return {
      front: card.front.trim(),
      back: card.back.trim(),
      suggested_tags: suggestedTags,
      source: {
        excerpt: card.source_excerpt,
        offsets: {
          start: Math.max(0, Math.floor(card.source_start)),
          end: Math.max(0, Math.floor(card.source_end)),
        },
      },
      estimated_difficulty: difficulty,
    };
  });

  return cards;
}

// ============================================================================
// MAIN SERVICE FUNCTION
// ============================================================================

/**
 * Generates flashcards from input text using AI.
 *
 * This function:
 * 1. Builds structured prompts for the AI model
 * 2. Calls OpenRouter.ai API with timeout handling
 * 3. Parses and validates the AI response
 * 4. Returns structured card data with source metadata
 *
 * @param params - Generation parameters (inputText, language, count, availableTags)
 * @returns GenerateFlashcardsResult with cards and token usage
 * @throws AIServiceTimeoutError if request times out
 * @throws AIServiceError if AI service fails or returns invalid response
 *
 * @example
 * ```typescript
 * const result = await generateFlashcards({
 *   inputText: "The FSRS algorithm is...",
 *   language: "en",
 *   count: 5,
 *   availableTags: [{ id: "uuid", name: "programming" }]
 * });
 * ```
 */
export async function generateFlashcards(
  params: GenerateFlashcardsParams
): Promise<GenerateFlashcardsResult> {
  const { inputText, language, count, availableTags } = params;

  // Get API key from environment
  const apiKey = import.meta.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error("[AIGenerationService.generateFlashcards] Missing OPENROUTER_API_KEY");
    throw new AIServiceError("AI service not configured");
  }

  // Get model from environment or use default
  const model = import.meta.env.AI_MODEL || DEFAULT_AI_MODEL;

  // Build prompts
  const systemPrompt = buildSystemPrompt(language, availableTags);
  const userPrompt = buildUserPrompt(inputText, count);

  // Call API
  const response = await callOpenRouterAPI(apiKey, model, systemPrompt, userPrompt);

  // Extract content from response
  const content = response.choices?.[0]?.message?.content;
  if (!content) {
    throw new AIServiceError("AI returned empty response");
  }

  // Parse response
  const cards = parseAIResponse(content, availableTags);

  // Calculate tokens used
  const tokensUsed = response.usage?.total_tokens ?? 0;

  // Log generation details (without sensitive data)
  console.info("[AIGenerationService.generateFlashcards] Generation complete:", {
    cardsGenerated: cards.length,
    tokensUsed,
    model,
    language,
    requestedCount: count,
    timestamp: new Date().toISOString(),
  });

  return {
    cards,
    tokensUsed,
  };
}
