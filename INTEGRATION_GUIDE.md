# Przewodnik integracji Frontend-Backend

## Dla zespołu frontendowego

### Przygotowanie środowiska

1. **URL backendu po wdrożeniu:**
   ```
   https://currenty-backend.azurewebsites.net
   ```

2. **Zmienna środowiskowa w React:**
   ```bash
   # .env
   REACT_APP_API_URL=https://currenty-backend.azurewebsites.net
   ```

### Struktura odpowiedzi API

Każda odpowiedź zawiera pole `success`:

```typescript
// Sukces
{
  success: true,
  data: { ... },
  message?: string
}

// Błąd
{
  success: false,
  error: string
}
```

### Przepływ autoryzacji

#### 1. Ekran logowania

```javascript
const handleLogin = async (email, password) => {
  try {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();

    if (result.success) {
      // Zapisz token
      localStorage.setItem('authToken', result.data.token);
      localStorage.setItem('userEmail', result.data.user.email);

      // Przekieruj do głównego ekranu
      navigate('/dashboard');
    } else {
      // Wyświetl błąd
      setError(result.error);
    }
  } catch (error) {
    setError('Network error. Please try again.');
  }
};
```

#### 2. Ekran rejestracji

```javascript
const handleRegister = async (email, password) => {
  try {
    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();

    if (result.success) {
      // Automatyczne logowanie lub przekierowanie
      setMessage('Account created! Please login.');
      navigate('/login');
    } else {
      setError(result.error);
    }
  } catch (error) {
    setError('Network error. Please try again.');
  }
};
```

#### 3. Resetowanie hasła

**Krok 1: Żądanie tokenu**
```javascript
const handleForgotPassword = async (email) => {
  const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });

  const result = await response.json();

  if (result.success) {
    // Pokaż użytkownikowi token (w prawdziwej aplikacji byłby wysłany mailem)
    setResetToken(result.data.token);
    setMessage('Reset token generated. Copy it for the next step.');
  }
};
```

**Krok 2: Zmiana hasła**
```javascript
const handleResetPassword = async (token, newPassword) => {
  const response = await fetch(`${API_URL}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password: newPassword })
  });

  const result = await response.json();

  if (result.success) {
    setMessage('Password reset successful! You can now login.');
    navigate('/login');
  } else {
    setError(result.error);
  }
};
```

### Główny ekran - sprawdzanie kursu

#### 1. Pobranie listy walut dla dropdowna

```javascript
const [currencies, setCurrencies] = useState([]);

useEffect(() => {
  const fetchCurrencies = async () => {
    const response = await fetch(`${API_URL}/api/currencies`);
    const result = await response.json();

    if (result.success) {
      setCurrencies(result.data.currencies);
    }
  };

  fetchCurrencies();
}, []);

// Renderowanie dropdown
<select value={selectedCurrency} onChange={e => setSelectedCurrency(e.target.value)}>
  {currencies.map(curr => (
    <option key={curr.code} value={curr.code}>{curr.code}</option>
  ))}
</select>
```

#### 2. Sprawdzanie kursu

```javascript
const handleCheckRate = async () => {
  const token = localStorage.getItem('authToken');

  // Format daty: YYYY-MM-DD
  const dateParam = selectedDate ? `?date=${selectedDate}` : '';

  try {
    const response = await fetch(
      `${API_URL}/api/rates/${selectedCurrency}${dateParam}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    const result = await response.json();

    if (result.success) {
      // Wyświetl wynik
      setRate(result.data.rate);
      setFormattedRate(result.data.formattedRate); // np. "4.2183 PLN"
      setRateDate(result.data.date);
    } else {
      // Obsługa błędów
      if (response.status === 401) {
        // Token wygasł - wyloguj użytkownika
        localStorage.removeItem('authToken');
        navigate('/login');
      } else {
        setError(result.error);
      }
    }
  } catch (error) {
    setError('Network error. Please try again.');
  }
};
```

#### 3. Wykres historyczny (Chart.js)

```javascript
import { Line } from 'react-chartjs-2';

const [chartData, setChartData] = useState(null);

const fetchHistoricalData = async () => {
  const token = localStorage.getItem('authToken');

  const response = await fetch(
    `${API_URL}/api/rates/${selectedCurrency}/history?days=30`,
    {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }
  );

  const result = await response.json();

  if (result.success) {
    // Dane są gotowe dla Chart.js
    setChartData({
      labels: result.data.chart.labels,
      datasets: [{
        label: `${selectedCurrency} / PLN`,
        data: result.data.chart.values,
        borderColor: 'rgb(255, 165, 0)',
        backgroundColor: 'rgba(255, 165, 0, 0.1)',
        tension: 0.4
      }]
    });
  }
};

// Renderowanie
{chartData && (
  <Line
    data={chartData}
    options={{
      responsive: true,
      plugins: {
        legend: { display: true },
        title: { display: true, text: 'Historical Exchange Rates (30 days)' }
      }
    }}
  />
)}
```

### Ekran profilu

```javascript
const [profile, setProfile] = useState(null);

useEffect(() => {
  const fetchProfile = async () => {
    const token = localStorage.getItem('authToken');

    const response = await fetch(`${API_URL}/api/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (result.success) {
      setProfile(result.data);
    } else if (response.status === 401) {
      // Wyloguj
      localStorage.removeItem('authToken');
      navigate('/login');
    }
  };

  fetchProfile();
}, []);

