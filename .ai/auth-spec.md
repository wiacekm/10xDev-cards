# Specyfikacja Techniczna Architektury Autentykacji - 10xCards

**Wersja**: 1.0  
**Data**: 2026-01-30  
**Status**: Gotowe do implementacji

---

## 1. ARCHITEKTURA INTERFEJSU UŻYTKOWNIKA

### 1.1 Przegląd warstwy prezentacji

System autentykacji 10xCards został zaprojektowany w modelu **hybrid rendering** z wykorzystaniem Astro 5 (SSR) oraz React 19 (interactive islands). Architektura UI dzieli się na:

- **Strony publiczne** (Astro SSR): Landing page, strony logowania/rejestracji
- **Komponenty interaktywne** (React islands): Formularze logowania, menu użytkownika, dialogi potwierdzające
- **Strony chronione** (Astro SSR + Middleware): Dashboard, biblioteka fiszek, profile użytkownika

#### 1.1.1 Routing i dostęp

```
Publiczne (bez autentykacji):
├── / (Landing Page)
├── /login (OAuth Google lub Email/Password)
├── /register (Rejestracja - tylko gdy OAuth wyłączony)
└── /auth/reset-password (Odzyskiwanie hasła)

Chronione (wymagana autentykacja):
├── /app/* (Wszystkie funkcje aplikacji)
│   ├── /app/dashboard
│   ├── /app/generate
│   ├── /app/library
│   ├── /app/decks
│   └── /app/profile (zarządzanie kontem)
└── /admin/* (Wymagana rola admin)
    ├── /admin/dashboard
    ├── /admin/settings
    └── /admin/tags
```

#### 1.1.2 Ograniczenia dostępu bez logowania

Zgodnie z wymaganiami PRD, użytkownik **NIE MOŻE** bez zalogowania:

- ❌ Generować fiszek z AI (`/app/generate`)
- ❌ Tworzyć i modyfikować fiszek (`/app/library`)
- ❌ Tworzyć i zarządzać taliami (`/app/decks`)
- ❌ Uruchamiać sesji nauki FSRS (`/app/session/:id`)
- ❌ Tworzyć tagów (tylko admin)

Użytkownik **MOŻE** bez zalogowania:

- ✅ Przeglądać landing page (`/`)
- ✅ Zalogować się przez Google OAuth (`/login`)

### 1.2 Komponenty UI warstwy autentykacji

#### 1.2.1 Landing Page (`/`) - PublicLayout

**Cel**: Przyciągnięcie użytkowników i inicjacja procesu rejestracji.

**Struktura Astro**:
```astro
---
// src/pages/index.astro
import PublicLayout from '../layouts/PublicLayout.astro';
import LoginButton from '../components/auth/LoginButton';
---

<PublicLayout title="10xCards - AI-powered Flashcards">
  <header>
    <h1>Generuj fiszki z AI w sekundach</h1>
    <LoginButton client:load />
  </header>
  
  <section id="features">
    <!-- Value proposition, features grid -->
  </section>
  
  <footer>
    <!-- Privacy Policy, Terms of Service -->
  </footer>
</PublicLayout>
```

**Kluczowe elementy**:
- **Hero section**: Headline + CTA "Sign in with Google"
- **LoginButton** (React island): Komponent interaktywny do inicjacji OAuth flow
- **Footer**: Linki do polityki prywatności i regulaminu

**Dostępność**:
- Skip link: "Skip to main content"
- Semantic HTML: `<header>`, `<main>`, `<footer>`
- ARIA label dla LoginButton: "Sign in with Google"

---

#### 1.2.2 Login Page (`/login`) - PublicLayout

**Cel**: Umożliwienie zalogowania przez Google OAuth.

**Struktura Astro**:
```astro
---
// src/pages/login.astro
import PublicLayout from '../layouts/PublicLayout.astro';
import LoginForm from '../components/auth/LoginForm';

// Redirect jeśli już zalogowany
const user = Astro.locals.user;
if (user) {
  return Astro.redirect('/app/dashboard');
}

// Sprawdź czy Google OAuth jest włączony
const enableGoogleOAuth = import.meta.env.ENABLE_GOOGLE_OAUTH === 'true';
---

<PublicLayout title="Zaloguj się - 10xCards">
  <div class="centered-card">
    <h1>Zaloguj się do 10xCards</h1>
    <LoginForm client:load enableGoogleOAuth={enableGoogleOAuth} />
    <p class="privacy-note">Nigdy nie udostępniamy Twoich danych</p>
  </div>
</PublicLayout>
```

**LoginForm.tsx** (React component):
```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { supabaseClient } from '@/db/supabase.client';

interface LoginFormProps {
  enableGoogleOAuth: boolean;
}

export function LoginForm({ enableGoogleOAuth }: LoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { toast } = useToast();

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabaseClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd logowania',
        description: error.message,
      });
      setIsLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Login failed');
      }

      // Redirect do dashboard
      window.location.href = '/app/dashboard';
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd logowania',
        description: error.message,
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {enableGoogleOAuth ? (
        // Google OAuth button
        <Button
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full"
          aria-label="Sign in with Google"
        >
          {isLoading ? 'Przekierowywanie...' : 'Kontynuuj z Google'}
        </Button>
      ) : (
        // Email/Password form
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="twoj@email.com"
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <Label htmlFor="password">Hasło</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Twoje hasło"
              required
              disabled={isLoading}
            />
          </div>

          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? 'Logowanie...' : 'Zaloguj się'}
          </Button>

          <p className="text-sm text-center">
            <a href="/auth/reset-password" className="text-primary hover:underline">
              Zapomniałeś hasła?
            </a>
          </p>

          <p className="text-sm text-center">
            Nie masz konta?{' '}
            <a href="/register" className="text-primary hover:underline">
              Zarejestruj się
            </a>
          </p>
        </form>
      )}
    </div>
  );
}
```

**OAuth Flow** (gdy ENABLE_GOOGLE_OAUTH=true):
1. User kliknie "Kontynuuj z Google"
2. Redirect do Google OAuth consent screen
3. User autoryzuje aplikację
4. Google redirect do `/auth/callback?code=...`
5. Supabase wymienia code na JWT token
6. Token zapisany w httpOnly cookies
7. Redirect do `/app/dashboard`

**Email/Password Flow** (gdy ENABLE_GOOGLE_OAUTH=false):
1. User wpisuje email i hasło
2. Click "Zaloguj się"
3. POST `/api/auth/login` { email, password }
4. Supabase weryfikuje credentials
5. Token zapisany w httpOnly cookies
6. Redirect do `/app/dashboard`

**Walidacja**:
- Sprawdzenie czy user już zalogowany (redirect do dashboard)
- Loading state podczas logowania (spinner + "Logowanie...")
- Error handling dla niepowodzeń auth
- Client-side validation (Zod schemas)

---

#### 1.2.3 Register Page (`/register`) - PublicLayout

**Cel**: Rejestracja nowego użytkownika (gdy OAuth jest wyłączony).

**Struktura Astro**:
```astro
---
// src/pages/register.astro
import PublicLayout from '../layouts/PublicLayout.astro';
import RegisterForm from '../components/auth/RegisterForm';

// Redirect jeśli już zalogowany
const user = Astro.locals.user;
if (user) {
  return Astro.redirect('/app/dashboard');
}

// Sprawdź czy Google OAuth jest włączony
const enableGoogleOAuth = import.meta.env.ENABLE_GOOGLE_OAUTH === 'true';

// Jeśli OAuth enabled, redirect do login (no registration page needed)
if (enableGoogleOAuth) {
  return Astro.redirect('/login');
}
---

<PublicLayout title="Zarejestruj się - 10xCards">
  <div class="centered-card">
    <h1>Zarejestruj się</h1>
    <p class="text-gray-600 mb-4">
      Utwórz konto aby zacząć tworzyć fiszki z AI
    </p>
    <RegisterForm client:load />
  </div>
</PublicLayout>
```

**RegisterForm.tsx** (React component):
```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';

export function RegisterForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Walidacja hasła
    if (password !== confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Błąd',
        description: 'Hasła nie są identyczne',
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Registration failed');
      }

      setIsSuccess(true);
      toast({
        title: 'Rejestracja pomyślna!',
        description: 'Sprawdź swoją skrzynkę pocztową aby potwierdzić konto',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd rejestracji',
        description: error.message,
      });
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="text-center space-y-4">
        <div className="text-green-600">
          <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        </div>
        <h2 className="text-xl font-bold">Sprawdź swoją skrzynkę pocztową</h2>
        <p className="text-gray-600">
          Wysłaliśmy link potwierdzający na adres <strong>{email}</strong>
        </p>
        <p className="text-sm text-gray-500">
          Kliknij link w emailu aby aktywować konto i zalogować się.
        </p>
        <Button onClick={() => window.location.href = '/login'} className="mt-4">
          Wróć do logowania
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="twoj@email.com"
          required
          disabled={isLoading}
        />
      </div>

      <div>
        <Label htmlFor="password">Hasło</Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 znaków"
          required
          disabled={isLoading}
        />
        <p className="text-xs text-gray-500 mt-1">
          Hasło musi zawierać: wielką literę, małą literę i cyfrę
        </p>
      </div>

      <div>
        <Label htmlFor="confirmPassword">Potwierdź hasło</Label>
        <Input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Wpisz hasło ponownie"
          required
          disabled={isLoading}
        />
      </div>

      <Button type="submit" disabled={isLoading} className="w-full">
        {isLoading ? 'Rejestrowanie...' : 'Zarejestruj się'}
      </Button>

      <p className="text-sm text-center">
        Masz już konto?{' '}
        <a href="/login" className="text-primary hover:underline">
          Zaloguj się
        </a>
      </p>
    </form>
  );
}
```

**Kluczowe elementy**:
- **Email input**: Walidacja email format
- **Password input**: Minimum 8 znaków, wielka/mała litera, cyfra
- **Confirm password**: Musi być identyczne
- **Success state**: Komunikat o wysłaniu emaila z potwierdzeniem
- **Error handling**: Toast notifications

**Walidacja**:
- Client-side: React Hook Form + Zod (real-time)
- Server-side: Zod schemas + Supabase validation
- Password match check przed submit

---

#### 1.2.3 OAuth Callback (`/auth/callback`)

