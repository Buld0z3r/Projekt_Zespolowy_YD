# Currenty Backend API Documentation

Backend URL: `https://currenty-backend.azurewebsites.net` (po wdrożeniu na Azure)

## Format odpowiedzi

Wszystkie endpointy zwracają odpowiedzi w formacie JSON z polem `success`:

**Sukces:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

**Błąd:**
```json
{
  "success": false,
  "error": "Error message"
}
```

## Endpointy autoryzacji (bez JWT)

### 1. Rejestracja użytkownika

**POST** `/api/auth/register`

Request:
```json
{
  "email": "test@example.pl",
  "password": "password123"
}
```

Response (201):
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "uuid",
      "email": "test@example.pl",
      "createdAt": "2024-01-01T12:00:00Z"
    }
  }
}
```

### 2. Logowanie

**POST** `/api/auth/login`

Request:
```json
{
  "email": "test@example.pl",
  "password": "password123"
}
```

Response (200):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "email": "test@example.pl"
    }
  }
}
```

**Token JWT:** Zapisz token i używaj go w nagłówku `Authorization: Bearer <token>` dla chronionych endpointów.

### 3. Zapomniane hasło (generowanie tokenu)

**POST** `/api/auth/forgot-password`

Request:
```json
{
  "email": "test@example.pl"
}
```

Response (200):
```json
{
  "success": true,
  "message": "Password reset token generated",
  "data": {
    "token": "64-character-hex-string"
  }
}
```

### 4. Resetowanie hasła

**POST** `/api/auth/reset-password`

Request:
```json
{
  "token": "64-character-hex-string",
  "password": "newpassword123"
}
```

