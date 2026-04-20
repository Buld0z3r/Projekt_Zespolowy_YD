# Currenty Backend API

Backend API dla aplikacji mobilnej do pobierania i archiwizacji kursów walut NBP.

## Architektura

Backend wykorzystuje trzywarstwową architekturę cache:
1. **Redis cache** (TTL 1 godzina) - najszybsze źródło danych
2. **PostgreSQL** (Supabase) - trwałe archiwum kursów walut
3. **API NBP** - zewnętrzne źródło danych (zapytania tylko gdy brak lokalnych danych)

## Technologie

- Node.js 20 + Express
- PostgreSQL 15 (Supabase)
- JWT Authentication
- bcrypt (12 rund hashowania)
- Rate Limiting
- Walidacja danych (validator.js)

## Struktura projektu

```
currenty-backend/
├── index.js                 # Główny plik serwera
├── src/
│   ├── config/
│   │   ├── database.js     # Konfiguracja PostgreSQL i Supabase
│   │   └── jwt.js          # Konfiguracja JWT
│   ├── middleware/
│   │   ├── auth.js         # Middleware autoryzacji JWT
│   │   ├── rateLimit.js    # Limity zapytań
│   │   ├── validation.js   # Walidacja danych wejściowych
│   │   └── errorHandler.js # Obsługa błędów
│   ├── services/
│   │   ├── authService.js         # Logika autoryzacji
│   │   ├── nbpService.js          # Integracja z API NBP
│   │   └── searchHistoryService.js # Historia wyszukiwań
│   ├── controllers/
│   │   ├── authController.js    # Kontroler autoryzacji
│   │   ├── ratesController.js   # Kontroler kursów
│   │   └── profileController.js # Kontroler profilu
│   └── routes/
│       ├── authRoutes.js        # Endpointy autoryzacji
│       ├── ratesRoutes.js       # Endpointy kursów
│       └── profileRoutes.js     # Endpointy profilu
└── package.json
```

## API Endpoints

### Autoryzacja (bez JWT)

**POST** `/api/auth/register`
- Rejestracja nowego użytkownika
- Body: `{ email, password }`
- Rate limit: 5 zapytań / 15 min

**POST** `/api/auth/login`
- Logowanie użytkownika
- Body: `{ email, password }`
- Zwraca: JWT token (ważny 7 dni)
- Rate limit: 5 zapytań / 15 min

**POST** `/api/auth/forgot-password`
- Generowanie tokenu resetowania hasła
- Body: `{ email }`
- Rate limit: 5 zapytań / 15 min

**POST** `/api/auth/reset-password`
- Zmiana hasła przy użyciu tokenu
- Body: `{ token, password }`
- Rate limit: 5 zapytań / 15 min

### Kursy walut (wymaga JWT)

**GET** `/api/rates/:currency?date=YYYY-MM-DD`
- Pobieranie kursu dla waluty
- Params: `currency` (3 litery, np. EUR, USD)
- Query: `date` (opcjonalna, format YYYY-MM-DD)
- Automatycznie zapisuje do historii wyszukiwań
- Rate limit: 100 zapytań / 15 min

**GET** `/api/rates/:currency/history?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- Historia kursów dla waluty w zakresie dat
- Params: `currency` (3 litery)
- Query: `startDate`, `endDate` (wymagane)
- Rate limit: 100 zapytań / 15 min

### Profil użytkownika (wymaga JWT)

**GET** `/api/profile/history`
- Historia wyszukiwań użytkownika (ostatnie 50)
- Rate limit: 100 zapytań / 15 min

### Healthcheck

**GET** `/api/health`
- Status serwera
- Bez autoryzacji

## Model bazy danych

### Tabela: users
- `id` (UUID) - PK
- `email` (VARCHAR(255)) - UNIQUE
- `password_hash` (VARCHAR(255)) - bcrypt, 12 rund
- `created_at` (TIMESTAMP)

### Tabela: exchange_rates
- `id` (UUID) - PK
- `currency_code` (VARCHAR(3))
- `rate_date` (DATE) - UNIQUE z currency_code
- `rate_value` (DECIMAL(10,4))
- `fetched_at` (TIMESTAMP)

### Tabela: search_history
- `id` (UUID) - PK
- `user_id` (UUID) - FK → users
- `currency_code` (VARCHAR(3))
- `searched_at` (TIMESTAMP)
- `rate_date` (DATE)
- `rate_value` (DECIMAL(10,4))

### Tabela: password_reset_tokens
- `id` (UUID) - PK
- `user_id` (UUID) - FK → users
- `token` (VARCHAR(128)) - 64 hex
- `expires_at` (TIMESTAMP) - 1 godzina
- `used` (BOOLEAN)
- `created_at` (TIMESTAMP)

## Bezpieczeństwo

- RLS (Row Level Security) włączony na wszystkich tabelach
- JWT tokeny ważne 7 dni
- Hasła hashowane bcrypt (12 rund, ~250ms)
- Rate limiting na wszystkich endpointach
- Walidacja wszystkich danych wejściowych
- CORS włączony
- Timeout 8s na zapytania do NBP API

## Instalacja i uruchomienie

```bash
# Instalacja zależności
npm install

# Uruchomienie serwera
npm start

# Tryb deweloperski (auto-restart)
npm run dev
```

## Zmienne środowiskowe (.env)

```env
SUPABASE_URL=https://twojprojekt.supabase.co
SUPABASE_ANON_KEY=twoj-anon-key
SUPABASE_DB_URL=postgresql://...
JWT_SECRET=twoj-sekretny-klucz-min-32-znaki
PORT=3001
NODE_ENV=development
```

## Integracja z API NBP

API NBP: `https://api.nbp.pl/api/exchangerates/rates/a/{currency}/{date}/?format=json`

- Timeout: 8 sekund
- Fallback: PostgreSQL → NBP API
- Cache: In-memory (1 godzina TTL)
- Obsługa błędów: HTTP 404, timeouty, błędy sieci

## Limity

- Rate limiting autoryzacji: 5 zapytań / 15 min
- Rate limiting API: 100 zapytań / 15 min
- Historia wyszukiwań: max 50 pozycji na użytkownika
- Tokeny resetowania hasła: ważne 1 godzinę

## Graceful Shutdown

Serwer obsługuje sygnały SIGTERM i SIGINT:
1. Zamknięcie serwera HTTP
2. Zakończenie połączeń z bazą danych
3. Timeout 10s na wymuszenie zamknięcia
