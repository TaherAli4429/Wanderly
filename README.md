# Wanderly 2.0

An editorial travel discovery and concierge trip-planning mobile application built with **React Native**, **Expo SDK 58**, **TypeScript (`strict`)**, **Expo Router**, **Reanimated**, **Gesture Handler**, **Zustand**, **React Hook Form**, and **Zod**.

> **Frontend / UI Phase:** All screens, validations, animations, filters, itineraries, reviews, wishlist toggles, notifications, and profile preferences operate locally in real time. A typed API service layer (`src/services/api/`) is ready to connect directly to a Python FastAPI backend.

---

## 1. Quick Start

### Prerequisites
- Node.js `20+` (verified on `v24.22.0`)
- **Expo Go** on Android or iOS (all installed dependencies support Expo Go on SDK 58 directly)

### Run Locally
```bash
npm install
npx expo start --lan
```
If port `8081` is already occupied on your machine, specify another port:
```bash
npx expo start --lan --port 8082 --clear
```
Open **Expo Go** on your Android phone (same Wi-Fi network) and scan the terminal QR code or enter `exp://<your-lan-ip>:<port>` manually.

### Verification Commands
```bash
npx tsc --noEmit      # Strict TypeScript verification
npm run lint          # ESLint + React Compiler rules (expo lint)
npx expo-doctor       # Expo dependency and config health checks
npx expo install --check
```

---

## 2. Project Structure

```text
src/
  app/                      # Expo Router screens
    _layout.tsx             # Font loading (Fraunces + Plus Jakarta Sans), hydration, Stack transitions
    index.tsx               # Animated Splash + Ken-Burns + AsyncStorage onboarding/session gate
    onboarding.tsx          # 3 full-bleed parallax slides with journey-line pagination
    showcase.tsx            # Phase 0 interactive UI kit & state showcase (/showcase)
    notifications.tsx       # Day-grouped notifications with swipe & cascade mark-all-read
    (auth)/
      _layout.tsx           # Shared auth Stack transitions
      login.tsx             # Preserved legacy auth + floating inputs + Remember Me + Forgot sheet
      register.tsx          # Preserved legacy signup + password meter + Terms gate + confetti
    (tabs)/
      _layout.tsx           # Custom EditorialTabBar wrapper
      index.tsx             # Home discovery: greeting, expanding search, 3D carousel, landscape rows
      explore.tsx           # Sticky search, filter bottom sheet (price slider), grid <-> list toggle
      saved.tsx             # Wishlist with search, category tabs, sort, gesture swipe-to-remove
      trips.tsx             # Upcoming/Past animated tabs, trip cards, create-trip stepper
      profile.tsx           # Animated avatar, count-up stats, theme switch, settings, logout confirm
    destination/[id].tsx    # Shared-style hero, pinch-zoom gallery, animated weather, budget, reviews
    trips/[id].tsx          # Scroll-drawn itinerary timeline + add/edit/delete activities
    reviews/[id].tsx        # Animated rating distribution, review cards, spring star-input sheet
  components/               # Centralized animated primitives (Button, Input, Checkbox, Badge, etc.)
  features/                 # Feature-scoped sheets, cards, galleries, and sliders
  theme/                    # Light/dark colors, typography, spacing, radii, shadows, icons, motion
  store/                    # Zustand local state + persistence hydration
  mocks/                    # 34 realistic destinations, collections, reviews, trips, notifications
  services/
    api/                    # FastAPI placeholder client, endpoint map, and service methods
    storage/                # Expo SecureStore (tokens/remember-me) & AsyncStorage wrappers
  utils/                    # Zod validation schemas, formatting, responsive helpers
docs/
  FEATURE_INVENTORY.md      # Complete line-by-line inventory of legacy Login/Register rules
  DESIGN_RATIONALE.md       # One-page palette, typography, motif, and motion system rationale
```

---

## 3. What Is Real vs. Mock