**Cel**: Obsługa powrotu z Google OAuth i finalizacja logowania.

**Struktura Astro**:
```astro
---
// src/pages/auth/callback.astro
import { createSupabaseServerInstance } from '../db/supabase.client';

const supabase = createSupabaseServerInstance({
  cookies: Astro.cookies,
  headers: Astro.request.headers,
});

// Wymień code z URL na session
const { error } = await supabase.auth.exchangeCodeForSession(
  new URL(Astro.request.url).searchParams.get('code') || ''
);

if (error) {
  return Astro.redirect('/login?error=oauth_failed');
}

// Sprawdź czy user ma profil w bazie
const { data: { user } } = await supabase.auth.getUser();

if (user) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .single();

  // Jeśli brak profilu, utwórz (first login)
  if (!profile) {
    await supabase.from('profiles').insert({
      id: user.id,
      role: 'user',
      preferences: { language: 'en' },
    });
  }
}

return Astro.redirect('/app/dashboard');
---

<html>
  <body>
    <p>Logowanie...</p>
  </body>
</html>
```

**Proces**:
1. Odbierz `code` z query params
2. Wymień code na session (Supabase)
3. Sprawdź czy user ma profil w `profiles` table
4. Jeśli nie, utwórz profil z domyślnymi ustawieniami
5. Redirect do `/app/dashboard`

**Error handling**:
- Jeśli brak `code`: redirect `/login?error=missing_code`
- Jeśli exchange fails: redirect `/login?error=oauth_failed`
- Jeśli database error: redirect `/login?error=server_error`

---

#### 1.2.4 Dashboard (`/app/dashboard`) - AppLayout

**Cel**: Centralny hub po zalogowaniu z informacjami o sesji użytkownika.

**Struktura Astro**:
```astro
---
// src/pages/app/dashboard.astro
import AppLayout from '../../layouts/AppLayout.astro';
import QuickActions from '../../components/dashboard/QuickActions';

const user = Astro.locals.user;

// Middleware już sprawdził autentykację, tutaj tylko fallback
if (!user) {
  return Astro.redirect('/login');
}
---

<AppLayout title="Dashboard" pageTitle="Dashboard">
  <div class="dashboard-container">
    <h1>Witaj, {user.email}!</h1>
    
    <QuickActions client:load />
    
    <!-- Statistics cards, recent activity -->
  </div>
</AppLayout>
```

**AppLayout.astro** (z TopBar):
```astro
---
// src/layouts/AppLayout.astro
import Sidebar from '../components/layout/Sidebar.astro';
import TopBar from '../components/layout/TopBar';
import LimitsWidget from '../components/limits/LimitsWidget';
import UserMenu from '../components/auth/UserMenu';
---

<html>
  <head>
    <title>{pageTitle} - 10xCards</title>
  </head>
  <body>
    <div class="flex h-screen">
      <Sidebar />
      
      <div class="flex-1 flex flex-col">
        <TopBar>
          <LimitsWidget client:load userId={user.id} />
          <UserMenu client:load user={user} />
        </TopBar>
        
        <main class="flex-1 overflow-auto p-6">
          <slot />
        </main>
      </div>
    </div>
  </body>
</html>
```

**UserMenu.tsx** (React component):
```typescript
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useRouter } from '@/lib/router';

interface UserMenuProps {
  user: { email: string; id: string; role: string };
}

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const initials = user.email
    .split('@')[0]
    .substring(0, 2)
    .toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Avatar className="cursor-pointer">
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push('/app/profile')}>
          Profil
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push('/app/usage')}>
          Statystyki użycia
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleLogout}>
          Wyloguj się
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

**Kluczowe elementy**:
- **Sidebar**: Nawigacja główna (Dashboard, Generate, Library, Decks, Profile)
- **TopBar**: Breadcrumbs, LimitsWidget, UserMenu
- **UserMenu**: Avatar z inicjałami, dropdown z opcjami (Profil, Statystyki, Wyloguj)
- **Quick Actions**: "Generate Cards", "Start Learning"

**Stan sesji**:
- User object dostępny z `Astro.locals.user`
- Email wyświetlany w powitaniu
- Role badge (User/Admin) w UserMenu

---

#### 1.2.5 Profile Page (`/app/profile`) - AppLayout

**Cel**: Zarządzanie preferencjami użytkownika i usuwanie konta.

**Struktura Astro**:
```astro
---
// src/pages/app/profile.astro
import AppLayout from '../../layouts/AppLayout.astro';
import ProfileForm from '../../components/profile/ProfileForm';
import DangerZone from '../../components/profile/DangerZone';
import { createSupabaseServerInstance } from '../../db/supabase.client';

const user = Astro.locals.user;
if (!user) return Astro.redirect('/login');

const supabase = createSupabaseServerInstance({
  cookies: Astro.cookies,
  headers: Astro.request.headers,
});

// Pobierz pełne dane profilu
const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', user.id)
  .single();

// Pobierz limity
const { data: limits } = await supabase
  .from('user_daily_usage')
  .select('*')
  .eq('user_id', user.id)
  .eq('date', new Date().toISOString().split('T')[0])
  .single();
---

<AppLayout title="Profil" pageTitle="Profil użytkownika">
  <div class="profile-container max-w-4xl mx-auto">
    <h1>Profil użytkownika</h1>
    
    <!-- Sekcja info -->
    <section class="profile-section">
      <h2>Informacje o koncie</h2>
      <div class="info-grid">
        <div>
          <label>Email:</label>
          <p>{user.email}</p>
        </div>
        <div>
          <label>Rola:</label>
          <span class="badge">{profile.role}</span>
        </div>
      </div>
    </section>
    
    <!-- Preferencje -->
    <section class="profile-section">
      <h2>Preferencje</h2>
      <ProfileForm 
        client:load 
        initialPreferences={profile.preferences}
        userId={user.id}
      />
    </section>
    
    <!-- Limity -->
    <section class="profile-section">
      <h2>Limity użycia</h2>
      <div class="limits-card">
        <p>Tokeny: {limits?.token_count || 0} / 100,000</p>
        <p>Generacje: {limits?.generation_count || 0} / 50</p>
        <a href="/app/usage">Zobacz szczegółową historię</a>
      </div>
    </section>
    
    <!-- Dangerous Zone -->
    <DangerZone client:load userId={user.id} />
  </div>
</AppLayout>
```

**ProfileForm.tsx** (React component):
```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/components/ui/use-toast';

interface ProfileFormProps {
  initialPreferences: { language: string };
  userId: string;
}

export function ProfileForm({ initialPreferences, userId }: ProfileFormProps) {
  const [language, setLanguage] = useState(initialPreferences.language);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preferences: { language },
        }),
      });

      if (!response.ok) throw new Error('Update failed');

      toast({
        title: 'Zapisano',
        description: 'Preferencje zostały zaktualizowane',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd',
        description: 'Nie udało się zapisać preferencji',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
      <div className="space-y-4">
        <div>
          <Label>Język interfejsu</Label>
          <RadioGroup value={language} onValueChange={setLanguage}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="en" id="en" />
              <Label htmlFor="en">English</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="pl" id="pl" />
              <Label htmlFor="pl">Polski</Label>
            </div>
          </RadioGroup>
        </div>
        
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Zapisywanie...' : 'Zapisz'}
        </Button>
      </div>
    </form>
  );
}
```

**DangerZone.tsx** (React component):
```typescript
import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';

export function DangerZone({ userId }: { userId: string }) {
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDeleteAccount = async () => {
    if (!confirmCheckbox || !confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Błąd',
        description: 'Musisz potwierdzić usunięcie konta',
      });
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch('/api/users/me', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Confirm-Deletion': 'true',
        },
        body: JSON.stringify({ password: confirmPassword }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }

      // Redirect do landing page po usunięciu
      window.location.href = '/?deleted=true';
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd usuwania konta',
        description: error.message,
      });
      setIsDeleting(false);
    }
  };

  return (
    <section className="danger-zone border-red-500 border-2 p-6 rounded-lg">
      <h2 className="text-red-600">Strefa niebezpieczna</h2>
      <p className="text-gray-600 mb-4">
        Trwałe usunięcie konta i wszystkich danych
      </p>
      
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive">Usuń konto</Button>
        </AlertDialogTrigger>
        
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Czy na pewno?</AlertDialogTitle>
            <AlertDialogDescription>
              Ta akcja jest nieodwracalna. Wszystkie Twoje fiszki, talie i
              postępy zostaną trwale usunięte.
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="password">Wpisz hasło aby potwierdzić</label>
              <Input
                id="password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Twoje hasło"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="confirm"
                checked={confirmCheckbox}
                onCheckedChange={(checked) => setConfirmCheckbox(!!checked)}
              />
              <label htmlFor="confirm">
                Rozumiem, że moje dane zostaną usunięte
              </label>
            </div>
          </div>
          
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              disabled={!confirmCheckbox || !confirmPassword || isDeleting}
              className="bg-red-600"
            >
              {isDeleting ? 'Usuwanie...' : 'Trwale usuń konto'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
```

**Walidacja usuwania konta**:
- ✅ Checkbox: "Rozumiem, że moje dane zostaną usunięte"
- ✅ Password input: Weryfikacja hasła przez re-authentication
- ✅ Header `X-Confirm-Deletion: true`
- ✅ Multi-step confirmation (AlertDialog)

---

#### 1.2.6 Reset Password (`/auth/reset-password`)

**Cel**: Umożliwienie odzyskania hasła przez email.

**Struktura Astro**:
```astro
---
// src/pages/auth/reset-password.astro
import PublicLayout from '../../layouts/PublicLayout.astro';
import ResetPasswordForm from '../../components/auth/ResetPasswordForm';
---

<PublicLayout title="Resetuj hasło - 10xCards">
  <div class="centered-card max-w-md mx-auto">
    <h1>Resetuj hasło</h1>
    <p class="text-gray-600 mb-4">
      Wyślemy link do resetowania hasła na Twój email
    </p>
    <ResetPasswordForm client:load />
  </div>
</PublicLayout>
```

**ResetPasswordForm.tsx** (React component):
```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';

export function ResetPasswordForm() {
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) throw new Error('Failed to send reset email');

      setSent(true);
      toast({
        title: 'Email wysłany',
        description: 'Sprawdź swoją skrzynkę pocztową',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd',
        description: 'Nie udało się wysłać emaila resetującego',
      });
    } finally {
      setIsSending(false);
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <p className="text-green-600">
          Email z linkiem resetującym został wysłany!
        </p>
        <Button onClick={() => window.location.href = '/login'} className="mt-4">
          Wróć do logowania
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="email">Adres email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="twoj@email.com"
          required
        />
      </div>
      
      <Button type="submit" disabled={isSending} className="w-full">
        {isSending ? 'Wysyłanie...' : 'Wyślij link resetujący'}
      </Button>
      
      <p className="text-sm text-center">
        <a href="/login" className="text-primary hover:underline">
          Wróć do logowania
        </a>
      </p>
    </form>
  );
}
```

**Flow odzyskiwania hasła**:
1. User wchodzi na `/auth/reset-password`
2. Wpisuje email i klika "Wyślij link resetujący"
3. POST `/api/auth/reset-password` { email }
4. Supabase wysyła email z linkiem
5. User klika link → redirect do `/auth/update-password?token=...`
6. User wpisuje nowe hasło
7. POST `/api/auth/update-password` { token, newPassword }
8. Redirect do `/login` z success message

---

### 1.3 Komunikaty błędów i walidacja

#### 1.3.1 Błędy logowania

**Przypadki**:

| Błąd | Komunikat | Akcja |
|------|-----------|-------|
| `invalid_credentials` | "Nieprawidłowy email lub hasło" | Użytkownik może spróbować ponownie |
| `oauth_failed` | "Logowanie przez Google nie powiodło się" | Link do "Spróbuj ponownie" |
| `missing_code` | "Brak kodu autoryzacji" | Redirect do `/login` |
| `email_not_confirmed` | "Potwierdź swój email przed zalogowaniem" | Link do "Wyślij ponownie email" |
| `server_error` | "Wystąpił błąd serwera. Spróbuj ponownie" | Toast notification |

**Implementacja**:
```typescript
// src/lib/auth-errors.ts
export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Nieprawidłowy email lub hasło',
  oauth_failed: 'Logowanie przez Google nie powiodło się',
  missing_code: 'Brak kodu autoryzacji',
  email_not_confirmed: 'Potwierdź swój email przed zalogowaniem',
  server_error: 'Wystąpił błąd serwera. Spróbuj ponownie',
};

