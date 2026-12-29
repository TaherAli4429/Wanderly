# Wanderly — Legacy Authentication Feature Inventory

> **Archive Note:** `Travel_app_1.zip` was not present on disk (`D:\` contains the original Flutter archive `D:\Travel app.zip` and the React Native archive `D:\Travel_app.zip`). The feature inventory below was verified line by line against `lib/screens/auth/login_screen.dart` (546 lines) and `lib/screens/auth/signup_screen.dart` (504 lines) extracted from `D:\Travel app.zip`.

---

## 1. Login Screen (`login_screen.dart`)

### Fields & Interactive Controls
| Control | Type & Behavior | Initial State |
|---|---|---|
| **Email Address** | Text input (`emailAddress`, keyboard `next`), placeholder `name@example.com` | Empty (`""`) |
| **Password** | Masked text input (`done` submits form), placeholder `Enter your password` | Empty (`""`), `obscureText = true` |
| **Show / Hide Password** | Trailing suffix icon button toggling `obscureText` | Masked (`true`) |
| **Remember Me** | Interactive checkbox + clickable label row (`Remember Me`) | Unchecked (`false`) |
| **Forgot Password?** | Action button opening password reset dialog / sheet | N/A |
| **Log In Button** | Primary submit CTA; disabled & displays loader during async submit | Enabled |
| **Social Auth Buttons** | `Google`, `Apple`, `Facebook` buttons under `OR CONTINUE WITH` divider | Each shows an honest not-connected notice (`"<Provider> sign-in is not connected yet."`) |
| **Sign Up Link** | Footer action (`"Don't have an account? " + "Sign Up"`) | Navigates to Register screen |

### Validation Rules & Exact Error Messages
1. **Email Address** (trimmed prior to check):
   - Empty -> `"Please enter your email address"`
   - Does not match `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$` -> `"Please enter a valid email address"`
2. **Password**:
   - Empty (`value == null || value.isEmpty`) -> `"Please enter your password"`
3. **Submit & Navigation Flow**:
   - Dismisses keyboard cleanly on submit.
   - Blocks submission if validation fails.
   - On success: authenticates user, loads favorites & notifications, shows `"Welcome back, <fullName | Traveler>!"`, and replaces route stack with main app tabs (`/(tabs)`).
   - On failure: displays inline / banner error (`errorMessage` or `"Login failed. Please check your credentials."`).
4. **Forgot Password Modal Flow**:
   - Prefills trimmed email from the Login Email field (and allows entry inside the modal in Wanderly 2.0).
   - Cancel dismisses modal; Send triggers a mock/preview reset notice without claiming backend email delivery unless connected.

---

## 2. Registration Screen (`signup_screen.dart`)

### Fields & Interactive Controls
| Control | Type & Behavior | Initial State |
|---|---|---|
| **Back Button** | Top-left header button | Returns to Login |
| **Full Name** | Text input (`next` moves to Email), placeholder `John Doe` | Empty (`""`) |
| **Email Address** | Email text input (`emailAddress`, `next` moves to Password), placeholder `name@example.com` | Empty (`""`) |
| **Password** | Masked text input (`next` moves to Confirm Password), placeholder `At least 8 characters` | Empty (`""`), `obscurePassword = true` |
| **Password Eye Toggle** | Independent visibility button for Password only | Masked (`true`) |
| **Confirm Password** | Masked text input (`done` submits form), placeholder `Re-enter your password` | Empty (`""`), `obscureConfirmPassword = true` |
| **Confirm Password Eye Toggle** | Independent visibility button for Confirm Password only | Masked (`true`) |
| **Terms & Conditions Checkbox** | Interactive checkbox toggling `agreeToTerms` | Unchecked (`false`), `termsError = false` |
| **Terms & Conditions Trigger** | Tappable `"I agree to the Terms & Conditions and Privacy Policy"` opening Terms modal/sheet | Opens Terms modal |
| **Terms Modal (`Terms & Conditions`)** | Displays readable Terms & Privacy summary + **Accept** action (`agreeToTerms = true`, clears `termsError`, closes modal) | Dismissible |
| **Create Account Button** | Primary submit CTA; disabled & displays loader while submitting | Enabled |
| **Login Link** | Footer action (`"Already have an account? " + "Login"`) | Returns to Login |

### Validation Rules & Exact Error Messages
1. **Full Name**:
   - Empty (`trim().isEmpty`) -> `"Please enter your full name"`
   - Minimum length rule (`< 2` trimmed chars) -> `"Full name must be at least 2 characters"`
2. **Email Address** (trimmed prior to check):
   - Empty -> `"Please enter your email address"`
   - Regex `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$` mismatch -> `"Please enter a valid email address"`
3. **Password**:
   - Empty -> `"Please enter a password"`
   - Length `< 8` -> `"Password must be at least 8 characters"`
4. **Confirm Password**:
   - Empty -> `"Please confirm your password"`
   - `confirmPassword !== password` -> `"Passwords do not match"`
5. **Terms & Conditions Gate**:
   - Registration MUST NOT proceed unless `agreeToTerms === true`.
   - Submitting while unchecked displays `"Please accept the Terms & Conditions to proceed"` (and shakes/pulses the Terms checkbox in Wanderly 2.0).
   - Accepting inside the Terms modal checks the box automatically and clears the validation error.
6. **Submit & Navigation Flow**:
   - On success: authenticates user, shows `"Account created successfully! Welcome, <fullName | Traveler>!"`, and replaces route stack with main app tabs (`/(tabs)`).
   - On failure: displays `errorMessage` or `"Registration failed. Please check your details."`.
