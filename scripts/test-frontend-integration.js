/**
 * Comprehensive Wanderly 2.0 Frontend Integration Test Suite
 * Transpiles and executes the REAL TypeScript API, validation, and filter modules
 * from `src/` against both mocked 401/refresh/timeout cases AND (when
 * WANDERLY_TEST_API_URL is provided) a live FastAPI + PostgreSQL 18.6 server.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, it } = require('node:test');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');

function createTsLoader(customMocks = {}) {
  const cache = new Map();

  function load(filePath) {
    const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(ROOT, filePath);
    if (cache.has(absPath)) return cache.get(absPath).exports;

    const source = fs.readFileSync(absPath, 'utf8');
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
      fileName: absPath,
    }).outputText;

    const mod = { exports: {} };
    cache.set(absPath, mod);

    const localRequire = (specifier) => {
      if (specifier in customMocks) return customMocks[specifier];
      if (specifier.startsWith('@/')) {
        const resolvedBase = path.join(ROOT, 'src', specifier.slice(2));
        return loadWithExt(resolvedBase);
      }
      if (specifier.startsWith('.')) {
        const resolvedBase = path.resolve(path.dirname(absPath), specifier);
        return loadWithExt(resolvedBase);
      }
      return require(specifier);
    };

    const fn = new Function('require', 'module', 'exports', '__filename', '__dirname', transpiled);
    fn(localRequire, mod, mod.exports, absPath, path.dirname(absPath));
    return mod.exports;
  }

  function loadWithExt(base) {
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')]) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return load(candidate);
      }
    }
    throw new Error(`Cannot resolve TS module: ${base}`);
  }

  return { load };
}

function createMemoryTokenStorage() {
  let accessToken = null;
  let refreshToken = null;
  let userJson = null;
  let rememberMe = false;
  let rememberedEmail = '';

  return {
    tokenStorage: {
      async saveSession(a, r, u) {
        accessToken = a;
        refreshToken = r;
        userJson = u;
      },
      async saveUserJson(u) {
        userJson = u;
      },
      async getAccessToken() {
        return accessToken;
      },
      async getRefreshToken() {
        return refreshToken;
      },
      async getUserJson() {
        return userJson;
      },
      async clearSession() {
        accessToken = null;
        refreshToken = null;
        userJson = null;
      },
      async saveRememberMe(enabled, email) {
        rememberMe = enabled;
        rememberedEmail = enabled ? email.trim() : '';
      },
      async getRememberedCredentials() {
        return { rememberMe, email: rememberedEmail };
      },
    },
    snapshot: () => ({ accessToken, refreshToken, userJson, rememberMe, rememberedEmail }),
  };
}

function buildFrontendRuntime(apiBaseUrl, platformOs = 'web') {
  process.env.EXPO_PUBLIC_API_URL = apiBaseUrl;
  global.__DEV__ = true;

  const mem = createMemoryTokenStorage();
  const mocks = {
    'expo-constants': { default: { expoConfig: { hostUri: 'localhost:8081' } } },
    'react-native': { Platform: { OS: platformOs } },
    '../storage/tokenStorage': { tokenStorage: mem.tokenStorage },
    '@/services/storage/tokenStorage': { tokenStorage: mem.tokenStorage },
    '@/services/storage/preferencesStorage': {
      preferencesStorage: {
        async getJson() { return null; },
        async setJson() {},
        async getString() { return null; },
        async setString() {},
      },
    },
  };

  const loader = createTsLoader(mocks);
  const apiClient = loader.load('src/services/api/apiClient.ts');
  const apiEndpoints = loader.load('src/services/api/apiEndpoints.ts');
  const authApi = loader.load('src/services/api/authApi.ts');
  const travelCatalogApi = loader.load('src/services/api/travelCatalogApi.ts');
  const validation = loader.load('src/utils/validation.ts');
  const format = loader.load('src/utils/format.ts');
  const destStoreMod = loader.load('src/store/useDestinationStore.ts');
  const appConstants = loader.load('src/constants/app.ts');

  return {
    mem,
    apiClient,
    apiEndpoints,
    authApi,
    travelCatalogApi,
    validation,
    format,
    destStoreMod,
    appConstants,
  };
}

describe('Wanderly 2.0 Frontend Unit & Client Integration', () => {
  it('resolves EXPO_PUBLIC_API_URL and encodes dynamic route params cleanly', () => {
    const rt = buildFrontendRuntime('http://127.0.0.1:8012/api/v1/', 'web');
    assert.equal(rt.appConstants.APP_CONFIG.apiBaseUrl, 'http://127.0.0.1:8012/api/v1');
    assert.equal(
      rt.apiEndpoints.API_ENDPOINTS.destinations.detail('dest 1'),
      'http://127.0.0.1:8012/api/v1/destinations/dest%201'
    );
    assert.equal(
      rt.apiEndpoints.API_ENDPOINTS.trips.itineraryItem('trip-1', 'item-2'),
      'http://127.0.0.1:8012/api/v1/trips/trip-1/itinerary/item-2'
    );

    const nativeRt = buildFrontendRuntime('http://127.0.0.1:8000/api/v1', 'android');
    assert.equal(nativeRt.appConstants.APP_CONFIG.apiBaseUrl, 'http://10.10.5.135:8000/api/v1');
    const iosRt = buildFrontendRuntime('', 'ios');
    assert.equal(iosRt.appConstants.APP_CONFIG.apiBaseUrl, 'http://10.10.5.135:8000/api/v1');

    // Missing /api/v1 suffix must be normalized automatically (prevents 404 on /auth/register).
    const bareOriginRt = buildFrontendRuntime('https://wanderly-v2-api.onrender.com/', 'web');
    assert.equal(
      bareOriginRt.appConstants.APP_CONFIG.apiBaseUrl,
      'https://wanderly-v2-api.onrender.com/api/v1'
    );
    assert.equal(
      bareOriginRt.apiEndpoints.API_ENDPOINTS.auth.register,
      'https://wanderly-v2-api.onrender.com/api/v1/auth/register'
    );
  });

  it('preserves legacy Zod validation error messages for auth and password change', () => {
    const { validation } = buildFrontendRuntime('http://127.0.0.1:8012/api/v1');

    const badLogin = validation.loginSchema.safeParse({ email: 'bad', password: '', rememberMe: false });
    assert.equal(badLogin.success, false);
    assert.equal(badLogin.error.issues[0].message, 'Please enter a valid email address');

    const badRegTerms = validation.registerSchema.safeParse({
      fullName: 'Clara Lindqvist',
      email: 'clara@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      agreeToTerms: false,
    });
    assert.equal(badRegTerms.success, false);
    assert.equal(badRegTerms.error.issues[0].message, 'Please accept the Terms & Conditions to proceed');

    const badRegMatch = validation.registerSchema.safeParse({
      fullName: 'Clara Lindqvist',
      email: 'clara@example.com',
      password: 'Password123',
      confirmPassword: 'DifferentPassword123',
      agreeToTerms: true,
    });
    assert.equal(badRegMatch.success, false);
    assert.equal(badRegMatch.error.issues[0].message, 'Passwords do not match');

    const badChange = validation.changePasswordSchema.safeParse({
      currentPassword: 'Password123',
      newPassword: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(badChange.success, false);
  });

  it('coalesces concurrent 401 refreshes into a single rotation call and retries requests', async () => {
    const rt = buildFrontendRuntime('http://mock.wanderly.local/api/v1');
    await rt.mem.tokenStorage.saveSession('expired_access', 'refresh_v1', '{}');

    let refreshCalls = 0;
    const realFetch = global.fetch;
    global.fetch = async (url, init = {}) => {
      if (String(url).endsWith('/auth/refresh')) {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 25));
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Session refreshed',
            data: {
              accessToken: 'fresh_access',
              refreshToken: 'refresh_v2',
              user: { id: 'u1', email: 'test@example.com' },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const authHeader = init.headers?.Authorization;
      if (authHeader === 'Bearer expired_access') {
        return new Response(
          JSON.stringify({ success: false, message: 'Token expired', data: null }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (authHeader === 'Bearer fresh_access') {
        return new Response(
          JSON.stringify({ success: true, message: 'OK', data: { ok: true, url: String(url) } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('Unauthorized', { status: 401 });
    };

    try {
      const [resA, resB] = await Promise.all([
        rt.apiClient.apiRequest('http://mock.wanderly.local/api/v1/favorites', { requiresAuth: true }),
        rt.apiClient.apiRequest('http://mock.wanderly.local/api/v1/trips', { requiresAuth: true }),
      ]);
      assert.equal(resA.success, true);
      assert.equal(resB.success, true);
      assert.equal(refreshCalls, 1);
      assert.equal(rt.mem.snapshot().accessToken, 'fresh_access');
      assert.equal(rt.mem.snapshot().refreshToken, 'refresh_v2');
    } finally {
      global.fetch = realFetch;
    }
  });

  it('clears session and fires listener when refresh fails', async () => {
    const rt = buildFrontendRuntime('http://mock.wanderly.local/api/v1');
    await rt.mem.tokenStorage.saveSession('expired_access', 'revoked_refresh', '{"id":"u1"}');

    let expiredNotified = false;
    rt.apiClient.registerSessionExpiredListener(() => {
      expiredNotified = true;
    });

    const realFetch = global.fetch;
    global.fetch = async (url) => {
      if (String(url).endsWith('/auth/refresh')) {
        return new Response(
          JSON.stringify({ success: false, message: 'Revoked', data: null }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ success: false, message: 'Expired', data: null }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      await assert.rejects(
        () => rt.apiClient.apiRequest('http://mock.wanderly.local/api/v1/auth/me', { requiresAuth: true }),
        /expired/i
      );
      assert.equal(expiredNotified, true);
      assert.equal(rt.mem.snapshot().accessToken, null);
      assert.equal(rt.mem.snapshot().refreshToken, null);
    } finally {
      global.fetch = realFetch;
    }
  });

  it('formats INR currency with Indian number grouping and en-IN dates', () => {
    const rt = buildFrontendRuntime('http://127.0.0.1:8012/api/v1', 'web');
    assert.equal(rt.format.formatCurrency(500), '₹500');
    assert.equal(rt.format.formatCurrency(1500), '₹1,500');
    assert.equal(rt.format.formatCurrency(25000), '₹25,000');
    assert.equal(rt.format.formatCurrency(150000), '₹1,50,000');
    assert.equal(rt.format.formatCurrency(1000000), '₹10,00,000');
    assert.equal(rt.format.formatPricePerPerson(150000), '₹1,50,000 / person');
    assert.equal(rt.format.formatIndianNumber(1000000), '10,00,000');
    for (const pf of rt.appConstants.PRICE_FILTERS) {
      assert.equal(/\$|\bUSD\b|dollar/i.test(pf.label), false, `Unexpected USD label: ${pf.label}`);
    }
    assert.ok(rt.appConstants.PRICE_FILTERS.some((pf) => pf.label.includes('₹')));
  });

  it('filters and sorts destinations accurately', () => {
    const rt = buildFrontendRuntime('http://mock.wanderly.local/api/v1');
    const sample = [
      { id: '1', name: 'Bali', country: 'Indonesia', region: 'Asia', category: 'Beaches', tagline: 'Surf', tags: ['surfing'], rating: 4.9, pricePerPerson: 450, popularityScore: 95 },
      { id: '2', name: 'Zermatt', country: 'Switzerland', region: 'Europe', category: 'Mountains', tagline: 'Alpine', tags: ['ski'], rating: 4.8, pricePerPerson: 950, popularityScore: 90 },
      { id: '3', name: 'Lisbon', country: 'Portugal', region: 'Europe', category: 'Cities', tagline: 'Tiles', tags: ['fado'], rating: 4.7, pricePerPerson: 620, popularityScore: 88 },
    ];
    const filtered = rt.destStoreMod.filterAndSortDestinations(sample, {
      query: '',
      category: 'All',
      minRating: 4.7,
      priceRange: 'under_550',
      maxPrice: null,
      region: 'All Regions',
      sortBy: 'price_asc',
    });
    assert.deepEqual(filtered.map((d) => d.id), ['1']);
  });

  const liveBaseUrl = process.env.WANDERLY_TEST_API_URL;
  it(
    'executes full live frontend-to-FastAPI-to-PostgreSQL E2E flow',
    { skip: !liveBaseUrl },
    async () => {
      const rt = buildFrontendRuntime(liveBaseUrl);
      const email = `e2e-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@wanderly-verify.example`;
      const initialPw = 'FrontendE2EPass123!';
      const updatedPw = 'FrontendE2ENew456!';

      // 1. Register via authApi
      const reg = await rt.authApi.authApi.register({
        fullName: 'E2E Traveler',
        email,
        password: initialPw,
        confirmPassword: initialPw,
        termsAccepted: true,
        termsVersion: '1.0',
      });
      assert.equal(reg.success, true);
      await rt.mem.tokenStorage.saveSession(
        reg.data.accessToken,
        reg.data.refreshToken,
        JSON.stringify(reg.data.user)
      );

      // Keep userId exposed for external test runner cleanup if a later assert throws
      process.stdout.write(`E2E_USER_ID=${reg.data.user.id} E2E_USER_EMAIL=${email}\n`);

      // 2. Destinations catalog
      const destList = await rt.travelCatalogApi.travelCatalogApi.fetchDestinations({ pageSize: 100 });
      assert.equal(destList.data.length, 34);
      assert.equal(destList.meta.total, 34);
      for (const dest of destList.data) {
        assert.equal(dest.budget.currency, '₹', `Expected INR symbol for ${dest.id}`);
        assert.ok(dest.priceLabel.startsWith('₹'), `Expected ₹ priceLabel for ${dest.id}: ${dest.priceLabel}`);
        assert.equal(/\$|\bUSD\b/i.test(dest.priceLabel), false);
      }

      const featured = await rt.travelCatalogApi.travelCatalogApi.fetchFeaturedDestinations();
      assert.ok(featured.data.length >= 1);

      const categories = await rt.travelCatalogApi.travelCatalogApi.fetchCategories();
      assert.equal(categories.data[0].name, 'All');
      assert.equal(categories.data[0].count, 34);

      const bali = await rt.travelCatalogApi.travelCatalogApi.fetchDestinationById('dest_1');
      assert.equal(bali.data.name, 'Bali');
      const baselineReviewsCount = bali.data.reviewsCount;

      // 3. Favorites roundtrip
      await rt.travelCatalogApi.travelCatalogApi.addFavorite('dest_1');
      const favCheck = await rt.travelCatalogApi.travelCatalogApi.checkFavorite('dest_1');
      assert.equal(favCheck.data.isSaved, true);
      const favs = await rt.travelCatalogApi.travelCatalogApi.fetchFavorites();
      assert.equal(favs.data.length, 1);
      assert.equal((await rt.authApi.authApi.getMe()).data.savedCount, 1);
      await rt.travelCatalogApi.travelCatalogApi.removeFavorite('dest_1');
      assert.equal((await rt.authApi.authApi.getMe()).data.savedCount, 0);

      // 4. Reviews roundtrip & atomic destination stat update
      const rev = await rt.travelCatalogApi.travelCatalogApi.createReview({
        destinationId: 'dest_1',
        rating: 4,
        title: 'Live E2E frontend review',
        comment: 'Verified straight through TypeScript apiClient to PostgreSQL.',
      });
      const destReviews = await rt.travelCatalogApi.travelCatalogApi.fetchReviewsByDestination('dest_1');
      assert.ok(destReviews.data.some((r) => r.id === rev.data.id));
      const myReviews = await rt.travelCatalogApi.travelCatalogApi.fetchMyReviews();
      assert.equal(myReviews.data.length, 1);
      const baliAfter = await rt.travelCatalogApi.travelCatalogApi.fetchDestinationById('dest_1');
      assert.equal(baliAfter.data.reviewsCount, baselineReviewsCount + 1);
      await rt.travelCatalogApi.travelCatalogApi.deleteReview(rev.data.id);
      assert.equal((await rt.travelCatalogApi.travelCatalogApi.fetchDestinationById('dest_1')).data.reviewsCount, baselineReviewsCount);

      // 5. Trips, Itinerary & Reminder Notifications
      const tripRes = await rt.travelCatalogApi.travelCatalogApi.createTrip({
        destinationId: 'dest_4',
        title: 'E2E Kyoto Plan',
        startDate: '2027-07-01',
        endDate: '2027-07-06',
        travelers: 2,
        budgetTotal: 2500,
      });
      const tripId = tripRes.data.id;
      assert.equal((await rt.authApi.authApi.getMe()).data.tripsCount, 1);

      const unread = await rt.travelCatalogApi.travelCatalogApi.fetchUnreadCount();
      assert.equal(unread.data.unreadCount, 1);
      const notifs = await rt.travelCatalogApi.travelCatalogApi.fetchNotifications();
      assert.equal(notifs.data.length, 1);
      await rt.travelCatalogApi.travelCatalogApi.markNotificationRead(notifs.data[0].id);
      assert.equal((await rt.travelCatalogApi.travelCatalogApi.fetchUnreadCount()).data.unreadCount, 0);
      await rt.travelCatalogApi.travelCatalogApi.deleteNotification(notifs.data[0].id);

      const act = await rt.travelCatalogApi.travelCatalogApi.addItineraryItem(tripId, {
        day: 1,
        time: '09:00',
        title: 'Dawn shrine walk',
        location: 'Higashiyama',
        category: 'explore',
      });
      await rt.travelCatalogApi.travelCatalogApi.updateItineraryItem(tripId, act.data.id, {
        day: 1,
        time: '09:30',
        title: 'Morning shrine walk',
        location: 'Higashiyama',
        category: 'explore',
        notes: 'Confirmed.',
      });
      await rt.travelCatalogApi.travelCatalogApi.deleteItineraryItem(tripId, act.data.id);
      await rt.travelCatalogApi.travelCatalogApi.updateTrip(tripId, {
        title: 'E2E Kyoto Updated',
        startDate: '2027-07-01',
        endDate: '2027-07-06',
        travelers: 3,
        budgetTotal: 2900,
        status: 'upcoming',
      });
      // 5b. Cash on Delivery booking checkout, complete, and admin RBAC guard
      const bookingRes = await rt.travelCatalogApi.travelCatalogApi.createBooking({
        destinationId: 'dest_4',
        tripId,
        title: 'E2E Kyoto Plan',
        startDate: '2027-07-01',
        endDate: '2027-07-06',
        travelers: 2,
        paymentMethod: 'cash_on_delivery',
        notes: 'Pay cash after completion',
      });
      assert.equal(bookingRes.data.currency, 'INR');
      assert.equal(bookingRes.data.paymentMethod, 'cash_on_delivery');
      assert.equal(bookingRes.data.bookingStatus, 'confirmed');
      assert.equal(bookingRes.data.paymentStatus, 'pending');
      assert.equal(bookingRes.data.totalAmount, 1100); // Kyoto: 550 * 2 server-calculated
      const myBookings = await rt.travelCatalogApi.travelCatalogApi.fetchBookings();
      assert.equal(myBookings.data.length, 1);
      await assert.rejects(
        () => rt.travelCatalogApi.travelCatalogApi.fetchAdminDashboardStats(),
        /admin/i
      );
      await assert.rejects(
        () => rt.travelCatalogApi.travelCatalogApi.confirmCashPaymentAdmin(bookingRes.data.id),
        /admin/i
      );
      const completedBooking = await rt.travelCatalogApi.travelCatalogApi.completeBooking(bookingRes.data.id);
      assert.equal(completedBooking.data.bookingStatus, 'completed');
      assert.equal(completedBooking.data.paymentStatus, 'pending');

      await rt.travelCatalogApi.travelCatalogApi.deleteTrip(tripId);
      assert.equal((await rt.authApi.authApi.getMe()).data.tripsCount, 0);

      // 6. Profile update, change password, re-login, and logout
      const prof = await rt.authApi.authApi.updateProfile({
        fullName: 'E2E Updated Traveler',
        email,
        homeCity: 'Tokyo',
        bio: 'Verified E2E.',
      });
      assert.equal(prof.data.homeCity, 'Tokyo');

      await rt.authApi.authApi.changePassword({
        currentPassword: initialPw,
        newPassword: updatedPw,
        confirmPassword: updatedPw,
      });
      await rt.mem.tokenStorage.clearSession();

      const relogin = await rt.authApi.authApi.login({ email, password: updatedPw });
      await rt.mem.tokenStorage.saveSession(
        relogin.data.accessToken,
        relogin.data.refreshToken,
        JSON.stringify(relogin.data.user)
      );
      await rt.authApi.authApi.logout(relogin.data.refreshToken);
    }
  );
});