export function getAuthErrorMessage(errorCode: string): string {
  return AUTH_ERROR_MESSAGES[errorCode] || 'Nieznany błąd';
}
```

**Wyświetlanie błędów**:
```typescript
// W LoginForm.tsx
const searchParams = new URLSearchParams(window.location.search);
const error = searchParams.get('error');

useEffect(() => {
  if (error) {
    toast({
      variant: 'destructive',
      title: 'Błąd logowania',
      description: getAuthErrorMessage(error),
    });
  }
}, [error]);
```

#### 1.3.2 Walidacja formularzy

**Email validation** (Zod schema):
```typescript
import { z } from 'zod';

export const emailSchema = z.string()
  .email('Nieprawidłowy format email')
  .min(5, 'Email musi mieć przynajmniej 5 znaków')
  .max(255, 'Email jest za długi');

export const passwordSchema = z.string()
  .min(8, 'Hasło musi mieć przynajmniej 8 znaków')
  .max(72, 'Hasło jest za długie')
  .regex(/[A-Z]/, 'Hasło musi zawierać wielką literę')
  .regex(/[a-z]/, 'Hasło musi zawierać małą literę')
  .regex(/[0-9]/, 'Hasło musi zawierać cyfrę');
```

**Real-time validation** (React Hook Form):
```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const form = useForm({
  resolver: zodResolver(emailSchema),
  mode: 'onBlur', // Validate on blur (UX-friendly)
});

// Wyświetl błędy
{form.formState.errors.email && (
  <p className="text-red-600 text-sm">
    {form.formState.errors.email.message}
  </p>
)}
```

#### 1.3.3 Loading states

**Button loading state**:
```typescript
<Button disabled={isLoading}>
  {isLoading ? (
    <>
      <Spinner className="mr-2" />
      Logowanie...
    </>
  ) : (
    'Zaloguj się'
  )}
</Button>
```

**Page loading skeleton**:
```typescript
// src/components/auth/LoginSkeleton.tsx
export function LoginSkeleton() {
  return (
    <div className="centered-card animate-pulse">
      <div className="h-8 bg-gray-200 rounded w-3/4 mb-4"></div>
      <div className="h-12 bg-gray-200 rounded w-full mb-2"></div>
      <div className="h-10 bg-gray-200 rounded w-full"></div>
    </div>
  );
}
```

---

### 1.4 Relacje między komponentami

```
Landing Page (/)
    └─> LoginButton
        └─> onClick → Redirect to Google OAuth
            └─> /auth/callback
                └─> Exchange code → Create session
                    └─> /app/dashboard

Dashboard (/app/dashboard)
    ├─> TopBar
    │   ├─> LimitsWidget (React Query)
    │   └─> UserMenu
    │       └─> onClick "Wyloguj" → POST /api/auth/logout
    │           └─> Redirect to /
    └─> Sidebar
        └─> Link to /app/profile

Profile (/app/profile)
    ├─> ProfileForm
    │   └─> onSubmit → PATCH /api/users/me
    └─> DangerZone
        └─> AlertDialog
            └─> onConfirm → DELETE /api/users/me
                └─> Redirect to /
```

---

## 2. LOGIKA BACKENDOWA

### 2.1 Architektura API

System autentykacji 10xCards wykorzystuje **Supabase Auth** jako backend z integracją przez **Astro API routes**. Architektura opiera się na:

- **Supabase Auth**: OAuth Google, session management, JWT tokens
- **Astro Middleware**: Weryfikacja sesji, ochrona routes
- **API Endpoints**: Astro API routes dla operacji auth
- **Database**: PostgreSQL (Supabase) z RLS policies

#### 2.1.1 Struktura endpointów API

```
/api/auth/
├── session.ts        (GET)  - Sprawdzenie statusu sesji
├── login.ts          (POST) - Logowanie email/password
├── register.ts       (POST) - Rejestracja email/password
├── logout.ts         (POST) - Wylogowanie użytkownika
└── reset-password.ts (POST) - Odzyskiwanie hasła

/api/users/
├── me.ts             (GET, PATCH, DELETE) - Zarządzanie profilem
└── me/limits.ts      (GET) - Limity użycia
```

### 2.2 Endpointy API

#### 2.2.1 POST /api/auth/login

**Cel**: Logowanie użytkownika przez email i hasło (gdy OAuth jest wyłączony).

**Authentication**: None

**Request**:
```json
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response 200 OK**:
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user"
  }
}
```

**Response 400 Bad Request**:
```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

**Response 401 Unauthorized** (email not confirmed):
```json
{
  "error": {
    "code": "EMAIL_NOT_CONFIRMED",
    "message": "Please confirm your email before logging in"
  }
}
```

**Implementacja**:
```typescript
// src/pages/api/auth/login.ts
import type { APIRoute } from 'astro';
import { createSupabaseServerInstance } from '../../../db/supabase.client';
import { emailSchema, passwordSchema } from '../../../lib/validation';
import { ZodError } from 'zod';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const { email, password } = await request.json();

    // Walidacja
    emailSchema.parse(email);
    passwordSchema.parse(password);

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    // Logowanie
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Mapowanie błędów Supabase
      if (error.message.includes('Invalid login credentials')) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Invalid email or password',
            },
          }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      if (error.message.includes('Email not confirmed')) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'EMAIL_NOT_CONFIRMED',
              message: 'Please confirm your email before logging in',
            },
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      throw error;
    }

    // Pobierz role z profiles
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    return new Response(
      JSON.stringify({
        user: {
          id: data.user.id,
          email: data.user.email,
          role: profile?.role || 'user',
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: error.errors[0].message,
          },
        }),
        {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    console.error('Login error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to login',
        },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
```

**Rate limiting**: 5 attempts per 15 minutes per IP.

---

#### 2.2.2 POST /api/auth/register

**Cel**: Rejestracja nowego użytkownika przez email i hasło.

**Authentication**: None

**Request**:
```json
POST /api/auth/register
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "StrongPass123"
}
```

**Response 201 Created**:
```json
{
  "user": {
    "id": "uuid",
    "email": "newuser@example.com",
    "email_confirmed": false
  },
  "message": "Registration successful. Please check your email to confirm your account."
}
```

**Response 409 Conflict**:
```json
{
  "error": {
    "code": "USER_ALREADY_EXISTS",
    "message": "User with this email already exists"
  }
}
```

**Response 422 Unprocessable Entity**:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Password must contain at least 8 characters"
  }
}
```

**Implementacja**:
```typescript
// src/pages/api/auth/register.ts
import type { APIRoute } from 'astro';
import { createSupabaseServerInstance } from '../../../db/supabase.client';
import { emailSchema, passwordSchema } from '../../../lib/validation';
import { ZodError } from 'zod';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const { email, password } = await request.json();

    // Walidacja
    emailSchema.parse(email);
    passwordSchema.parse(password);

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    // Rejestracja
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${new URL(request.url).origin}/auth/callback`,
      },
    });

    if (error) {
      // Mapowanie błędów
      if (error.message.includes('User already registered')) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'USER_ALREADY_EXISTS',
              message: 'User with this email already exists',
            },
          }),
          {
            status: 409,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      throw error;
    }

    // Utwórz profil (jeśli auto-confirm jest wyłączony w Supabase)
    if (data.user) {
      await supabase.from('profiles').insert({
        id: data.user.id,
        role: 'user',
        preferences: { language: 'en' },
      });
    }

    return new Response(
      JSON.stringify({
        user: {
          id: data.user?.id,
          email: data.user?.email,
          email_confirmed: data.user?.email_confirmed_at !== null,
        },
        message: 'Registration successful. Please check your email to confirm your account.',
      }),
      {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: error.errors[0].message,
          },
        }),
        {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    console.error('Registration error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to register',
        },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
```

**Email confirmation**:
- Supabase wysyła email z linkiem potwierdzającym
- Link redirect do `/auth/callback?token_hash=...`
- Po potwierdzeniu, user może się zalogować

**Rate limiting**: 3 registrations per hour per IP.

