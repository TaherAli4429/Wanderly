# Wanderly 2.0 — One-Page Design Rationale

**Creative Direction:** *Travel Magazine Meets Private Concierge*  
**Design System Source:** `src/theme/*` (zero hardcoded colors, fonts, radii, shadows, or timings inside components).

---

## 1. Color System (Light & Dark, WCAG AA)
Every color serves an editorial hierarchy where destination photography leads and UI chrome stays calm:
- **Anchor Navy (`#0B1B2B` / Deep `#07131E`):** High-contrast ink on light paper and deep maritime obsidian for dark mode (`surface #112437`, `surfaceRaised #172F46`).
- **Warm Ivory (`#FAF7F2`) & Soft Sand (`#F2ECE1` / `#E5DDD0`):** Paper-like editorial canvas that replaces cold sterile greys while holding `>16:1` contrast against Midnight Navy text (`#0B1B2B`).
- **Muted Teal (`#146C78` light / `#4FB3BF` dark):** Primary brand action color symbolizing charted waters and calm authority.
- **Coral Signal Accent (`#C24430` fill / `#B93E29` ink light / `#F07B67` dark):** One restrained editorial accent reserved for saved hearts, meridian waypoints, active indicators, and high-signal badges—never washed across random gradients.
- **Full Semantic Roles:** `background`, `surface`, `surfaceRaised`, `surfaceMuted`, `surfaceSand`, `navyAnchor`, `textPrimary`, `textSecondary`, `textMuted`, `textInverse`, `primary`, `primarySoft`, `accent`, `accentText`, `accentSoft`, `border`, `borderStrong`, `borderFocus`, `success`, `warning`, `error`, `overlay`, `onPhoto`, `shimmerBase`, `shimmerHighlight`.

## 2. Typography (Editorial Serif + Geometric Sans)
Loaded via `expo-font` using two harmonious families and tabular numerals (`fontVariant: ['tabular-nums']`) for prices:
- **Fraunces (`SemiBold`, `Bold`, `Regular`)**: Display headlines, editorial titles, and price tags (`display 40/46 -0.8`, `h1 32/38 -0.5`, `h2 26/32 -0.3`, `price 22/26 -0.2`).
- **Plus Jakarta Sans (`Regular`, `Medium`, `SemiBold`)**: High-legibility mobile UI (`h3 20/26`, `bodyLg 17/26`, `body 15/22`, `bodySm 13/19`, `label 12/16 +0.4 uppercase`, `caption 11/14 +0.2`, `button 16/20 +0.2`).

## 3. Spatial Grid, Radii, Elevation & Iconography
- **Spacing (4pt grid):** `4, 8, 12, 16, 20, 24, 32, 40, 56, 72` plus explicit sizing contracts (buttons `56/48/40h`, inputs `58h / r16`, bottom tab bar `64 + safe-area`, minimum touch target `44x44`).
- **Radii:** Strictly five tokens—`xs: 10`, `sm: 16`, `md: 24`, `lg: 32`, `full: 9999`—applied concentrically (`24px` outer cards, `16px` inner thumbnails, `32px` sheets/hero promos).
- **Elevation:** Four navy-tinted shadow levels (`sm`, `md`, `lg`, `xl`, tinted `#0B1B2B`) with subtle borders in dark mode—zero harsh black drop shadows.
- **Icons:** `lucide-react-native` only (`strokeWidth={1.75}`, sizes `16 / 20 / 24 / 28px`), zero emoji UI icons.

## 4. Signature Motif: The Meridian Journey Line
Wanderly's unmistakable graphic signature pairs a broken **compass arc**, a **hairline route trajectory**, and a **coral destination dot**:
- **Splash & Brand Mark (`AnimatedLogo` / `MeridianMark`):** Outer compass ring and inner curved route draw cleanly via `strokeDashoffset` before the coral waypoint scales in.
- **Navigation, Pagination & Loaders (`JourneyLine`, `BrandLoader`):** Used as onboarding stretch indicators, hairline section dividers with waypoint nodes, orbital compass loaders, itinerary timelines, and line-art empty states (`EmptyState`).

## 5. Motion Principles (UI-Thread 60fps & Reduced Motion)
Defined centrally in `src/theme/motion.ts`:
- **Durations:** `90ms` (micro tap), `150ms` (fast focus/fade), `240ms` (standard transitions), `360ms` (entrances/draw), `520ms` (cinematic mark/hero), `800ms` (ambient accent).
- **Easings & Springs:** `standard [0.2, 0, 0, 1]`, `emphasized [0.3, 0, 0, 1]`, `decelerate [0, 0, 0.2, 1]`, `accelerate [0.4, 0, 1, 1]`; `gentle`, `snappy`, and `bouncyLight` springs.
- **Performance & Accessibility:** Animations operate on `transform`, `opacity`, and SVG `strokeDashoffset` on the UI thread with `useReducedMotion` disabling non-essential motion cleanly.
