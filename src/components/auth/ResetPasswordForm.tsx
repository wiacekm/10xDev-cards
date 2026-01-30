/**
 * ResetPasswordForm – formularz wysłania linku do resetu hasła.
 * Zgodnie z auth-spec §1.2.6: POST /api/auth/reset-password { email }, stan sukcesu, toast.
 */
import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster, toast } from "sonner";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Nie udało się wysłać emaila resetującego";
}

export function ResetPasswordForm() {
  const [email, setEmail] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSending(true);
      try {
        const response = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error((data?.error?.message as string) || "Nie udało się wysłać emaila");
        }
        setSent(true);
        toast.success("Email wysłany", { description: "Sprawdź swoją skrzynkę pocztową" });
      } catch (error) {
        toast.error("Błąd", { description: getErrorMessage(error) });
      } finally {
        setIsSending(false);
      }
    },
    [email]
  );

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <Toaster position="bottom-right" richColors />
        <p className="text-green-600 dark:text-green-400">
          Email z linkiem resetującym został wysłany!
        </p>
        <Button type="button" onClick={() => (window.location.href = "/login")} className="mt-4">
          Wróć do logowania
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Toaster position="bottom-right" richColors />
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">Adres email</Label>
          <Input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="twoj@email.com"
            required
            disabled={isSending}
            autoComplete="email"
          />
        </div>
        <Button type="submit" disabled={isSending} className="w-full">
          {isSending ? "Wysyłanie..." : "Wyślij link resetujący"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          <a
            href="/login"
            className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Wróć do logowania
          </a>
        </p>
      </form>
    </div>
  );
}
