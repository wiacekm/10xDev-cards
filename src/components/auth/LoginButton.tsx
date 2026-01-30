/**
 * LoginButton – CTA do inicjacji logowania (landing page).
 * Kieruje użytkownika na /login (obecnie tylko email/hasło).
 */
import { Button } from "@/components/ui/button";

export function LoginButton() {
  return (
    <Button asChild size="lg" className="w-full sm:w-auto" aria-label="Zaloguj się">
      <a href="/login">Zaloguj się</a>
    </Button>
  );
}