---

#### 2.2.3 GET /api/auth/session

**Cel**: Sprawdzenie statusu sesji użytkownika.

**Authentication**: Optional

**Request**:
```
GET /api/auth/session
Headers: Cookie (httpOnly session token)
```

**Response 200 OK** (authenticated):
```json
{
  "authenticated": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user"
  }
}
```

**Response 200 OK** (not authenticated):
```json
{
  "authenticated": false,
  "user": null
}
```

**Implementacja**:
```typescript
// src/pages/api/auth/session.ts
import type { APIRoute } from 'astro';
import { createSupabaseServerInstance } from '../../../db/supabase.client';

export const GET: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServerInstance({
    cookies,
    headers: request.headers,
  });

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return new Response(
      JSON.stringify({
        authenticated: false,
        user: null,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Pobierz role z profiles table
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  return new Response(
    JSON.stringify({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        role: profile?.role || 'user',
      },
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
};
```

**Użycie**:
- Client-side: React Query hook `useSession()`
- Server-side: Middleware `Astro.locals.user`

---

#### 2.2.2 POST /api/auth/logout

**Cel**: Wylogowanie użytkownika i unieważnienie sesji.

**Authentication**: Required

**Request**:
```
POST /api/auth/logout
Headers: Cookie (httpOnly session token)
```

**Response 200 OK**:
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

**Response 401 Unauthorized**:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Not authenticated"
  }
}
```

**Implementacja**:
```typescript
// src/pages/api/auth/logout.ts
import type { APIRoute } from 'astro';
import { createSupabaseServerInstance } from '../../../db/supabase.client';

export const POST: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServerInstance({
    cookies,
    headers: request.headers,
  });

  // Sprawdź czy user jest zalogowany
  const { data: { user }, error: getUserError } = await supabase.auth.getUser();

  if (getUserError || !user) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Not authenticated',
        },
      }),
      {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Wyloguj (unieważnij refresh token)
  const { error } = await supabase.auth.signOut();

  if (error) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'LOGOUT_FAILED',
          message: error.message,
        },
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Usuń cookies (handled by Supabase client)
  return new Response(
    JSON.stringify({
      success: true,
      message: 'Logged out successfully',
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }
  );
};
```

**Proces wylogowania**:
1. Weryfikacja sesji
2. Unieważnienie refresh token (Supabase)
3. Usunięcie httpOnly cookies
4. Clear client-side state (React Query)
5. Redirect do `/`

---

#### 2.2.3 POST /api/auth/reset-password

**Cel**: Wysłanie emaila z linkiem do resetowania hasła.

**Authentication**: None

**Request**:
```json
POST /api/auth/reset-password
Content-Type: application/json

{
  "email": "user@example.com"
}
```

**Response 200 OK**:
```json
{
  "success": true,
  "message": "Password reset email sent"
}
```

**Response 400 Bad Request**:
```json
{
  "error": {
    "code": "INVALID_EMAIL",
    "message": "Invalid email format"
  }
}
```

**Implementacja**:
```typescript
// src/pages/api/auth/reset-password.ts
import type { APIRoute } from 'astro';
import { createSupabaseServerInstance } from '../../../db/supabase.client';
import { emailSchema } from '../../../lib/validation';
import { ZodError } from 'zod';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const { email } = await request.json();

    // Walidacja email
    emailSchema.parse(email);

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    // Wyślij email resetujący (Supabase)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${new URL(request.url).origin}/auth/update-password`,
    });

    if (error) throw error;

    // Zawsze zwracamy sukces (security: nie ujawniamy czy email istnieje)
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Password reset email sent',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_EMAIL',
            message: error.errors[0].message,
          },
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to send reset email',
        },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
```

**Security**: Zawsze zwracamy sukces, nawet jeśli email nie istnieje (zapobiega enumeracji użytkowników).

---

#### 2.2.4 DELETE /api/users/me

**Cel**: Trwałe usunięcie konta użytkownika i wszystkich danych.

**Authentication**: Required

**Request**:
```
DELETE /api/users/me
Headers:
  Cookie: (httpOnly session token)
  X-Confirm-Deletion: true
Content-Type: application/json

{
  "password": "user_password"
}
```

**Response 200 OK**:
```json
{
  "success": true,
  "message": "Account and all data permanently deleted"
}
```

**Response 400 Bad Request** (missing confirmation):
```json
{
  "error": {
    "code": "MISSING_CONFIRMATION",
    "message": "Missing confirmation header"
  }
}
```

**Response 401 Unauthorized** (invalid password):
```json
{
  "error": {
    "code": "INVALID_PASSWORD",
    "message": "Invalid password"
  }
}
```

**Implementacja**:
```typescript
// src/pages/api/users/me.ts
import type { APIRoute } from 'astro';
import { createSupabaseServerInstance } from '../../../db/supabase.client';

