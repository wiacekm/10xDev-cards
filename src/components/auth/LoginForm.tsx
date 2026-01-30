/**
 * LoginForm – formularz logowania: Google OAuth lub email/hasło.
 * Zgodnie z auth-spec §1.2.2: obsługa ENABLE_GOOGLE_OAUTH, POST /api/auth/login, toast dla błędów.
 */
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster, toast } from "sonner";
import { supabaseClient } from "@/db/supabase.client";

interface LoginFormProps {
  enableGoogleOAuth: boolean;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Wystąpił błąd. Spróbuj ponownie.";
}

export function LoginForm({ enableGoogleOAuth }: LoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleGoogleLogin = useCallback(async () => {
    setIsLoading(true);
    try {
      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (error) {
      toast.error("Błąd logowania", {
        description: getErrorMessage(error),
      });
      setIsLoading(false);
    }
  }, []);

  const handleEmailLogin = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      try {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error((data?.error?.message as string) || "Logowanie nie powiodło się");
        }

        window.location.href = "/app/dashboard";
      } catch (error) {
        toast.error("Błąd logowania", {
          description: getErrorMessage(error),
        });
        setIsLoading(false);
      }
    },
    [email, password]
  );

  return (
    <div className="space-y-4">
      <Toaster position="bottom-right" richColors />
      {enableGoogleOAuth ? (
        <Button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full"
          aria-label="Sign in with Google"
        >
          {isLoading ? "Przekierowywanie..." : "Kontynuuj z Google"}
        </Button>
      ) : (
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="twoj@email.com"
              required
              disabled={isLoading}
              autoComplete="email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-password">Hasło</Label>
            <Input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Twoje hasło"
              required
              disabled={isLoading}
              autoComplete="current-password"
            />
          </div>

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Logowanie..." : "Zaloguj się"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            <a
              href="/auth/reset-password"
              className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Zapomniałeś hasła?
            </a>
          </p>

          <p className="text-center text-sm text-muted-foreground">
            Nie masz konta?{" "}
            <a
              href="/register"
              className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Zarejestruj się
            </a>
          </p>
        </form>
      )}
    </div>
  );
}
