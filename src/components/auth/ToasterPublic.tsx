/**
 * Jeden Toaster dla stron publicznych (login, register, reset-password).
 * Używany w PublicLayout – unikamy wielu instancji Sonner i zależności od next-themes.
 */
import { Toaster } from "sonner";

export function ToasterPublic() {
  return <Toaster position="bottom-right" richColors />;
}