Response (200):
```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

## Endpointy kursów walut (wymaga JWT)

### 5. Lista dostępnych walut

**GET** `/api/currencies`

Nie wymaga autoryzacji (opcjonalnie można dodać JWT).

Response (200):
```json
{
  "success": true,
  "data": {
    "currencies": [
      {"code": "EUR", "name": "EUR"},
      {"code": "USD", "name": "USD"},
      {"code": "GBP", "name": "GBP"},
      {"code": "CHF", "name": "CHF"},
      ...
    ]
  }
}
```

### 6. Pobranie aktualnego kursu

**GET** `/api/rates/:currency?date=YYYY-MM-DD`

Headers:
```
Authorization: Bearer <jwt-token>
```

Parametry:
- `currency` (path) - kod waluty (EUR, USD, GBP, itp.)
- `date` (query, opcjonalny) - data w formacie YYYY-MM-DD

Przykład: `/api/rates/EUR?date=2024-02-05`

Response (200):
```json
{
  "success": true,
  "data": {
    "currency": "EUR",
    "date": "2024-02-05",
    "rate": 4.2183,
    "formattedRate": "4.2183 PLN"
  }
}
```

**Uwaga:** To wyszukanie zostanie automatycznie dodane do historii użytkownika.

### 7. Historia kursów dla waluty (wykres)

**GET** `/api/rates/:currency/history?days=30`

lub

**GET** `/api/rates/:currency/history?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`

Headers:
```
Authorization: Bearer <jwt-token>
```

Parametry:
- `currency` (path) - kod waluty
- `days` (query) - liczba dni wstecz (domyślnie 30)
- `startDate`, `endDate` (query) - alternatywnie zakres dat

Przykład: `/api/rates/EUR/history?days=30`

Response (200):
```json
{
  "success": true,
  "data": {
    "currency": "EUR",
    "startDate": "2024-01-06",
    "endDate": "2024-02-05",
    "rates": [
      {"currency": "EUR", "date": "2024-02-05", "rate": 4.2183},
      {"currency": "EUR", "date": "2024-02-04", "rate": 4.2150},
      ...
    ],
    "chart": {
      "labels": ["2024-02-05", "2024-02-04", ...],
      "values": [4.2183, 4.2150, ...]
    }
  }
}
```

**Format `chart`** jest przygotowany do użycia z Chart.js na frontendzie:
- `labels` - etykiety osi X (daty)
- `values` - wartości osi Y (kursy)

## Endpointy profilu (wymaga JWT)

### 8. Pełny profil użytkownika

**GET** `/api/profile`

Headers:
```
Authorization: Bearer <jwt-token>
```

Response (200):
```json
{
  "success": true,
  "data": {
    "email": "test@example.pl",
    "registeredAt": "2024-01-01T12:00:00Z",
    "searchHistory": [
      {
        "currency": "EUR",
        "searchedAt": "2024-02-05T14:30:00Z",
        "date": "2024-02-05",
        "rate": 4.2183
      },
      ...
    ]
  }
}
```

### 9. Historia wyszukiwań

**GET** `/api/profile/history`

Headers:
```
Authorization: Bearer <jwt-token>
```

Response (200):
```json
{
  "success": true,
  "data": {
    "history": [
      {
        "currency": "EUR",
        "searchedAt": "2024-02-05T14:30:00Z",
        "date": "2024-02-05",
        "rate": 4.2183
      },
      {
        "currency": "USD",
        "searchedAt": "2024-02-05T14:25:00Z",
        "date": "2024-02-05",
        "rate": 3.9876
      },
      ...
    ]
  }
}
```

**Limit:** Maksymalnie 50 ostatnich wyszukiwań.

## Endpoint statusu

### 10. Health check

**GET** `/api/health`

Nie wymaga autoryzacji.

Response (200):
```json
{
  "status": "ok",
  "timestamp": "2024-02-05T12:00:00Z",
  "service": "Currenty Backend API"
}
```

## Obsługa błędów

### Kody statusu HTTP

- `200` - Sukces
- `201` - Zasób utworzony (rejestracja)
- `400` - Błąd walidacji danych
- `401` - Brak/nieprawidłowy token JWT
- `404` - Zasób nie znaleziony
- `409` - Konflikt (np. email już istnieje)
- `429` - Zbyt wiele zapytań (rate limit)
- `500` - Błąd serwera

### Przykłady błędów

**400 Bad Request:**
```json
{
  "success": false,
  "error": "Invalid email address"
}
```

**401 Unauthorized:**
```json
{
  "success": false,
  "error": "Access token required"
}
```

**404 Not Found:**
```json
{
  "success": false,
  "error": "Exchange rate not found for the specified currency and date"
}
```

**429 Too Many Requests:**
```json
{
  "success": false,
  "error": "Too many requests, please try again later"
}
```

## Rate Limiting

- **Autoryzacja** (`/api/auth/*`): 5 zapytań / 15 minut
- **API** (`/api/rates/*`, `/api/profile/*`): 100 zapytań / 15 minut

## Uwagi dla zespołu frontendowego

1. **Przechowywanie tokenu JWT:**
   - Zapisz token po logowaniu (localStorage lub sessionStorage)
   - Dodawaj do każdego chronionego zapytania: `Authorization: Bearer <token>`

2. **Obsługa błędów:**
   - Sprawdzaj pole `success` w odpowiedzi
   - Wyświetlaj `error` użytkownikowi przy `success: false`
   - Przy 401 - przekieruj do logowania

3. **Format daty:**
   - API przyjmuje i zwraca daty w formacie ISO: `YYYY-MM-DD`

4. **Waluty:**
   - Pobierz listę z `/api/currencies` do dropdowna
   - Wszystkie kody walut to 3 wielkie litery (EUR, USD, GBP)

5. **Wykres historyczny:**
   - Użyj pola `chart.labels` i `chart.values` bezpośrednio w Chart.js
   - Domyślnie API zwraca 30 dni historii

6. **CORS:**
   - Backend ma skonfigurowany CORS
   - Pamiętaj ustawić `FRONTEND_URL` w zmiennych środowiskowych Azure

## Przykładowy kod React

```javascript
// Login
const login = async (email, password) => {
  const response = await fetch('https://currenty-backend.azurewebsites.net/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const result = await response.json();

  if (result.success) {
    localStorage.setItem('token', result.data.token);
    return result.data.user;
  } else {
    throw new Error(result.error);
  }
};

// Get rate with JWT
const getRate = async (currency, date) => {
  const token = localStorage.getItem('token');

  const url = date
    ? `https://currenty-backend.azurewebsites.net/api/rates/${currency}?date=${date}`
    : `https://currenty-backend.azurewebsites.net/api/rates/${currency}`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  const result = await response.json();

  if (result.success) {
    return result.data;
  } else {
    throw new Error(result.error);
  }
};
```