### Implemented Real Client-Side Behavior
- **Design System & Accessibility:** Centralized light/dark tokens in `src/theme/` (WCAG AA contrast verified), zero hardcoded UI styles, `useReducedMotionPreference` fallbacks, safe-area handling, and tablet/compact responsiveness (`360x640`, `390x844`, `430x932`, `768+`).
- **Authentication Forms & Rules:** Exact legacy Login & Register validation rules via `react-hook-form` + `zod` (`src/utils/validation.ts`), interactive `Remember Me` checkbox, independent SVG line-draw password toggles, Terms & Conditions modal gate, and password strength/match indicators.
- **Interactive Discovery & Local Persistence:**
  - Live search, tag matching, category/region/rating filtering, gesture-driven price cap slider, and sorting across **34** destinations.
  - Persistent favorites (`useWishlistStore`), trip creation & day-by-day itinerary CRUD (`useTripStore`), local review submission recalculating rating distribution (`useReviewStore`), notification read/dismiss (`useNotificationStore`), dark/light theme preference (`usePreferencesStore`), and secure token/credential storage (`tokenStorage`).

### Mock / Placeholder Scope (No Live Server Yet)
- `src/services/api/authApi.ts` simulates latency (`simulateNetworkDelay`) and issues local `mock_access_*` / `mock_refresh_*` tokens rather than calling a live backend.
- `src/services/api/travelCatalogApi.ts` loads fixture arrays from `src/mocks/*` instead of remote queries.
- Social logins (**Google**, **Apple**, **Facebook**) and **Connected Accounts** cleanly disclose their future FastAPI/OAuth status rather than faking authentication.
- Forgot Password generates an in-app preview confirmation rather than sending real emails.
- Trip planning and destination budgets perform no real bookings or payments.

---

## 4. FastAPI Integration Guide

Target API routes are pre-mapped in [`src/services/api/apiEndpoints.ts`](src/services/api/apiEndpoints.ts) matching `APP_CONFIG.apiBaseUrl` (`src/constants/app.ts`) and expecting the `ApiEnvelope<T>` JSON shape in [`src/services/api/apiClient.ts`](src/services/api/apiClient.ts):

```ts
export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}
```

### Step-by-Step Swap Without Changing UI Screens
1. **Implement a real HTTP client in [`src/services/api/apiClient.ts`](src/services/api/apiClient.ts):**
   - Add a `requestJson<T>(url, options)` helper using `fetch` that injects `Authorization: Bearer <accessToken>` from `tokenStorage.getAccessToken()`, handles HTTP errors with `ApiServiceError(detail, statusCode)`, and attempts `API_ENDPOINTS.auth.refresh` on `401`.
2. **Replace methods in [`src/services/api/authApi.ts`](src/services/api/authApi.ts):**
   - `authApi.login(payload)` → `POST API_ENDPOINTS.auth.login`
   - `authApi.register(payload)` → `POST API_ENDPOINTS.auth.register`
   - `authApi.forgotPassword(email)` → `POST API_ENDPOINTS.auth.forgotPassword`
   - `authApi.updateProfile(current, payload)` → `PUT / PATCH API_ENDPOINTS.users.profile`
   - `authApi.logout()` → `POST API_ENDPOINTS.auth.logout`
3. **Replace methods in [`src/services/api/travelCatalogApi.ts`](src/services/api/travelCatalogApi.ts):**
   - `travelCatalogApi.fetchDestinations()` → `GET API_ENDPOINTS.destinations.list`
   - `travelCatalogApi.toggleFavoriteRemote(destinationId, saved)` → `POST / DELETE API_ENDPOINTS.favorites.byDestination(destinationId)`
   - `travelCatalogApi.fetchReviews()` → `GET API_ENDPOINTS.reviews.list` (and add `POST API_ENDPOINTS.reviews.list` in `useReviewStore.submitReview`)
   - `travelCatalogApi.fetchNotifications()` → `GET API_ENDPOINTS.notifications.list` (plus `markRead` / `markAllRead`)
   - `travelCatalogApi.fetchTrips()` → `GET API_ENDPOINTS.trips.list` (plus `POST / PUT / DELETE` mutations in `useTripStore`)
4. **Update `APP_CONFIG.apiBaseUrl` in [`src/constants/app.ts`](src/constants/app.ts)** (or read `process.env.EXPO_PUBLIC_API_URL`) to point to your running FastAPI server.
