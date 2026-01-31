import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { toast } from "sonner";

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
  Toaster: () => null,
}));

describe("ResetPasswordForm", () => {
  const mockFetch = vi.fn();
  const mockLocationHref = { value: "" };

  beforeEach(() => {
    vi.clearAllMocks();
    mockLocationHref.value = "";
    vi.stubGlobal("fetch", mockFetch);
    Object.defineProperty(window, "location", {
      value: {
        ...window.location,
        get href() {
          return mockLocationHref.value;
        },
        set href(v: string) {
          mockLocationHref.value = v;
        },
      },
      writable: true,
    });
  });

  describe("Rendering – form", () => {
    it('should render email input with label "Adres email"', () => {
      renderWithProviders(<ResetPasswordForm />);

      expect(screen.getByLabelText(/adres email/i)).toBeInTheDocument();
    });

    it('should render submit button with "Wyślij link resetujący"', () => {
      renderWithProviders(<ResetPasswordForm />);

      const submitButton = screen.getByRole("button", { name: /wyślij link resetujący/i });
      expect(submitButton).toBeInTheDocument();
    });

    it('should render "Wróć do logowania" link to /login', () => {
      renderWithProviders(<ResetPasswordForm />);

      const link = screen.getByRole("link", { name: /wróć do logowania/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/login");
    });

    it("should have correct input id, type and placeholder", () => {
      renderWithProviders(<ResetPasswordForm />);

      const emailInput = screen.getByPlaceholderText(/twoj@email\.com/i);
      expect(emailInput).toHaveAttribute("id", "reset-email");
      expect(emailInput).toHaveAttribute("type", "email");
    });
  });

  describe("User input", () => {
    it("should update email when user types", async () => {
      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      const emailInput = screen.getByLabelText(/adres email/i);
      await user.type(emailInput, "user@example.com");

      expect(emailInput).toHaveValue("user@example.com");
    });
  });

  describe("Submit – success", () => {
    it("should POST to /api/auth/reset-password with email and show success view", async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      await user.type(screen.getByLabelText(/adres email/i), "user@example.com");
      await user.click(screen.getByRole("button", { name: /wyślij link resetujący/i }));

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@example.com" }),
        credentials: "include",
      });
      expect(toast.success).toHaveBeenCalledWith("Email wysłany", {
        description: "Sprawdź swoją skrzynkę pocztową",
      });
      expect(screen.getByText(/email z linkiem resetującym został wysłany/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /wróć do logowania/i })).toBeInTheDocument();
    });

    it("should show loading state on submit button during request", async () => {
      let resolveFetch: (value: Response) => void;
      mockFetch.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
      );

      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      await user.type(screen.getByLabelText(/adres email/i), "a@b.com");
      const submitPromise = user.click(screen.getByRole("button", { name: /wyślij link resetujący/i }));

      await vi.waitFor(() => {
        expect(screen.getByRole("button", { name: /wysyłanie/i })).toBeInTheDocument();
      });

      if (resolveFetch) resolveFetch(new Response(JSON.stringify({}), { status: 200 }));
      await submitPromise;
    });
  });

  describe("Success view", () => {
    it('should redirect to /login when "Wróć do logowania" is clicked', async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      await user.type(screen.getByLabelText(/adres email/i), "user@example.com");
      await user.click(screen.getByRole("button", { name: /wyślij link resetujący/i }));

      await vi.waitFor(() => {
        expect(screen.getByRole("button", { name: /wróć do logowania/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /wróć do logowania/i }));

      expect(mockLocationHref.value).toBe("/login");
    });
  });

  describe("Submit – API error", () => {
    it("should call toast.error with API message when response is not ok", async () => {
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: "User not found" } }), { status: 404 })
      );

      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      await user.type(screen.getByLabelText(/adres email/i), "user@example.com");
      await user.click(screen.getByRole("button", { name: /wyślij link resetujący/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd", {
        description: "User not found",
      });
      expect(screen.getByRole("button", { name: /wyślij link resetujący/i })).toBeInTheDocument();
    });

    it("should use fallback error message when API error has no message", async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 }));

      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      await user.type(screen.getByLabelText(/adres email/i), "u@u.com");
      await user.click(screen.getByRole("button", { name: /wyślij link resetujący/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd", {
        description: "Nie udało się wysłać emaila",
      });
    });

    it("should call toast.error with generic message when fetch throws Error", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      await user.type(screen.getByLabelText(/adres email/i), "u@u.com");
      await user.click(screen.getByRole("button", { name: /wyślij link resetujący/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd", {
        description: "Network error",
      });
    });

    it("should call toast.error with Polish fallback for non-Error throw", async () => {
      mockFetch.mockRejectedValueOnce("string error");

      const user = userEvent.setup();
      renderWithProviders(<ResetPasswordForm />);

      await user.type(screen.getByLabelText(/adres email/i), "u@u.com");
      await user.click(screen.getByRole("button", { name: /wyślij link resetujący/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd", {
        description: "Nie udało się wysłać emaila resetującego",
      });
    });
  });

  describe("Accessibility", () => {
    it("should associate label with input via id and htmlFor", () => {
      renderWithProviders(<ResetPasswordForm />);

      const emailInput = screen.getByLabelText(/adres email/i);
      expect(document.getElementById("reset-email")).toBe(emailInput);
    });

    it("should have required and autocomplete on email input", () => {
      renderWithProviders(<ResetPasswordForm />);

      const emailInput = screen.getByLabelText(/adres email/i);
      expect(emailInput).toBeRequired();
      expect(emailInput).toHaveAttribute("autocomplete", "email");
    });
  });
});
