import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { LoginButton } from "./LoginButton";

/**
 * LoginButton – CTA do inicjacji logowania (landing page).
 * Kieruje użytkownika na /login (obecnie tylko email/hasło).
 *
 * Behaviour:
 * - Renders a Button with asChild, so the visible element is an anchor.
 * - Link href="/login", text "Zaloguj się".
 * - Button props: size="lg", className="w-full sm:w-auto", aria-label="Zaloguj się".
 */
describe("LoginButton", () => {
  describe("Rendering", () => {
    it('should render a link to /login with visible text "Zaloguj się"', () => {
      renderWithProviders(<LoginButton />);

      const link = screen.getByRole("link", { name: /zaloguj się/i });

      expect(link).toBeInTheDocument();
      expect(link).toHaveTextContent("Zaloguj się");
    });

    it("should have href pointing to /login", () => {
      renderWithProviders(<LoginButton />);

      const link = screen.getByRole("link", { name: /zaloguj się/i });

      expect(link).toHaveAttribute("href", "/login");
    });

    it("should apply responsive width classes from Button", () => {
      renderWithProviders(<LoginButton />);

      const link = screen.getByRole("link", { name: /zaloguj się/i });

      expect(link).toHaveClass("w-full");
      expect(link).toHaveClass("sm:w-auto");
    });
  });

  describe("Accessibility", () => {
    it('should have aria-label "Zaloguj się"', () => {
      renderWithProviders(<LoginButton />);

      const link = screen.getByRole("link", { name: /zaloguj się/i });

      expect(link).toHaveAttribute("aria-label", "Zaloguj się");
    });

    it("should be findable by role link and accessible name", () => {
      renderWithProviders(<LoginButton />);

      expect(screen.getByRole("link", { name: /zaloguj się/i })).toBeInTheDocument();
    });
  });

  describe("Structure", () => {
    it("should render as an anchor (Button asChild merges onto child)", () => {
      renderWithProviders(<LoginButton />);

      const link = screen.getByRole("link", { name: /zaloguj się/i });

      expect(link.tagName).toBe("A");
    });
  });
});
