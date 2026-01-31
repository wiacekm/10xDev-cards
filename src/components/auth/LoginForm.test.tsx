import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { LoginForm } from "./LoginForm";
import { toast } from "sonner";

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe("LoginForm", () => {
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

  describe("Rendering – Google OAuth mode", () => {
    it("should render Google sign-in button when enableGoogleOAuth is true", () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={true} />);

      const button = screen.getByRole("button", { name: /sign in with google/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent("Kontynuuj z Google");
    });

    it("should not render email form when enableGoogleOAuth is true", () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={true} />);

      expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/hasło/i)).not.toBeInTheDocument();
    });

    it('should have aria-label "Sign in with Google" on Google button', () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={true} />);

      const button = screen.getByRole("button", { name: /sign in with google/i });
      expect(button).toHaveAttribute("aria-label", "Sign in with Google");
    });
  });

  describe("Rendering – Email form mode", () => {
    it("should render email and password inputs when enableGoogleOAuth is false", () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/hasło/i)).toBeInTheDocument();
    });

    it('should render submit button with "Zaloguj się"', () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      const submitButton = screen.getByRole("button", { name: /zaloguj się/i });
      expect(submitButton).toBeInTheDocument();
    });

    it('should render "Zapomniałeś hasła?" link to reset-password', () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      const link = screen.getByRole("link", { name: /zapomniałeś hasła\?/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/auth/reset-password");
    });

    it('should render "Zarejestruj się" link to register', () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      const link = screen.getByRole("link", { name: /zarejestruj się/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/register");
    });

    it("should have correct input ids and placeholders", () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      const emailInput = screen.getByPlaceholderText(/twoj@email\.com/i);
      const passwordInput = screen.getByPlaceholderText(/twoje hasło/i);

      expect(emailInput).toHaveAttribute("id", "login-email");
      expect(emailInput).toHaveAttribute("type", "email");
      expect(passwordInput).toHaveAttribute("id", "login-password");
      expect(passwordInput).toHaveAttribute("type", "password");
    });
  });

  describe("Google OAuth flow", () => {
    it("should set button to loading state when Google button is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={true} />);

      const button = screen.getByRole("button", { name: /sign in with google/i });
      await user.click(button);

      const loadingButton = screen.getByRole("button");
      expect(loadingButton).toHaveTextContent("Przekierowywanie...");
    });

    it("should redirect to Google OAuth URL when Google button is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={true} />);

      const button = screen.getByRole("button", { name: /sign in with google/i });
      await user.click(button);

      expect(mockLocationHref.value).toBe("/api/auth/oauth/google");
    });

    it("should disable Google button while loading", async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={true} />);

      const button = screen.getByRole("button", { name: /sign in with google/i });
      await user.click(button);

      const loadingButton = screen.getByRole("button");
      expect(loadingButton).toBeDisabled();
    });
  });

  describe("Email form – user input", () => {
    it("should update email and password when user types", async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/hasło/i);

      await user.type(emailInput, "user@example.com");
      await user.type(passwordInput, "Secret123!");

      expect(emailInput).toHaveValue("user@example.com");
      expect(passwordInput).toHaveValue("Secret123!");
    });
  });

  describe("Email form – submit success", () => {
    it("should POST to /api/auth/login with email and password and redirect on success", async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      await user.type(screen.getByLabelText(/email/i), "user@example.com");
      await user.type(screen.getByLabelText(/hasło/i), "Secret123!");
      await user.click(screen.getByRole("button", { name: /zaloguj się/i }));

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", password: "Secret123!" }),
        credentials: "include",
      });
      expect(mockLocationHref.value).toBe("/app/dashboard");
    });

    it("should show loading state on submit button during request", async () => {
      let resolveFetch: (value: Response) => void;
      mockFetch.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
      );

      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      await user.type(screen.getByLabelText(/email/i), "a@b.com");
      await user.type(screen.getByLabelText(/hasło/i), "pass");
      const submitPromise = user.click(screen.getByRole("button", { name: /zaloguj się/i }));

      await vi.waitFor(() => {
        expect(screen.getByRole("button", { name: /logowanie/i })).toBeInTheDocument();
      });

      if (resolveFetch) resolveFetch(new Response(JSON.stringify({}), { status: 200 }));
      await submitPromise;
    });
  });

  describe("Email form – submit error", () => {
    it("should call toast.error and keep loading false when API returns error", async () => {
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: "Invalid credentials" } }), { status: 401 })
      );

      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      await user.type(screen.getByLabelText(/email/i), "user@example.com");
      await user.type(screen.getByLabelText(/hasło/i), "wrong");
      await user.click(screen.getByRole("button", { name: /zaloguj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd logowania", {
        description: "Invalid credentials",
      });
      expect(mockLocationHref.value).toBe("");
      expect(screen.getByRole("button", { name: /zaloguj się/i })).toBeInTheDocument();
    });

    it("should use fallback error message when API error has no message", async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 }));

      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      await user.type(screen.getByLabelText(/email/i), "u@u.com");
      await user.type(screen.getByLabelText(/hasło/i), "p");
      await user.click(screen.getByRole("button", { name: /zaloguj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd logowania", {
        description: "Logowanie nie powiodło się",
      });
    });

    it("should call toast.error with generic message when fetch throws", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      await user.type(screen.getByLabelText(/email/i), "u@u.com");
      await user.type(screen.getByLabelText(/hasło/i), "p");
      await user.click(screen.getByRole("button", { name: /zaloguj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd logowania", {
        description: "Network error",
      });
    });

    it("should call toast.error with generic Polish message for non-Error throw", async () => {
      mockFetch.mockRejectedValueOnce("string error");

      const user = userEvent.setup();
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      await user.type(screen.getByLabelText(/email/i), "u@u.com");
      await user.type(screen.getByLabelText(/hasło/i), "p");
      await user.click(screen.getByRole("button", { name: /zaloguj się/i }));

      expect(toast.error).toHaveBeenCalledWith("Błąd logowania", {
        description: "Wystąpił błąd. Spróbuj ponownie.",
      });
    });
  });

  describe("Accessibility", () => {
    it("should associate labels with inputs in email form via id and htmlFor", () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/hasło/i);

      expect(document.getElementById("login-email")).toBe(emailInput);
      expect(document.getElementById("login-password")).toBe(passwordInput);
    });

    it("should have required and autocomplete on email form inputs", () => {
      renderWithProviders(<LoginForm enableGoogleOAuth={false} />);

      expect(screen.getByLabelText(/email/i)).toBeRequired();
      expect(screen.getByLabelText(/email/i)).toHaveAttribute("autocomplete", "email");
      expect(screen.getByLabelText(/hasło/i)).toBeRequired();
      expect(screen.getByLabelText(/hasło/i)).toHaveAttribute("autocomplete", "current-password");
    });
  });
});