export const DELETE: APIRoute = async ({ request, cookies }) => {
  try {
    // Sprawdź confirmation header
    const confirmHeader = request.headers.get('X-Confirm-Deletion');
    if (confirmHeader !== 'true') {
      return new Response(
        JSON.stringify({
          error: {
            code: 'MISSING_CONFIRMATION',
            message: 'Missing confirmation header',
          },
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    // Pobierz current user
    const { data: { user }, error: getUserError } = await supabase.auth.getUser();

    if (getUserError || !user) {
      return new Response(
        JSON.stringify({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Not authenticated',
          },
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const { password } = await request.json();

    // Re-authenticate dla weryfikacji hasła
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password,
    });

    if (signInError) {
      return new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_PASSWORD',
            message: 'Invalid password',
          },
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Usuń z Supabase Auth (to wywołuje cascade delete w bazie przez trigger)
    const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);

    if (deleteError) throw deleteError;

    // Wyloguj
    await supabase.auth.signOut();

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Account and all data permanently deleted',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Delete account error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to delete account',
        },
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
```

**Cascade deletion** (Database trigger):
```sql
-- Automatyczne usuwanie danych użytkownika po usunięciu z auth.users
CREATE OR REPLACE FUNCTION handle_user_deletion()
RETURNS TRIGGER AS $$
BEGIN
  -- Usuń profil (CASCADE usunie flashcards, decks, etc.)
  DELETE FROM profiles WHERE id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_deleted
  BEFORE DELETE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_user_deletion();
```

**Bezpieczeństwo**:
- ✅ Multi-step confirmation (checkbox + password)
- ✅ Header `X-Confirm-Deletion: true`
- ✅ Password re-authentication
- ✅ Cascade delete (database constraints)

---

### 2.3 Middleware i autoryzacja

#### 2.3.1 Astro Middleware

**Cel**: Weryfikacja sesji i ochrona routes.

**Implementacja**:
```typescript
// src/middleware/index.ts
import { createSupabaseServerInstance } from '../db/supabase.client';
import { defineMiddleware } from 'astro:middleware';

// Public paths - bez wymaganej autentykacji
const PUBLIC_PATHS = [
  '/',
  '/login',
  '/register',
  '/auth/callback',
  '/auth/reset-password',
  '/auth/update-password',
  '/api/auth/session',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
  '/api/auth/reset-password',
];

// Admin paths - wymagana rola admin
const ADMIN_PATHS = [
  '/admin',
  '/api/admin',
];

export const onRequest = defineMiddleware(
  async ({ locals, cookies, url, request, redirect }, next) => {
    const pathname = url.pathname;

    // Skip auth check dla public paths
    if (PUBLIC_PATHS.some(path => pathname.startsWith(path))) {
      return next();
    }

    const supabase = createSupabaseServerInstance({
      cookies,
      headers: request.headers,
    });

    // WAŻNE: Zawsze najpierw pobierz user session
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      // Redirect do login dla protected routes
      return redirect(`/login?redirect=${encodeURIComponent(pathname)}`);
    }

    // Pobierz role z profiles table
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    // Sprawdź admin access
    if (ADMIN_PATHS.some(path => pathname.startsWith(path))) {
      if (profile?.role !== 'admin') {
        return new Response('Forbidden', { status: 403 });
      }
    }

    // Dodaj user do locals (dostępne w Astro pages)
    locals.user = {
      id: user.id,
      email: user.email!,
      role: profile?.role || 'user',
    };

    return next();
  }
);
```

**Typ dla Astro.locals**:
```typescript
// src/env.d.ts
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    user?: {
      id: string;
      email: string;
      role: 'user' | 'admin';
    };
  }
}
```

**Flow middleware**:
1. Request → Middleware
2. Check if public path → Skip auth
3. Get user session (Supabase)
4. If no session → Redirect to `/login?redirect=...`
5. Get user role (profiles table)
6. If admin path & not admin → 403 Forbidden
7. Set `Astro.locals.user`
8. Next()

**Redirect after login**:
```typescript
// W /login
const searchParams = new URLSearchParams(window.location.search);
const redirectTo = searchParams.get('redirect') || '/app/dashboard';

// Po sukcesie logowania
window.location.href = redirectTo;
```

#### 2.3.2 RLS Policies (Row Level Security)

**Cel**: Automatyczna filtracja danych na poziomie bazy danych.

**Konfiguracja**:
```sql
-- Enable RLS dla tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_daily_usage ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read their own profile
CREATE POLICY "Users can read own profile"
  ON profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Policy: Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Policy: Users can only read their own flashcards
CREATE POLICY "Users can read own flashcards"
  ON flashcards
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can create flashcards
CREATE POLICY "Users can create flashcards"
  ON flashcards
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update own flashcards
CREATE POLICY "Users can update own flashcards"
  ON flashcards
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy: Users can delete own flashcards (soft delete)
CREATE POLICY "Users can delete own flashcards"
  ON flashcards
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Admins bypass RLS (handled via SECURITY DEFINER functions)
CREATE POLICY "Admins can access all data"
  ON tags
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

**Użycie w kodzie**:
```typescript
// RLS automatycznie filtruje zapytania
const { data: flashcards } = await supabase
  .from('flashcards')
  .select('*');
// Zwraca tylko fiszki zalogowanego użytkownika
```

**Security DEFINER functions** (dla admin operations):
```sql
-- Funkcja do tworzenia tagów (tylko admin)
CREATE OR REPLACE FUNCTION create_tag(
  p_name TEXT,
  p_is_active BOOLEAN DEFAULT true
)
RETURNS tags
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_role TEXT;
  v_new_tag tags;
BEGIN
  -- Sprawdź role
  SELECT role INTO v_role
  FROM profiles
  WHERE id = auth.uid();

  IF v_role != 'admin' THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;

  -- Wstaw tag
  INSERT INTO tags (name, is_active)
  VALUES (p_name, p_is_active)
  RETURNING * INTO v_new_tag;

  RETURN v_new_tag;
END;
$$;
```

---

### 2.4 Walidacja danych wejściowych

#### 2.4.1 Zod schemas

**Shared validation** (client + server):
```typescript
// src/lib/validation.ts
import { z } from 'zod';

export const emailSchema = z.string()
  .email('Nieprawidłowy format email')
  .min(5, 'Email musi mieć przynajmniej 5 znaków')
  .max(255, 'Email jest za długi');

export const passwordSchema = z.string()
  .min(8, 'Hasło musi mieć przynajmniej 8 znaków')
  .max(72, 'Hasło jest za długie')
  .regex(/[A-Z]/, 'Hasło musi zawierać wielką literę')
  .regex(/[a-z]/, 'Hasło musi zawierać małą literę')
  .regex(/[0-9]/, 'Hasło musi zawierać cyfrę');

export const userPreferencesSchema = z.object({
  language: z.enum(['en', 'pl'], {
    errorMap: () => ({ message: 'Nieprawidłowy język' }),
  }),
});

export const deleteAccountSchema = z.object({
  password: passwordSchema,
});
```

#### 2.4.2 Server-side validation

**Example**:
```typescript
// src/pages/api/users/me.ts
import { userPreferencesSchema } from '../../../lib/validation';
import { ZodError } from 'zod';

export const PATCH: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();

    // Walidacja
    const validated = userPreferencesSchema.parse(body.preferences);

    // Update profile
    const supabase = createSupabaseServerInstance({ cookies, headers: request.headers });
    const { data, error } = await supabase
      .from('profiles')
      .update({ preferences: validated })
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;

    return new Response(JSON.stringify(data), { status: 200 });
  } catch (error) {
    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: error.errors[0].message,
            details: error.errors,
          },
        }),
        { status: 422 }
      );
    }

    return new Response(
      JSON.stringify({
        error: {
          code: 'SERVER_ERROR',
          message: 'Failed to update profile',
        },
      }),
      { status: 500 }
    );
  }
};
```

---

### 2.5 Obsługa wyjątków

#### 2.5.1 Error handling middleware

**Cel**: Spójny format błędów API.

**Implementacja**:
```typescript
// src/lib/api-error.ts
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function handleApiError(error: unknown): Response {
  if (error instanceof ApiError) {
    return new Response(
      JSON.stringify({
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
        timestamp: new Date().toISOString(),
      }),
      {
        status: error.statusCode,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Log unexpected errors
  console.error('Unexpected API error:', error);

  return new Response(
    JSON.stringify({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
      timestamp: new Date().toISOString(),
    }),
    {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
```

**Usage w endpoints**:
```typescript
export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    // ... logic
    if (!authorized) {
      throw new ApiError(403, 'FORBIDDEN', 'Insufficient permissions');
    }
    // ... more logic
  } catch (error) {
    return handleApiError(error);
  }
};
```

#### 2.5.2 Kody błędów

| HTTP Status | Code | Opis |
|-------------|------|------|
| 400 | `BAD_REQUEST` | Nieprawidłowe żądanie |
| 401 | `UNAUTHORIZED` | Brak autoryzacji |
| 403 | `FORBIDDEN` | Brak uprawnień |
| 404 | `NOT_FOUND` | Zasób nie znaleziony |
| 409 | `CONFLICT` | Konflikt (np. email exists) |
| 422 | `VALIDATION_ERROR` | Błąd walidacji danych |
| 429 | `RATE_LIMIT_EXCEEDED` | Przekroczono limit |
| 500 | `INTERNAL_ERROR` | Błąd serwera |

---

## 3. SYSTEM AUTENTYKACJI

### 3.1 Architektura Supabase Auth + Astro

System autentykacji 10xCards wykorzystuje **Supabase Auth** jako backend z integracją przez **@supabase/ssr** package dla Astro SSR. Architektura składa się z:

- **Supabase Auth**: OAuth Google, session management, JWT tokens
- **Astro Middleware**: Weryfikacja sesji na każdym request
- **httpOnly Cookies**: Przechowywanie JWT tokens (bezpieczne)
- **RLS Policies**: Automatyczna filtracja danych na poziomie bazy

### 3.2 Authentication Flows

System autentykacji wspiera dwa tryby, konfigurowane przez zmienną środowiskową `ENABLE_GOOGLE_OAUTH`:

- **OAuth Google** (ENABLE_GOOGLE_OAUTH=true) - Logowanie przez Google
- **Email/Password** (ENABLE_GOOGLE_OAUTH=false) - Tradycyjne logowanie

#### 3.2.1 OAuth Google Flow (opcjonalne)

**Wymagania**:
- `ENABLE_GOOGLE_OAUTH=true` w `.env`
- Skonfigurowany Google OAuth w Supabase Dashboard

**Konfiguracja Supabase**:
1. Supabase Dashboard → Authentication → Providers → Google
2. Włącz Google OAuth provider
3. Dodaj Client ID i Client Secret (Google Cloud Console)
4. Skonfiguruj Authorized redirect URIs:
   - Development: `http://localhost:4321/auth/callback`
   - Production: `https://10xcards.com/auth/callback`

**Google Cloud Console setup**:
1. Utwórz OAuth 2.0 Client ID
2. Application type: Web application
3. Authorized redirect URIs: `https://<project-id>.supabase.co/auth/v1/callback`
4. Skopiuj Client ID i Client Secret do Supabase

#### 3.2.2 Sekwencja OAuth (ENABLE_GOOGLE_OAUTH=true)

```mermaid
sequenceDiagram
    autonumber
    participant Browser
    participant Astro
    participant Supabase
    participant Google

    Browser->>Astro: GET /login
    Astro->>Browser: Render LoginForm (OAuth button)
    Browser->>Supabase: signInWithOAuth({ provider: 'google' })
    Supabase->>Google: Redirect to Google consent screen
    Google->>Browser: Show authorization prompt
    Browser->>Google: User approves
    Google->>Astro: Redirect to /auth/callback?code=...
    Astro->>Supabase: exchangeCodeForSession(code)
    Supabase->>Astro: Return JWT tokens
    Astro->>Browser: Set httpOnly cookies
    Astro->>Browser: Redirect to /app/dashboard
```

#### 3.2.3 Sekwencja Email/Password (ENABLE_GOOGLE_OAUTH=false)

**Login Flow**:
```mermaid
sequenceDiagram
    autonumber
    participant Browser
    participant Astro
    participant API
    participant Supabase

    Browser->>Astro: GET /login
    Astro->>Browser: Render LoginForm (email/password)
    Browser->>Browser: User fills email & password
    Browser->>API: POST /api/auth/login { email, password }
    API->>Supabase: signInWithPassword(email, password)
    
    alt Valid credentials
        Supabase->>API: Return user + JWT tokens
        API->>Browser: Set httpOnly cookies
        Browser->>Astro: Redirect to /app/dashboard
    else Invalid credentials
        Supabase->>API: Error: Invalid credentials
        API->>Browser: 400 Bad Request
        Browser->>Browser: Show error toast
    end
```

**Registration Flow**:
```mermaid
sequenceDiagram
    autonumber
    participant Browser
    participant Astro
    participant API
    participant Supabase
    participant Email

    Browser->>Astro: GET /register
    Astro->>Browser: Render RegisterForm
    Browser->>Browser: User fills email & password
    Browser->>API: POST /api/auth/register { email, password }
    API->>Supabase: signUp(email, password)
    
    alt Registration successful
        Supabase->>API: Return user (unconfirmed)
        Supabase->>Email: Send confirmation email
        API->>Browser: 201 Created + success message
        Browser->>Browser: Show "Check your email" message
        
        Note over Browser,Email: User checks email
        Email->>Browser: User clicks confirmation link
        Browser->>Astro: GET /auth/callback?token_hash=...
        Astro->>Supabase: Verify token
        Supabase->>Astro: Confirm email
        Astro->>Browser: Redirect to /login?confirmed=true
    else Email already exists
        Supabase->>API: Error: User already registered
        API->>Browser: 409 Conflict
        Browser->>Browser: Show error toast
    end
```

**Implementacja**:
```typescript
// Client-side: Inicjacja OAuth
import { supabaseClient } from '@/db/supabase.client';

const handleGoogleLogin = async () => {
  const { data, error } = await supabaseClient.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) {
    console.error('OAuth error:', error);
  }
};
```

```astro
---
// Server-side: /auth/callback
import { createSupabaseServerInstance } from '../../db/supabase.client';

const code = new URL(Astro.request.url).searchParams.get('code');

if (!code) {
  return Astro.redirect('/login?error=missing_code');
}

const supabase = createSupabaseServerInstance({
  cookies: Astro.cookies,
  headers: Astro.request.headers,
});

const { error } = await supabase.auth.exchangeCodeForSession(code);

if (error) {
  return Astro.redirect('/login?error=oauth_failed');
}

// Sprawdź czy user ma profil
const { data: { user } } = await supabase.auth.getUser();

if (user) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .single();

  if (!profile) {
    // First login - utwórz profil
    await supabase.from('profiles').insert({
      id: user.id,
      role: 'user',
      preferences: { language: 'en' },
    });
  }
}

return Astro.redirect('/app/dashboard');
---
```

### 3.3 Session Management

#### 3.3.1 JWT Tokens w httpOnly Cookies

**Bezpieczeństwo**:
- ✅ httpOnly: Niedostępne dla JavaScript (XSS protection)
- ✅ secure: Tylko HTTPS (production)
- ✅ sameSite: 'lax' (CSRF protection)
- ✅ path: '/' (dostępne dla całej aplikacji)

**Cookie options**:
```typescript
// src/db/supabase.client.ts
export const cookieOptions: CookieOptionsWithName = {
  path: '/',
  secure: import.meta.env.PROD, // true w production
  httpOnly: true,
  sameSite: 'lax',
};
```

**Struktura cookies**:
```
sb-access-token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
sb-refresh-token: v1.8f7d6e5c4b3a2f1e0d9c8b7a6f5e4d3c2b1a...
```

**Token lifecycle**:
- **Access token**: Expire po 1 godz. (configurable)
- **Refresh token**: Expire po 30 dni
- **Auto-refresh**: Supabase client automatycznie odświeża przed expiry

#### 3.3.2 Supabase Server Instance

**Tworzenie instancji** (zgodnie z @supabase/ssr):
```typescript
// src/db/supabase.client.ts
import type { AstroCookies } from 'astro';
import { createServerClient, type CookieOptionsWithName } from '@supabase/ssr';
import type { Database } from './database.types';

export const cookieOptions: CookieOptionsWithName = {
  path: '/',
  secure: import.meta.env.PROD,
  httpOnly: true,
  sameSite: 'lax',
};

function parseCookieHeader(cookieHeader: string): { name: string; value: string }[] {
  return cookieHeader.split(';').map((cookie) => {
    const [name, ...rest] = cookie.trim().split('=');
    return { name, value: rest.join('=') };
  });
}

export const createSupabaseServerInstance = (context: {
  headers: Headers;
  cookies: AstroCookies;
}) => {
  const supabase = createServerClient<Database>(
    import.meta.env.SUPABASE_URL,
    import.meta.env.SUPABASE_KEY,
    {
      cookieOptions,
      cookies: {
        getAll() {
          return parseCookieHeader(context.headers.get('Cookie') ?? '');
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            context.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  return supabase;
};
```

**Użycie w endpoints**:
```typescript
// API route
const supabase = createSupabaseServerInstance({
  cookies: Astro.cookies,
  headers: Astro.request.headers,
});

const { data: { user } } = await supabase.auth.getUser();
```

**Ważne**: NIE używaj `get()`, `set()`, `remove()` - tylko `getAll()` i `setAll()`.

#### 3.3.3 Auto-refresh tokens

**Client-side** (React Query):
```typescript
// src/lib/auth-client.ts
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabaseClient } from '@/db/supabase.client';

export function useSession() {
  const queryClient = useQueryClient();

  const { data: session, isLoading } = useQuery(['session'], async () => {
    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    return session;
  }, {
    staleTime: 5 * 60 * 1000, // 5 minut
    refetchInterval: 4 * 60 * 1000, // Odśwież co 4 min (przed expiry)
  });

  // Listen for auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange(
      (_event, session) => {
        queryClient.setQueryData(['session'], session);
      }
    );

    return () => subscription.unsubscribe();
  }, [queryClient]);

  return {
    session,
    user: session?.user,
    isLoading,
    isAuthenticated: !!session,
  };
}
```

**Server-side** (Middleware):
```typescript
// src/middleware/index.ts
// Token automatycznie odświeżany przez createSupabaseServerInstance
const supabase = createSupabaseServerInstance({ cookies, headers: request.headers });

// Sprawdź sesję
const { data: { user }, error } = await supabase.auth.getUser();

// Jeśli token wygasł, Supabase automatycznie odświeży
```

### 3.4 Password Recovery Flow

#### 3.4.1 Request reset

**Strona**: `/auth/reset-password`

**Proces**:
1. User wpisuje email
2. POST `/api/auth/reset-password` { email }
3. Supabase wysyła email z linkiem
4. Link zawiera token: `https://10xcards.com/auth/update-password?token=...`

**Email template** (Supabase Dashboard → Authentication → Email Templates):
```html
<h2>Reset hasła - 10xCards</h2>
<p>Kliknij poniższy link aby zresetować hasło:</p>
<a href="{{ .ConfirmationURL }}">Zresetuj hasło</a>
<p>Link wygasa za 1 godzinę.</p>
```

#### 3.4.2 Update password

**Strona**: `/auth/update-password`

**Implementacja**:
```astro
---
// src/pages/auth/update-password.astro
import PublicLayout from '../../layouts/PublicLayout.astro';
import UpdatePasswordForm from '../../components/auth/UpdatePasswordForm';

const token = new URL(Astro.request.url).searchParams.get('token');

if (!token) {
  return Astro.redirect('/login?error=invalid_token');
}
---

<PublicLayout title="Nowe hasło - 10xCards">
  <div class="centered-card max-w-md mx-auto">
    <h1>Ustaw nowe hasło</h1>
    <UpdatePasswordForm client:load token={token} />
  </div>
</PublicLayout>
```

**UpdatePasswordForm.tsx**:
```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { supabaseClient } from '@/db/supabase.client';
import { passwordSchema } from '@/lib/validation';

interface UpdatePasswordFormProps {
  token: string;
}

export function UpdatePasswordForm({ token }: UpdatePasswordFormProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Walidacja
    if (password !== confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Błąd',
        description: 'Hasła nie są identyczne',
      });
      return;
    }

    try {
      passwordSchema.parse(password);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd walidacji',
        description: error.errors[0].message,
      });
      return;
    }

    setIsUpdating(true);

    try {
      // Verify token i update password
      const { error } = await supabaseClient.auth.updateUser({
        password,
      });

      if (error) throw error;

      toast({
        title: 'Sukces',
        description: 'Hasło zostało zmienione',
      });

      // Redirect do login po 2s
      setTimeout(() => {
        window.location.href = '/login?updated=true';
      }, 2000);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Błąd',
        description: error.message,
      });
      setIsUpdating(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="password">Nowe hasło</Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 znaków"
          required
        />
      </div>

      <div>
        <Label htmlFor="confirmPassword">Potwierdź hasło</Label>
        <Input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Wpisz hasło ponownie"
          required
        />
      </div>

      <Button type="submit" disabled={isUpdating} className="w-full">
        {isUpdating ? 'Zapisywanie...' : 'Zmień hasło'}
      </Button>
    </form>
  );
}
```

#### 3.4.3 Security considerations

**Token expiry**: 1 godzina (Supabase default)

**Rate limiting**:
```typescript
// src/pages/api/auth/reset-password.ts
const RATE_LIMIT = 3; // Max 3 requests per hour
const RATE_WINDOW = 60 * 60 * 1000; // 1 hour

// Store w Redis lub memory cache
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export const POST: APIRoute = async ({ request, cookies }) => {
  const { email } = await request.json();

  // Check rate limit
  const now = Date.now();
  const key = email.toLowerCase();
  const limit = rateLimitStore.get(key);

  if (limit && limit.resetAt > now && limit.count >= RATE_LIMIT) {
    return new Response(
      JSON.stringify({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many reset attempts. Try again later.',
        },
      }),
      { status: 429 }
    );
  }

  // Update rate limit
  rateLimitStore.set(key, {
    count: limit ? limit.count + 1 : 1,
    resetAt: limit?.resetAt > now ? limit.resetAt : now + RATE_WINDOW,
  });

  // ... send reset email
};
```

### 3.5 Account Deletion Flow

#### 3.5.1 Multi-step confirmation

**UI Flow**:
1. User → Profile → Dangerous Zone
2. Click "Usuń konto"
3. AlertDialog opens
4. Input password
5. Checkbox: "Rozumiem, że dane zostaną usunięte"
6. Click "Trwale usuń konto"
7. DELETE `/api/users/me` + header `X-Confirm-Deletion: true`
8. Re-authenticate z password
9. Delete z Supabase Auth
10. Database trigger → CASCADE delete wszystkich danych
11. Redirect do `/` z message "Konto usunięte"

**Database cascade**:
```sql
-- profiles table ma ON DELETE CASCADE do:
-- - flashcards
-- - decks
-- - user_daily_usage
-- - review_logs

CREATE TABLE flashcards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  -- ... inne pola
);

CREATE TABLE decks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  -- ... inne pola
);

-- Trigger dla auth.users delete
CREATE OR REPLACE FUNCTION handle_user_deletion()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM profiles WHERE id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_deleted
  BEFORE DELETE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_user_deletion();
```

#### 3.5.2 Data retention

**Zgodnie z RODO**:
- ✅ Wszystkie dane użytkownika usuwane permanentnie
- ✅ Brak soft delete dla konta
- ✅ Backup przez 30 dni (database snapshots, nie user-accessible)

**Audit log** (optional):
```sql
-- Tabela dla audit trail (nie zawiera PII)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_type TEXT NOT NULL,
  user_id UUID, -- Nullable po delete
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Log account deletion
INSERT INTO audit_logs (event_type, user_id, metadata)
VALUES ('account_deleted', user_id, jsonb_build_object(
  'reason', 'user_request',
  'flashcard_count', (SELECT COUNT(*) FROM flashcards WHERE user_id = user_id)
));
```

---

## 4. BEST PRACTICES I SECURITY

### 4.1 Bezpieczeństwo

#### 4.1.1 Cookie security

**httpOnly cookies**:
- ✅ Niedostępne dla JavaScript (XSS protection)
- ✅ Automatyczne zarządzanie przez Supabase

**CSRF protection**:
- ✅ sameSite: 'lax' (zapobiega CSRF)
- ✅ Supabase tokens są signed (nie można sfałszować)

**XSS protection**:
- ✅ Content Security Policy headers
- ✅ Sanitizacja Markdown (no HTML)
- ✅ No dangerouslySetInnerHTML

#### 4.1.2 Rate limiting

**API endpoints**:
- ✅ 1000 requests/min per user (global)
- ✅ 3 password reset/hour per email
- ✅ 5 login attempts/hour per IP

**Implementacja** (Astro middleware):
```typescript
// src/middleware/rate-limit.ts
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit: number, window: number): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (entry && entry.resetAt > now) {
    if (entry.count >= limit) return false;
    entry.count++;
    return true;
  }

  rateLimitStore.set(key, { count: 1, resetAt: now + window });
  return true;
}
```

#### 4.1.3 Logging i monitoring

**Authentication events**:
```typescript
// src/lib/audit-log.ts
export async function logAuthEvent(
  event: 'login' | 'logout' | 'password_reset' | 'account_deleted',
  userId: string | null,
  metadata?: Record<string, any>
) {
  await supabase.from('audit_logs').insert({
    event_type: event,
    user_id: userId,
    metadata,
  });
}
```

**Usage**:
```typescript
// Po login
await logAuthEvent('login', user.id, { provider: 'google' });

// Po logout
await logAuthEvent('logout', user.id);

// Po delete account
await logAuthEvent('account_deleted', user.id, {
  reason: 'user_request',
  flashcard_count: 150,
});
```

### 4.2 Performance

#### 4.2.1 Session caching

**React Query** (client-side):
```typescript
const { data: session } = useQuery(['session'], fetchSession, {
  staleTime: 5 * 60 * 1000, // 5 min (nie refetch jeśli < 5 min)
  cacheTime: 30 * 60 * 1000, // 30 min (keep w cache)
});
```

**Middleware** (server-side):
```typescript
// Cache user role dla request lifecycle (już w Astro.locals)
// Nie ma sensu cachować dłużej - middleware działa raz per request
```

#### 4.2.2 Minimalizacja round-trips

**Single query dla user + profile**:
```typescript
// Zamiast dwóch zapytań:
// 1. await supabase.auth.getUser()
// 2. await supabase.from('profiles').select()

// Użyj JOIN w RPC function:
CREATE OR REPLACE FUNCTION get_user_with_profile()
RETURNS TABLE(
  id UUID,
  email TEXT,
  role TEXT,
  preferences JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    auth.users.id,
    auth.users.email,
    profiles.role,
    profiles.preferences
  FROM auth.users
  JOIN profiles ON auth.users.id = profiles.id
  WHERE auth.users.id = auth.uid();
END;
$$;
```

### 4.3 Testing

#### 4.3.1 Unit tests

**Auth service**:
```typescript
// src/lib/__tests__/auth-service.test.ts
import { describe, it, expect, vi } from 'vitest';
import { getAuthErrorMessage } from '../auth-errors';

describe('Auth service', () => {
  it('should return correct error message for invalid_credentials', () => {
    expect(getAuthErrorMessage('invalid_credentials')).toBe(
      'Nieprawidłowy email lub hasło'
    );
  });

  it('should return default message for unknown error', () => {
    expect(getAuthErrorMessage('unknown_error')).toBe('Nieznany błąd');
  });
});
```

#### 4.3.2 Integration tests

**Auth flow** (Playwright):
```typescript
// tests/auth.spec.ts
import { test, expect } from '@playwright/test';

test('should login with Google OAuth', async ({ page }) => {
  await page.goto('/login');
  
  // Click OAuth button
  await page.click('button:has-text("Kontynuuj z Google")');
  
  // Expect redirect to Google
  await expect(page).toHaveURL(/accounts\.google\.com/);
  
  // Mock OAuth callback (test environment)
  await page.goto('/auth/callback?code=mock_code');
  
  // Expect redirect to dashboard
  await expect(page).toHaveURL('/app/dashboard');
  
  // Verify user menu visible
  await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
});

test('should logout successfully', async ({ page, context }) => {
  // Assume logged in (setup cookies)
  await page.goto('/app/dashboard');
  
  // Click logout
  await page.click('[data-testid="user-menu"]');
  await page.click('button:has-text("Wyloguj się")');
  
  // Verify redirect to home
  await expect(page).toHaveURL('/');
  
  // Verify no auth cookies
  const cookies = await context.cookies();
  expect(cookies.find(c => c.name.startsWith('sb-'))).toBeUndefined();
});
```

---

## 5. DEPLOYMENT I KONFIGURACJA

### 5.1 Environment Variables

**Development** (.env):
```env
# Supabase Configuration
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Authentication Configuration (MVP)
# Set to 'true' to enable Google OAuth, 'false' for email/password only
ENABLE_GOOGLE_OAUTH=false

# Optional: Default user dla dev (przed auth implementation)
DEFAULT_USER_ID=uuid
```

**Production** (DigitalOcean):
```env
# Set via DigitalOcean App Platform environment variables
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Authentication Configuration
ENABLE_GOOGLE_OAUTH=true  # Enable dla production

NODE_ENV=production
```

**Environment variable types**:
```typescript
// src/env.d.ts
interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY: string;
  readonly ENABLE_GOOGLE_OAUTH: string; // 'true' or 'false'
}
```

**.env.example** (dla nowych deweloperów):
```env
# Supabase Configuration
# Get these from https://supabase.com/dashboard/project/_/settings/api
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Authentication Mode
# Set to 'true' to enable Google OAuth (requires Google Cloud Console setup)
# Set to 'false' to use email/password authentication (recommended for MVP)
ENABLE_GOOGLE_OAUTH=false

# Optional: Default user for development (before auth is implemented)
DEFAULT_USER_ID=

# Node Environment
NODE_ENV=development
```

### 5.2 Supabase Configuration

**Authentication settings** (Supabase Dashboard):
```
Authentication → Settings:
  - Site URL: https://10xcards.com
  - Redirect URLs: https://10xcards.com/auth/callback
  - JWT expiry: 3600 (1 hour)
  - Refresh token expiry: 2592000 (30 days)
  - Enable email confirmations: Yes (wymagane dla email/password)
  - Enable password recovery: Yes
  - Minimum password length: 8
```

**Email templates** (dla email/password auth):
- Confirmation email (sign up) - zawiera link aktywacyjny
- Password recovery email - zawiera link resetujący
- Email change confirmation - potwierdzenie zmiany email

**OAuth providers** (opcjonalne, gdy ENABLE_GOOGLE_OAUTH=true):
- Google OAuth: Enabled
- Client ID: xxx.apps.googleusercontent.com
- Client Secret: GOCSPX-xxx

**Konfiguracja providers**:
```
Jeśli ENABLE_GOOGLE_OAUTH=true:
  → Skonfiguruj Google OAuth w Supabase Dashboard
  → Dodaj Client ID i Secret
  → Ustaw redirect URIs w Google Cloud Console

Jeśli ENABLE_GOOGLE_OAUTH=false:
  → Używaj tylko Email/Password provider (domyślnie włączony)
  → Skonfiguruj email templates
  → Włącz email confirmations
```

### 5.3 Deployment Checklist

**Pre-deployment**:
- [ ] Environment variables ustawione w DigitalOcean
  - [ ] SUPABASE_URL
  - [ ] SUPABASE_KEY
  - [ ] SUPABASE_SERVICE_ROLE_KEY
  - [ ] ENABLE_GOOGLE_OAUTH (true/false)
  - [ ] NODE_ENV=production
- [ ] Supabase production URL skonfigurowany
- [ ] Database migrations uruchomione
- [ ] RLS policies aktywne
- [ ] Email templates skonfigurowane (dla email/password)
- [ ] Jeśli ENABLE_GOOGLE_OAUTH=true:
  - [ ] Google OAuth redirect URIs zaktualizowane
  - [ ] Google OAuth skonfigurowany w Supabase

**Post-deployment**:
- [ ] Test auth flow w production (OAuth lub email/password)
- [ ] Test rejestracji (jeśli email/password)
- [ ] Test email confirmation (jeśli email/password)
- [ ] Test password recovery
- [ ] Test account deletion
- [ ] Verify cookies (httpOnly, secure)
- [ ] Check middleware protection
- [ ] Monitor error logs

---

## 6. KONFIGURACJA I ENVIRONMENT-BASED FEATURES

### 6.1 Przełączanie między OAuth a Email/Password

System autentykacji obsługuje dwa tryby konfigurowane przez zmienną środowiskową `ENABLE_GOOGLE_OAUTH`.

#### 6.1.1 Konfiguracja zmiennej środowiskowej

**Development (.env)**:
```env
# Ustaw na 'true' dla OAuth Google, 'false' dla email/password
ENABLE_GOOGLE_OAUTH=false
```

**Production (DigitalOcean App Platform)**:
```
Settings → App-Level Environment Variables:
Key: ENABLE_GOOGLE_OAUTH
Value: true (lub false)
```

**TypeScript type safety**:
```typescript
// src/env.d.ts
interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY: string;
  readonly ENABLE_GOOGLE_OAUTH: string; // 'true' | 'false'
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

#### 6.1.2 Logika przełączania w kodzie

**Server-side (Astro pages)**:
```astro
---
// src/pages/login.astro
const enableGoogleOAuth = import.meta.env.ENABLE_GOOGLE_OAUTH === 'true';
---

<LoginForm client:load enableGoogleOAuth={enableGoogleOAuth} />
```

**Client-side (React components)**:
```typescript
// src/components/auth/LoginForm.tsx
interface LoginFormProps {
  enableGoogleOAuth: boolean;
}

export function LoginForm({ enableGoogleOAuth }: LoginFormProps) {
  if (enableGoogleOAuth) {
    // Render OAuth button
    return <OAuthButton provider="google" />;
  }
  
  // Render email/password form
  return <EmailPasswordForm />;
}
```

**Conditional routing**:
```astro
---
// src/pages/register.astro
const enableGoogleOAuth = import.meta.env.ENABLE_GOOGLE_OAUTH === 'true';

// Jeśli OAuth włączony, register page nie jest potrzebna
if (enableGoogleOAuth) {
  return Astro.redirect('/login');
}
---
```

#### 6.1.3 Macierz funkcjonalności

| Feature | ENABLE_GOOGLE_OAUTH=true | ENABLE_GOOGLE_OAUTH=false |
|---------|-------------------------|--------------------------|
| **Strony** |
| `/login` | ✅ OAuth button | ✅ Email/password form |
| `/register` | ❌ (redirect to /login) | ✅ Registration form |
| `/auth/callback` | ✅ OAuth callback | ✅ Email confirmation |
| `/auth/reset-password` | ❌ (nie potrzebne) | ✅ Password recovery |
| **API Endpoints** |
| `POST /api/auth/login` | ❌ | ✅ |
| `POST /api/auth/register` | ❌ | ✅ |
| `POST /api/auth/logout` | ✅ | ✅ |
| `POST /api/auth/reset-password` | ❌ | ✅ |
| **Supabase Config** |
| Google OAuth provider | ✅ Wymagany | ❌ Opcjonalny |
| Email confirmations | ❌ | ✅ Wymagany |
| Email templates | ❌ | ✅ Wymagane |

#### 6.1.4 Przykładowe konfiguracje

**Konfiguracja 1: MVP z email/password** (Recommended dla MVP)
```env
ENABLE_GOOGLE_OAUTH=false
```

**Zalety**:
- ✅ Brak zależności od Google Cloud Console
- ✅ Pełna kontrola nad procesem rejestracji
- ✅ Łatwiejsze testowanie (brak OAuth redirects)
- ✅ Prostsze setup (tylko Supabase)

**Wady**:
- ❌ User musi potwierdzić email
- ❌ Trzeba zarządzać hasłami (recovery flow)
- ❌ Więcej potencjalnych punktów błędu (validation, email delivery)

**Konfiguracja 2: Production z OAuth**
```env
ENABLE_GOOGLE_OAUTH=true
```

**Zalety**:
- ✅ Lepsze UX (1-click login)
- ✅ Brak zarządzania hasłami
- ✅ Wyższa konwersja (mniej friction)
- ✅ Social proof (Google trust)

**Wady**:
- ❌ Wymaga Google Cloud Console setup
- ❌ Zależność od Google API
- ❌ Bardziej skomplikowany OAuth flow

#### 6.1.5 Migration path

**MVP → Production migration**:
1. Start z `ENABLE_GOOGLE_OAUTH=false` (email/password)
2. Po validacji MVP, skonfiguruj Google OAuth w Supabase
3. Zmień `ENABLE_GOOGLE_OAUTH=true`
4. Deploy z nową konfiguracją
5. Existing users mogą dalej używać email/password (Supabase obsługuje oba)
6. Nowi użytkownicy widzą tylko OAuth

**Rollback plan**:
```bash
# Jeśli OAuth ma problemy w production
# 1. Zmień env variable
ENABLE_GOOGLE_OAUTH=false

# 2. Redeploy aplikacji
# Użytkownicy wrócą do email/password flow
```

#### 6.1.6 Testing strategy

**Unit tests**:
```typescript
// src/lib/__tests__/auth-config.test.ts
import { describe, it, expect } from 'vitest';

describe('Auth configuration', () => {
  it('should enable OAuth when ENABLE_GOOGLE_OAUTH=true', () => {
    // Mock env
    import.meta.env.ENABLE_GOOGLE_OAUTH = 'true';
    
    const enableOAuth = import.meta.env.ENABLE_GOOGLE_OAUTH === 'true';
    expect(enableOAuth).toBe(true);
  });

  it('should disable OAuth when ENABLE_GOOGLE_OAUTH=false', () => {
    import.meta.env.ENABLE_GOOGLE_OAUTH = 'false';
    
    const enableOAuth = import.meta.env.ENABLE_GOOGLE_OAUTH === 'true';
    expect(enableOAuth).toBe(false);
  });
});
```

**Integration tests** (Playwright):
```typescript
// tests/auth-oauth.spec.ts
test.describe('OAuth flow', () => {
  test.use({ 
    env: { ENABLE_GOOGLE_OAUTH: 'true' } 
  });

  test('should show OAuth button when enabled', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('button:has-text("Kontynuuj z Google")')).toBeVisible();
  });
});

