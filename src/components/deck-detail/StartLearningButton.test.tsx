/**
 * StartLearningButton – Unit tests
 *
 * Tests button text (0/1/2-4/5+), disabled state, and click flow (createSession, navigate).
 * api.createSession is mocked.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { StartLearningButton } from "./StartLearningButton";

vi.mock("./api", () => ({
  createSession: vi.fn(),
}));

import { createSession } from "./api";

describe("StartLearningButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSession).mockResolvedValue({ session_id: "session-123" });
    Object.defineProperty(window, "location", {
      value: { href: "" },
      writable: true,
    });
  });

  describe("Rendering – button text", () => {
    it("should show Brak kart do nauki when dueCount is 0", () => {
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={0} />);
      expect(screen.getByRole("button", { name: /brak kart do nauki/i })).toBeInTheDocument();
    });

    it("should show Rozpocznij naukę (1 karta) when dueCount is 1", () => {
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={1} />);
      expect(screen.getByRole("button", { name: /rozpocznij naukę \(1 karta\)/i })).toBeInTheDocument();
    });

    it("should show plural form for 3 cards", () => {
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={3} />);
      expect(screen.getByRole("button", { name: /rozpocznij naukę \(3 karty\)/i })).toBeInTheDocument();
    });

    it("should show plural form for 5+ cards", () => {
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={10} />);
      expect(screen.getByRole("button", { name: /rozpocznij naukę \(10 kart\)/i })).toBeInTheDocument();
    });
  });

  describe("Rendering – disabled state", () => {
    it("should be disabled when dueCount is 0", () => {
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={0} />);
      expect(screen.getByRole("button")).toBeDisabled();
    });

    it("should be disabled when disabled prop is true", () => {
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={5} disabled={true} />);
      expect(screen.getByRole("button")).toBeDisabled();
    });

    it("should show hint when dueCount is 0", () => {
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={0} />);
      expect(
        screen.getByText(/wszystkie karty w tej talii są już powtórzone/i)
      ).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call createSession and navigate when clicked with dueCount > 0", async () => {
      const user = userEvent.setup();
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={3} />);

      await user.click(screen.getByRole("button", { name: /rozpocznij naukę \(3 karty\)/i }));

      expect(createSession).toHaveBeenCalledWith("deck-1");
      expect(window.location.href).toBe("/app/session/session-123");
    });

    it("should not call createSession when dueCount is 0", async () => {
      const user = userEvent.setup();
      renderWithProviders(<StartLearningButton deckId="deck-1" dueCount={0} />);

      const button = screen.getByRole("button");
      await user.click(button);

      expect(createSession).not.toHaveBeenCalled();
    });
  });
});
