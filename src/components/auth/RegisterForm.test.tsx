import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { RegisterForm } from "./RegisterForm";
import { toast } from "sonner";

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe("RegisterForm", () => {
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
    it("should render email, password and confirm password inputs", () => {
      renderWithProviders(<RegisterForm />);

      expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^hasło$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/potwierdź hasło/i)).toBeInTheDocument();
    });

    it('should render submit button with "Zarejestruj się"', () => {
      renderWithProviders(<RegisterForm />);

      const submitButton = screen.getByRole("button", { name: /zarejestruj się/i });
      expect(submitButton).toBeInTheDocument();
    });

    it('should render "Zaloguj się" link to /login', () => {
      renderWithProviders(<RegisterForm />);

      const link = screen.getByRole("link", { name: /zaloguj się/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/login");
    });

    it("should have correct input ids, types and placeholders", () => {
      renderWithProviders(<RegisterForm />);

      const emailInput = screen.getByPlaceholderText(/twoj@email\.com/i);
      const passwordInput = screen.getByPlaceholderText(/minimum 8 znaków/i);
      const confirmInput = screen.getByPlaceholderText(/wpisz hasło ponownie/i);

      expect(emailInput).toHaveAttribute("id", "register-email");
      expect(emailInput).toHaveAttribute("type", "email");
      expect(passwordInput).toHaveAttribute("id", "register-password");
      expect(passwordInput).toHaveAttribute("type", "password");
      expect(confirmInput).toHaveAttribute("id", "register-confirm");
      expect(confirmInput).toHaveAttribute("type", "password");
    });

    it("should show password requirements hint", () => {
      renderWithProviders(<RegisterForm />);

      expect(screen.getByText(/hasło musi zawierać: wielką literę, małą literę i cyfrę/i)).toBeInTheDocument();
    });
  });

  describe("User input", () => {
    it("should update email, password and confirm password when user types", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      const emailInput = screen.getByLabelText(/^email$/i);
      const passwordInput = screen.getByLabelText(/^hasło$/i);
      const confirmInput = screen.getByLabelText(/potwierdź hasło/i);

      await user.type(emailInput, "user@example.com");
      await user.type(passwordInput, "Secret123!");
      await user.type(confirmInput, "Secret123!");

      expect(emailInput).toHaveValue("user@example.com");
      expect(passwordInput).toHaveValue("Secret123!");
      expect(confirmInput).toHaveValue("Secret123!");
    });
  });

  describe("Validation – password mismatch", () => {
    it("should show toast.error and not call fetch when passwords do not match", async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "user@example.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "Secret123!");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "Other456!");
      await user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd", {
        description: "Hasła nie są identyczne",
      });
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe("Submit – success", () => {
    it("should POST to /api/auth/register with email and password and show success view", async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "user@example.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "Secret123!");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "Secret123!");
      await user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", password: "Secret123!" }),
        credentials: "include",
      });
      expect(toast.success).toHaveBeenCalledWith("Rejestracja pomyślna!", {
        description: "Sprawdź swoją skrzynkę pocztową aby potwierdzić konto",
      });
      expect(screen.getByRole("heading", { name: /sprawdź swoją skrzynkę pocztową/i })).toBeInTheDocument();
      expect(screen.getByText(/user@example\.com/)).toBeInTheDocument();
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
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "a@b.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "pass");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "pass");
      const submitPromise = user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

      await vi.waitFor(() => {
        expect(screen.getByRole("button", { name: /rejestrowanie/i })).toBeInTheDocument();
      });

      if (resolveFetch) resolveFetch(new Response(JSON.stringify({}), { status: 200 }));
      await submitPromise;
    });
  });

  describe("Success view", () => {
    it('should redirect to /login when "Wróć do logowania" is clicked', async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "user@example.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "Secret123!");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "Secret123!");
      await user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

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
        new Response(JSON.stringify({ error: { message: "Email already registered" } }), { status: 400 })
      );

      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "user@example.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "Secret123!");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "Secret123!");
      await user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd rejestracji", {
        description: "Email already registered",
      });
      expect(screen.getByRole("button", { name: /zarejestruj się/i })).toBeInTheDocument();
    });

    it("should use fallback error message when API error has no message", async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 }));

      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "u@u.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "Pass1!");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "Pass1!");
      await user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd rejestracji", {
        description: "Rejestracja nie powiodła się",
      });
    });

    it("should call toast.error with generic message when fetch throws Error", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "u@u.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "Pass1!");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "Pass1!");
      await user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd rejestracji", {
        description: "Network error",
      });
    });

    it("should call toast.error with generic Polish message for non-Error throw", async () => {
      mockFetch.mockRejectedValueOnce("string error");

      const user = userEvent.setup();
      renderWithProviders(<RegisterForm />);

      await user.type(screen.getByLabelText(/^email$/i), "u@u.com");
      await user.type(screen.getByLabelText(/^hasło$/i), "Pass1!");
      await user.type(screen.getByLabelText(/potwierdź hasło/i), "Pass1!");
      await user.click(screen.getByRole("button", { name: /zarejestruj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd rejestracji", {
        description: "Wystąpił błąd. Spróbuj ponownie.",
      });
    });
  });

  describe("Accessibility", () => {
    it("should associate labels with inputs via id and htmlFor", () => {
      renderWithProviders(<RegisterForm />);

      const emailInput = screen.getByLabelText(/^email$/i);
      const passwordInput = screen.getByLabelText(/^hasło$/i);
      const confirmInput = screen.getByLabelText(/potwierdź hasło/i);

      expect(document.getElementById("register-email")).toBe(emailInput);
      expect(document.getElementById("register-password")).toBe(passwordInput);
      expect(document.getElementById("register-confirm")).toBe(confirmInput);
    });

    it("should have required and autocomplete on inputs", () => {
      renderWithProviders(<RegisterForm />);

      expect(screen.getByLabelText(/^email$/i)).toBeRequired();
      expect(screen.getByLabelText(/^email$/i)).toHaveAttribute("autocomplete", "email");
      expect(screen.getByLabelText(/^hasło$/i)).toBeRequired();
      expect(screen.getByLabelText(/^hasło$/i)).toHaveAttribute("autocomplete", "new-password");
      expect(screen.getByLabelText(/potwierdź hasło/i)).toBeRequired();
      expect(screen.getByLabelText(/potwierdź hasło/i)).toHaveAttribute("autocomplete", "new-password");
    });
  });
});