// Renderowanie
{profile && (
  <div>
    <p>Email: {profile.email}</p>
    <p>Registered: {new Date(profile.registeredAt).toLocaleDateString()}</p>

    <h3>Search History</h3>
    <table>
      <thead>
        <tr>
          <th>Currency</th>
          <th>Date</th>
          <th>Rate (PLN)</th>
          <th>Searched At</th>
        </tr>
      </thead>
      <tbody>
        {profile.searchHistory.map((item, idx) => (
          <tr key={idx}>
            <td>{item.currency}</td>
            <td>{item.date}</td>
            <td>{item.rate.toFixed(4)}</td>
            <td>{new Date(item.searchedAt).toLocaleString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)}
```

### Obsługa błędów 401 (wygasły token)

Stwórz helper do wszystkich zapytań:

```javascript
const fetchWithAuth = async (url, options = {}) => {
  const token = localStorage.getItem('authToken');

  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`
    }
  });

  // Automatyczne wylogowanie przy 401
  if (response.status === 401) {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userEmail');
    window.location.href = '/login';
    throw new Error('Session expired. Please login again.');
  }

  return response;
};

// Użycie
const response = await fetchWithAuth(`${API_URL}/api/rates/EUR`);
const result = await response.json();
```

### Walidacja formularzy

Backend waliduje:
- Email: format email
- Hasło: min 8, max 128 znaków
- Kod waluty: 3 wielkie litery (EUR, USD)
- Data: format YYYY-MM-DD

Frontend powinien walidować przed wysłaniem, aby uniknąć niepotrzebnych zapytań.

### Rate Limiting

- **Autoryzacja:** 5 zapytań / 15 min
- **API:** 100 zapytań / 15 min

Przy przekroczeniu limitu otrzymasz błąd 429:
```json
{
  "success": false,
  "error": "Too many requests, please try again later"
}
```

### Testowanie lokalne

Przed wdrożeniem na Azure możesz testować z lokalnym backendem:

```bash
# Terminal 1: Uruchom backend lokalnie
cd currenty-backend
npm start

# Terminal 2: Uruchom frontend
cd currenty-frontend
REACT_APP_API_URL=http://localhost:3001 npm start
```

### Checklist przed wdrożeniem

- [ ] Zmienna `REACT_APP_API_URL` ustawiona na Azure URL
- [ ] Obsługa błędów 401 (wylogowanie)
- [ ] Walidacja formularzy po stronie frontendu
- [ ] Token zapisany w localStorage
- [ ] Wszystkie zapytania chronione mają nagłówek Authorization
- [ ] Obsługa rate limiting (429)
- [ ] Testy podstawowych przepływów (login, register, sprawdź kurs)

### Najczęstsze problemy

**Problem:** CORS error
**Rozwiązanie:** Backend musi mieć ustawione `FRONTEND_URL` w zmiennych środowiskowych Azure

**Problem:** 401 Unauthorized
**Rozwiązanie:** Sprawdź, czy token jest dodawany do nagłówka `Authorization: Bearer <token>`

**Problem:** 404 Not Found
**Rozwiązanie:** Sprawdź URL endpoint (wielkość liter w kodach walut, format daty)

**Problem:** Token wygasa zbyt szybko
**Rozwiązanie:** Token jest ważny 7 dni - można zwiększyć w konfiguracji backendu

### Kontakt z zespołem backendowym

W razie problemów:
1. Sprawdź logi backendu w Azure
2. Przetestuj endpoint przez Postman/curl
3. Sprawdź format żądania w dokumentacji API