// tests/auth-email.spec.ts
test.describe('Email/Password flow', () => {
  test.use({ 
    env: { ENABLE_GOOGLE_OAUTH: 'false' } 
  });

  test('should show email form when OAuth disabled', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});
```

---

## 7. PODSUMOWANIE

### 6.1 Kluczowe komponenty systemu

**Frontend (UI Layer)**:
- Landing Page + LoginForm (OAuth Google lub Email/Password)
- RegisterForm (dla email/password mode)
- Dashboard + UserMenu (session display)
- Profile + DangerZone (account management)
- Middleware protection (redirect unauthorized)
- Environment-based feature switching

**Backend (API Layer)**:
- POST /api/auth/login (email/password authentication)
- POST /api/auth/register (user registration)
- GET /api/auth/session (check session)
- POST /api/auth/logout (sign out)
- POST /api/auth/reset-password (password recovery)
- DELETE /api/users/me (account deletion)

**Infrastructure (Auth Layer)**:
- Supabase Auth (OAuth lub Email/Password, JWT tokens)
- httpOnly cookies (secure storage)
- RLS policies (data filtering)
- Astro middleware (session verification)
- Environment-based configuration (ENABLE_GOOGLE_OAUTH)

### 7.2 Security features

**Authentication**:
- ✅ OAuth Google (no password storage) - opcjonalne
- ✅ Email/Password with confirmation - alternatywa
- ✅ Strong password requirements (8+ chars, uppercase, lowercase, digit)
- ✅ Email confirmation for new accounts
- ✅ Password recovery flow

**Session Security**:
- ✅ httpOnly cookies (XSS protection)
- ✅ sameSite: 'lax' (CSRF protection)
- ✅ JWT tokens (signed, tamper-proof)
- ✅ Auto-refresh tokens (seamless UX)
- ✅ Secure cookies in production (HTTPS only)

**Data Protection**:
- ✅ RLS policies (automatic data filtering)
- ✅ Row-level security (user_id checks)
- ✅ Multi-step account deletion (confirmation + password)
- ✅ Cascade delete (no orphaned data)

**Attack Prevention**:
- ✅ Rate limiting (prevent abuse)
  - 5 login attempts per 15 min per IP
  - 3 registrations per hour per IP
  - 3 password resets per hour per email
- ✅ Input validation (Zod schemas client + server)
- ✅ SQL injection protection (Supabase prepared statements)
- ✅ XSS protection (CSP headers, sanitization)

**Compliance**:
- ✅ Audit logging (authentication events)
- ✅ GDPR compliance (account deletion)
- ✅ Privacy by design (minimal data collection)

### 7.3 Kolejność implementacji

**ZALECANA KOLEJNOŚĆ DLA MVP**: Email/Password first, OAuth later

**Uzasadnienie**:
- Prostsze setup (tylko Supabase, bez Google Cloud Console)
- Łatwiejsze testowanie (brak OAuth redirects)
- Mniejsza zależność od external services
- Pełna kontrola nad flow

### 7.4 Szczegółowy plan implementacji

**Faza 1: Foundation** (2-3 dni)
1. Supabase client setup (`createSupabaseServerInstance`)
2. Middleware z auth check
3. Protected routes (`/app/*`, `/admin/*`)
4. Public routes (`/`, `/login`)

**Faza 2: Authentication Flow** (3-4 dni)
1. POST /api/auth/login endpoint (email/password)
2. POST /api/auth/register endpoint
3. LoginForm component (React) - obsługa obu trybów
4. RegisterForm component (React) - dla email/password
5. OAuth callback handler (`/auth/callback`) - dla OAuth
6. Profile creation (first login/registration)
7. Dashboard with UserMenu
8. Environment-based auth mode switching

**Faza 3: Session Management** (1-2 dni)
1. GET /api/auth/session endpoint
2. POST /api/auth/logout endpoint
3. React Query `useSession()` hook
4. Auto-refresh tokens

**Faza 4: Password Recovery** (1-2 dni)
1. POST /api/auth/reset-password endpoint
2. ResetPasswordForm component
3. UpdatePasswordForm component
4. Email templates (Supabase)

**Faza 5: Account Management** (2-3 dni)
1. Profile page (`/app/profile`)
2. ProfileForm component (preferences)
3. DangerZone component (delete account)
4. DELETE /api/users/me endpoint
5. Database CASCADE delete

**Faza 6: Polish & Testing** (2-3 dni)
1. Error handling + messages
2. Loading states + skeletons
3. Unit tests (auth service)
4. Integration tests (OAuth flow)
5. Security audit (cookies, RLS)

**Total**: ~14-20 dni roboczych (więcej czasu na email/password implementation)

---

## 8. KLUCZOWE DECYZJE I REKOMENDACJE

### 8.1 Rekomendacja dla MVP

**ZALECANE**: Rozpocznij od `ENABLE_GOOGLE_OAUTH=false` (email/password)

**Powody**:
1. **Prostsze setup**: Tylko Supabase, bez Google Cloud Console
2. **Szybsze testowanie**: Brak OAuth redirects i external dependencies
3. **Pełna kontrola**: Własny flow rejestracji i logowania
4. **Łatwiejszy debugging**: Wszystko w jednym miejscu
5. **Mniejsze ryzyko**: Brak zależności od Google API availability

**Migration path do OAuth**:
- Po validacji MVP, dodaj Google OAuth w Supabase
- Zmień `ENABLE_GOOGLE_OAUTH=true`
- Deploy - existing users nadal mogą używać email/password
- Nowi użytkownicy widzą OAuth

### 8.2 Kluczowe uwagi implementacyjne

**Environment variables**:
- ✅ `ENABLE_GOOGLE_OAUTH` kontroluje cały auth flow
- ✅ Jedna zmienna = pełne przełączenie trybu
- ✅ Brak kodu do zmiany, tylko env variable

**Feature parity**:
- ✅ Oba tryby mają pełną funkcjonalność
- ✅ Password recovery tylko dla email/password
- ✅ OAuth callback handler obsługuje oba tryby

**Testing strategy**:
- ✅ Osobne testy dla każdego trybu
- ✅ Environment-based test suites
- ✅ Integration tests z Playwright

**Security**:
- ✅ Rate limiting dla obu trybów
- ✅ Strong password requirements dla email/password
- ✅ OAuth używa Supabase security (PKCE flow)

### 8.3 FAQ

**Q: Czy mogę mieć oba tryby włączone jednocześnie?**  
A: Nie w MVP. System obsługuje jeden tryb na raz. W przyszłości można dodać wybór dla użytkownika.

**Q: Co z existing users po zmianie ENABLE_GOOGLE_OAUTH?**  
A: Supabase obsługuje oba typy użytkowników. Email/password users mogą się logować niezależnie od ustawienia.

**Q: Jak testować lokalnie oba tryby?**  
A: Zmień `.env` i restart dev server. Lub użyj dwóch środowisk (dev1, dev2).

**Q: Czy OAuth jest bezpieczniejszy niż email/password?**  
A: Oba są bezpieczne. OAuth redukuje attack surface (no password storage), ale email/password daje więcej kontroli.

**Q: Jak długo zajmuje setup OAuth vs email/password?**  
A: Email/password: ~30 min. OAuth: ~2-3 godziny (Google Cloud Console, testing redirects).

---

**Koniec specyfikacji**

**Wersja**: 1.1  
**Data**: 2026-01-30  
**Autor**: AI Assistant  
**Status**: ✅ Gotowe do implementacji  
**Changelog**:
- v1.1: Dodano obsługę email/password jako alternatywę dla OAuth
- v1.0: Pierwsza wersja z OAuth Google only
