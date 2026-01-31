/**
 * RegisterForm – rejestracja email/hasło.
 * Zgodnie z auth-spec §1.2.3: walidacja hasła, potwierdzenie, POST /api/auth/register, stan sukcesu.
 */
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Wystąpił błąd. Spróbuj ponownie.";
}

export function RegisterForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (password !== confirmPassword) {
        toast.error("Błąd", { description: "Hasła nie są identyczne" });
        return;
      }
      setIsLoading(true);
      try {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
          credentials: "include",
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error((data?.error?.message as string) || "Rejestracja nie powiodła się");
        }
        setIsSuccess(true);
        toast.success("Rejestracja pomyślna!", {
          description: "Sprawdź swoją skrzynkę pocztową aby potwierdzić konto",
        });
      } catch (error) {
        toast.error("Błąd rejestracji", { description: getErrorMessage(error) });
      } finally {
        setIsLoading(false);
      }
    },
    [email, password, confirmPassword]
  );

  if (isSuccess) {
    return (
      <div className="space-y-4 text-center" data-testid="register-success">
        <div className="text-green-600 dark:text-green-400" aria-hidden="true">
          <svg className="mx-auto size-16" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-foreground">Sprawdź swoją skrzynkę pocztową</h2>
        <p className="text-muted-foreground">
          Wysłaliśmy link potwierdzający na adres <strong>{email}</strong>
        </p>
        <p className="text-sm text-muted-foreground">Kliknij link w emailu aby aktywować konto i zalogować się.</p>
        <Button type="button" onClick={() => (window.location.href = "/login")} className="mt-4">
          Wróć do logowania
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="register-email">Email</Label>
          <Input
            id="register-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="twoj@email.com"
            required
            disabled={isLoading}
            autoComplete="email"
            data-testid="register-email"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-password">Hasło</Label>
          <Input
            id="register-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 znaków"
            required
            disabled={isLoading}
            autoComplete="new-password"
            data-testid="register-password"
          />
          <p className="text-xs text-muted-foreground">Hasło musi zawierać: wielką literę, małą literę i cyfrę</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-confirm">Potwierdź hasło</Label>
          <Input
            id="register-confirm"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Wpisz hasło ponownie"
            required
            disabled={isLoading}
            autoComplete="new-password"
            data-testid="register-confirm"
          />
        </div>
        <Button type="submit" disabled={isLoading} className="w-full" data-testid="register-submit">
          {isLoading ? "Rejestrowanie..." : "Zarejestruj się"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Masz już konto?{" "}
          <a
            href="/login"
            className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            data-testid="register-login-link"
          >
            Zaloguj się
          </a>
        </p>
      </form>
    </div>
  );
}
