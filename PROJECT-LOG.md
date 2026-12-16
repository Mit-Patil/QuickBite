## Session 1 — 2026-08-08
**Worked on:** 
- Created project skeleton (6 service folders + root files), pushed to GitHub
- Set up Docker Compose with Postgres 16 (port 5433, container name quickbite-postgres)
- Connected pgAdmin4 to dockerized Postgres (not local Postgres install)
- Created `users` table in `quickbite_users` DB via migrations/V1__create_users_table.sql
  - UUID primary key (gen_random_uuid()), role as VARCHAR + CHECK constraint (not native ENUM)

**Decisions made:** 
- All DBs run in Docker only, never installed locally — pgAdmin/Compass are just GUI viewers connecting to containers
- UUID over auto-increment BIGINT for all primary keys — avoids ID collisions across service databases in microservices setup
- Sticking with NetBeans (not switching to IntelliJ) — already familiar from academics
- Using Hoppscotch instead of Postman for API testing

**Blockers/issues:** 
- Initial `docker pull` hit a TLS handshake timeout — resolved by retrying `docker compose up -d`

**Next session starts with:** 
- Spring Boot init for user-service (Web, JPA, Postgres Driver, Security, Validation dependencies)
- Wire up application.yml / .env for DB connection (env-variable driven, no hardcoded secrets)
- Build basic User entity + repository, confirm Spring Boot can read/write to the users table

## Session 2 — 2026-08-09
**Worked on:** 
- Generated user-service Spring Boot project via start.spring.io (Web, JPA, PostgreSQL Driver, Validation, Security)
- Opened project in NetBeans
- Set up .env (DB_URL, DB_USERNAME, DB_PASSWORD) + application.yml, using spring-dotenv to load .env into Spring's environment
- Set ddl-auto: validate (not update) — schema is managed via SQL migrations only, Hibernate just checks entity matches table
- Created User.java entity — UUID id, email/passwordHash/fullName/phone/role, Role enum (CUSTOMER/RESTAURANT_OWNER/DELIVERY_PARTNER/ADMIN) mapped with @Enumerated(STRING), @PrePersist/@PreUpdate for auto timestamps

**Decisions made:** 
- Skipping Lombok for now — writing getters/setters manually to actually understand JPA fundamentals before automating them. Will introduce Lombok in a future entity once comfortable.
- @Enumerated(EnumType.STRING) used deliberately over default ordinal storage — avoids data corruption risk if enum order changes later

**Blockers/issues:** 
- Had a typo (craetedAt → createdAt) caught and fixed before moving on

**Next session starts with:** 
- Create UserRepository interface (Spring Data JPA)
- Create a simple test REST endpoint/controller to confirm end-to-end: NetBeans app → Postgres container → users table
- Run the app, verify no errors from ddl-auto: validate (confirms entity matches table exactly)
- If time permits: insert a test user via endpoint, view it appear in pgAdmin

## Session 3 — 2026-08-10
**Worked on:** 
- Built full registration flow for user-service: UserRepository, DTOs (RegisterRequest/UserResponse), UserService, UserController, SecurityBeansConfig (BCrypt bean), SecurityConfig (public endpoints), GlobalExceptionHandler
- Fixed multiple environment bugs: .env syntax (no spaces around =), spring-dotenv incompatibility with Spring Boot 4.x (switched to native spring.config.import), Windows timezone alias bug (Asia/Calcutta → set via -Duser.timezone=Asia/Kolkata in pom.xml argLine), NetBeans Run button exec:exec issue (use mvnw spring-boot:run directly)
- Verified full flow end-to-end via curl: POST /api/users/register returns 201 with clean UserResponse (no password leaked), duplicate email returns clean 400 via GlobalExceptionHandler

**Decisions made:** 
- Removed role from RegisterRequest entirely — public signup always hardcodes CUSTOMER; other roles (restaurant owner, delivery partner) will get separate endpoints later, never client-selectable — avoids privilege escalation vulnerability
- Centralized error handling via @RestControllerAdvice instead of per-method try/catch — keeps controllers clean, reusable pattern for future services

**Blockers/issues:** 
- PowerShell's Invoke-WebRequest hides response body on non-2xx status — use curl.exe or try/catch pattern to see actual error JSON

**Next session starts with:** 
- Build login endpoint: verify password via passwordEncoder.matches(), generate and return JWT on success
- Add JWT secret to .env, create JwtUtil/JwtService for token generation + validation
- Update SecurityConfig to permit /api/users/login publicly (already pre-listed)

## Session 4 — 2026-08-11
**Worked on:** 
- Built login flow: LoginRequest/LoginResponse DTOs, JwtService (token generation/validation via JJWT), login() in UserService (password verification via passwordEncoder.matches(), generic error message to prevent user enumeration), login endpoint in UserController
- Verified full flow: correct credentials return signed JWT, wrong credentials return clean 400 with generic error

**Decisions made:** 
- JWT secret must be 32+ chars (256-bit minimum) — JJWT enforces this strictly, unlike some looser libraries used in past projects
- Login and registration deliberately kept as separate, isolated code paths — good debugging lesson: when only one endpoint fails, suspect endpoint-specific logic first, not shared infra

**Blockers/issues:** 
- Spent significant time chasing a false lead (403 errors from PowerShell/curl quoting issues masking the real bug) before finding the actual WeakKeyException root cause — real lesson: verbose/raw error output matters, don't trust surface-level status codes alone
- PowerShell's Invoke-RestMethod and curl.exe both hide response bodies on non-2xx errors — use try/catch + StreamReader pattern to see actual server error messages

**Next session starts with:** 
- Build JWT authentication filter (OncePerRequestFilter) — validates Authorization header on protected routes, sets authenticated user context before requests reach controllers
- Wire filter into SecurityConfig, test with a simple protected endpoint (e.g., GET /api/users/me)

## Session 5 — 2026-08-12
**Worked on:** 
- Built JwtAuthFilter (OncePerRequestFilter) — extracts Bearer token from Authorization header, validates via JwtService, attaches authenticated identity (userId + role) to SecurityContextHolder
- Wired filter into SecurityConfig via addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
- Added protected test endpoint GET /api/users/me to verify full auth chain
- Verified all three scenarios: no token → 403, valid token → 200 with correct identity, invalid/fake token → 403

**Decisions made:** 
- Filter design: missing/invalid token doesn't immediately reject — it lets the request continue unauthenticated, and Spring Security's authorizeHttpRequests rules (anyRequest().authenticated()) handle the actual rejection. Keeps filter's responsibility narrow (attach identity if valid) vs authorization decision (separate concern)

**Blockers/issues:** 
- Daily recurring issue: Postgres Docker container not running after reboot — always run `docker compose up -d` before starting work

**Next session starts with:** 
- User Service core auth is now feature-complete (register, login, JWT issuance, JWT validation on protected routes)
- Next: decide between (a) adding role-based authorization (e.g. @PreAuthorize / hasRole checks for future restaurant-owner/delivery-partner endpoints) to round out User Service, or (b) moving on to restaurant-order-service and starting Saga/Kafka work

## Session 6 — 2026-08-13
**Worked on:** 
- Designed and locked final schema for role-specific profile tables: customer_profile (gender, DOB, profile pic), addresses (one-to-many, label/landmark/coordinates/is_default), delivery_partner_profile (vehicle info, verification_status, availability, live location), restaurant_owner_profile (business name, logo, verification_status)
- Ran V2 migration, created all 4 tables in pgAdmin
- Built JPA entities: CustomerProfile, Address, DeliveryPartnerProfile, RestaurantOwnerProfile (introduced @OneToOne + @MapsId pattern for 1:1 profile tables, @ManyToOne for one-to-many addresses)
- Built repositories for all 4 entities
- Built RegisterRestaurantOwnerRequest / RegisterDeliveryPartnerRequest DTOs
- Extended UserService: register() now also creates CustomerProfile row; added registerRestaurantOwner() and registerDeliveryPartner(), all wrapped in @Transactional for atomic multi-table writes
- Added /register/restaurant-owner and /register/delivery-partner endpoints, updated SecurityConfig to permit them publicly
- Verified restaurant-owner registration end-to-end: 201 response, correct role, profile row created atomically

**Decisions made:** 
- Restaurant/delivery partner accounts get verification_status (PENDING/APPROVED/REJECTED) — matches real-world onboarding (Swiggy/Zomato don't auto-activate these roles), admin approval flow deferred to later
- profile_pic_url / logo_url deliberately excluded from registration DTOs — file uploads belong in a separate "update profile" flow, not signup
- Kept registration DTOs separate per role (not one shared DTO) — validation differs meaningfully per role or would require dropping @NotBlank annotations; some field duplication accepted as reasonable tradeoff for clarity
- @Transactional added to all multi-table register methods — ensures User + Profile insert together or not at all, preventing orphaned user rows

**Blockers/issues:** 
- None significant today — smooth session once schema was properly planned upfront (worth the extra discussion time before writing SQL)

**Next session starts with:** 
- Test delivery-partner registration endpoint (same pattern, not yet verified)
- Build GET /api/users/me (proper version — replace today's test stub) returning full profile data joined with role-specific profile
- Build PUT /api/users/me for profile updates (including profilePicUrl/logoUrl, address management)
- Add role-based authorization (@PreAuthorize) once role-specific endpoints exist (e.g. only DELIVERY_PARTNER can toggle their own availability)

## Session 7 — 2026-08-14
**Worked on:** 
- Verified delivery-partner registration end-to-end (201, correct role, profile row created)
- Built proper GET /api/users/me — replaces earlier test stub, now fetches role-specific profile table (CustomerProfile/DeliveryPartnerProfile/RestaurantOwnerProfile) based on user's role using a switch expression, combines with base user data
- Built three role-specific response DTOs (CustomerProfileResponse, DeliveryPartnerProfileResponse, RestaurantOwnerProfileResponse)
- Verified /me correctly returns full profile for users registered after the @Transactional fix, and correctly throws clean "Profile not found" error for older users registered before profile-row creation existed (expected legacy data gap, not a bug)

**Decisions made:** 
- Conversation getting very long (multiple sessions in one chat) — decided to continue in this same chat rather than split, to preserve flow across the 4-service project; will rely on PROJECT-LOG.md + context doc if a fresh chat becomes necessary later

**Blockers/issues:** 
- Old test users (test2@example.com etc.) lack profile rows since they predate today's @Transactional register() change — not a bug, just stale test data from earlier sessions

**Next session starts with:** 
- Build PUT /api/users/me for profile updates (role-specific: gender/DOB/profilePicUrl for customer, vehicle info for delivery partner, business info for restaurant owner)
- Build address management endpoints (POST/GET/PUT/DELETE for addresses table)
- Add role-based authorization (@PreAuthorize) — e.g. restrict certain future endpoints to specific roles

## Session 8 — 2026-08-15
**Worked on:** 
- Built role-specific profile update endpoints (PUT /me/customer, /me/delivery-partner, /me/restaurant-owner) — partial updates, only non-null fields applied
- Added @PreAuthorize role checks on top of existing service-layer role checks (defense in depth — rejects unauthorized role access before reaching controller/DB)
- Built full address CRUD: POST/GET/PUT/DELETE /me/addresses, with ownership verification (users can only modify their own addresses) and single-default-address enforcement via clearExistingDefault()
- Verified full test matrix: partial updates preserve untouched fields, role mismatches correctly rejected at both @PreAuthorize and service layer, cross-user address modification blocked

**Decisions made:** 
- User Service declared feature-complete for now: registration (3 roles), login, JWT auth + validation filter, role-based authorization, full profile CRUD, full address CRUD
- Deferred: admin verification-approval endpoints, logout/token-blocklist — both depend on needs from other services not yet built, revisit when actually needed rather than building speculatively
- Confirmed sequencing: finish restaurant-order-service (Saga/Kafka) before starting frontend, so UI work isn't done against a single-service backend

**Blockers/issues:** 
- None — clean session, no debugging detours

**Next session starts with:** 
- Start restaurant-order-service: new Spring Boot project, own Postgres database (DB-per-service), initial schema (restaurants, menu_items, orders, order_items)
- This is a new, larger service — expect multiple sessions covering Saga orchestration pattern and eventual Kafka integration

## Session 9 — 2026-08-16
**Worked on:** 
- Locked full restaurant-order-service schema: expanded from initial 4 tables to 10 — added cart layer (carts, cart_items, cart_item_addons) and GST/stock tracking after identifying real gaps (multi-restaurant cart confusion, no inventory field, no tax field)
- Wrote V1 (restaurants, menu_items, item_variants, item_addons), V2 (orders, order_items, order_item_addons), V3 (carts, cart_items, cart_item_addons) migrations, ran all against quickbite_orders — clean
- Built all 10 JPA entities with Lombok (@Data, @Builder, @NoArgsConstructor, @AllArgsConstructor) — first real use of Lombok in the project
- Introduced and correctly implemented: @ManyToOne + FetchType.LAZY for cross-table refs within same DB, BigDecimal for all money fields (never double/float), @PrePersist/@PreUpdate for timestamp automation, @Embeddable + @EmbeddedId + @MapsId for CartItemAddon's composite primary key (cart_item_id + addon_id, no standalone id column)
- Verified BUILD SUCCESS on full project compile

**Decisions made:** 
- Cart is single-restaurant per active cart (UNIQUE constraint on customer_id) — enforces "no multi-restaurant order" rule at the DB level, matches real Swiggy/Zomato UX, resolves multi-restaurant-order question cleanly
- Cart data is live/mutable (references menu_items/item_variants/item_addons directly, no snapshotting); Order data is frozen/snapshotted (item_name, variant_name, unit_price, addon_name, addon_price all copied at order-placement time) — core principle: past receipts must never change even if menu prices change later
- stock_quantity on menu_items is nullable (NULL = untracked/unlimited); auto-decrements on order placement, ties directly into future Saga reserve/compensate step
- tax_amount added to orders (GST), snapshotted like everything else; actual rate kept in application.yml config, not DB
- Per-day operating hours (Mon–Sun schedule) considered and deliberately deferred — read overhead not worth it given other priority work (Saga/Kafka); simple is_24_7 + single opening/closing time used instead
- restaurant_type (RESTAURANT vs CLOUD_KITCHEN) added to distinguish home/cloud kitchens from physical dine-in locations

**Blockers/issues:** 
- Two real entity bugs caught and fixed during hand-writing: GenerationType.IDENTITY used incorrectly on a UUID @Id (would have broken inserts — corrected to GenerationType.UUID), and a plain UUID restaurantId field written instead of a proper @ManyToOne relationship (would have required manual joins everywhere — corrected to @ManyToOne + @JoinColumn)
- CartItemAddon's composite key was the one genuinely new JPA pattern this session — required @Embeddable/@EmbeddedId, distinct from the @OneToOne + @MapsId pattern already known from CustomerProfile

**Next session starts with:** 
- Build repositories for all 10 entities (should move fast — Spring Data JPA interfaces are largely one-liners once entities are correct)
- Then DTOs + service layer for: restaurant CRUD, menu management, cart operations (add/remove item, clear on restaurant switch), order placement (this is where Saga orchestration begins)


## Session 10 — 2026-08-17
**Worked on:** 
- Fixed a real repository bug from Session 9's build: typo in MenuItemRepository derived-query method (findByRestaurantIdAndIsAvaiableTrue → IsAvailableTrue) — caught via app startup failure, not a compile error, confirmed BUILD SUCCESS after fix
- Built all 16 DTOs across restaurant, menu (+ variants/addons), cart, and order — request/response split for each
- Locked Lombok convention for DTOs specifically: request DTOs get @Data only (Jackson deserializes these, needs implicit no-arg constructor); response DTOs get @Data + @Builder (constructed manually in service code, never deserialized)
- Introduced nested DTO composition (List<OtherDTO> fields) for one-to-many response shapes (MenuItemResponse holding variants/addons, OrderResponse holding order items)

**Decisions made:** 
- is_active deliberately excluded from all owner-facing restaurant DTOs (create and update) — admin-only field, owner must never be able to reactivate their own deactivated restaurant; will get a separate admin DTO/endpoint later
- is_open included on UpdateRestaurantRequest but not CreateRestaurantRequest — schema default (true) handles initial state, owner only needs to toggle it after the restaurant already exists
- PlaceOrderRequest kept intentionally minimal (just deliveryAddressId) — order contents/prices are always derived server-side from the cart + live menu data at checkout time, never trusted from the client, consistent with the role-stripping pattern from user-service
- CartItemResponse uses flat List<String> for addon names (display-only, no price breakdown needed); OrderItemResponse uses full List<OrderItemAddonResponse> DTOs (permanent receipt needs per-addon pricing) — DTO shape follows what each specific screen needs, not a 1:1 mirror of the schema

**Blockers/issues:** 
- One real typo bug in MenuItemRepository (isAvaiable vs isAvailable) — invisible to compiler, only surfaced at Spring Boot startup when the derived query gets parsed; good reminder that `mvn compile` alone doesn't validate repository method names, need a full app boot/`mvn clean install`

**Next session starts with:** 
- Build the service layer: RestaurantService, MenuItemService (+ variant/addon management), CartService (live price computation on every fetch), OrderService (checkout flow — cart → order snapshot, this is where Saga orchestration begins: reserve stock → trigger payment → confirm order, with compensation on failure)
- This is the biggest jump in complexity so far — first real business logic tying entities + repositories + DTOs together


## Session 11 — 2026-08-18
**Worked on:** 
- Built RestaurantService: createRestaurant, getMyRestaurants, getById, updateRestaurant, plus private toResponse() mapper method
- Reviewed and confirmed: toResponse() pattern exists for reuse across multiple methods + separation of business logic from DTO conversion; builder field order is irrelevant (named calls, not positional); ownerId cannot be fetched cross-DB (no REFERENCES to users table) — will be extracted from validated JWT at the controller layer once security is wired in, passed to service as a plain parameter
- Confirmed each microservice needs its own GlobalExceptionHandler — no cross-service class sharing possible (separate JVM/Spring context/classpath per service), not duplication, correct microservices design
- Identified a likely compile blocker: is24x7 field name has 'is' followed by a digit, not uppercase letter, so Lombok's boolean-getter special case may not trigger, causing a getter name mismatch (isIs24x7() vs expected is24x7())

**Decisions made:** 
- Renaming is24x7 → twentyFourSeven (or similar) across Restaurant entity, CreateRestaurantRequest, UpdateRestaurantRequest, RestaurantResponse to avoid Lombok's digit-after-is ambiguity entirely, rather than relying on IDE-suggested naming
- Confirmed ownerId extraction belongs in the controller layer (post-JWT-validation), not the service layer — keeps service methods agnostic to how identity was obtained

**Blockers/issues:** 
- JWT validation not yet wired into restaurant-order-service — open decision from Session 10, still pending: copy JwtService/JwtAuthFilter from user-service before building the controller layer

**Next session starts with:** 
- Complete is24x7 → twentyFourSeven rename across all 5 affected files, verify build success
- Decide and wire JWT validation into restaurant-order-service (copy JwtService/JwtAuthFilter pattern from user-service)
- Continue service layer: MenuItemService (+ variant/addon management), then CartService, then OrderService

## Session 12 — 2026-08-19
**Worked on:** 
- Wired JWT validation into restaurant-order-service: JwtService (validation-only, no issuance), JwtAuthFilter (OncePerRequestFilter, identical shape to user-service), SecurityConfig (stateless, /browse/** public, everything else authenticated)
- Built RestaurantController: create/getMyRestaurants/getById/update, with @PreAuthorize role checks and getCurrentUserId() helper reading UUID directly from SecurityContextHolder principal


**Decisions made:** 
- Same JWT secret shared across user-service and restaurant-order-service .env files — lets this service trust tokens without ever calling back to user-service or its database
- getById endpoint deliberately has no @PreAuthorize — public restaurant browsing needs no authentication, matches real-world menu browsing UX

**Blockers/issues:** 
- None this session — clean build, clean tests

**Next session starts with:** 
- MenuItemController + MenuItemService (+ variant/addon sub-resource endpoints) — same shape as Restaurant now that the security pattern is proven and repeatable
- Then CartService/CartController, then OrderService (Saga begins)


## Session 13 — 2026-08-19 (cont.)
**Worked on:** 
- Built MenuItemService : : createMenuItem, getMenuForRestaurant, getById, updateMenuItem,addVariant,addAddon, plus private toResponse() mapper method which also return ItemVariant, ItemAddon
- Built MenuItemController: create/getMenu/getById/update/addVariant/addAddon, with @PreAuthorize role checks and getCurrentUserId() helper reading UUID directly from SecurityContextHolder principal

**Decisions made:** 
- variant/addon sub-resource endpoints


**Next session starts with:** 
- test the MenuItemService + MenuItemController With proper endpoints

## Session 14 — 2026-08-21
**Worked on:** 
- Built MenuItemService: createMenuItem, getMenuForRestaurant, getById, updateMenuItem, addVariant, addAddon, plus a private toResponse() mapper that also fetches and nests ItemVariant/ItemAddon lists via separate repository calls
- Built MenuItemController: create/getMenu/getById/update/addVariant/addAddon, with @PreAuthorize role checks and a getCurrentUserId() helper reading UUID directly from SecurityContextHolder's principal
- Fixed spring-boot:run timezone bug (Asia/Calcutta) via System.setProperty("user.timezone", "Asia/Kolkata") in main() — more robust than the surefire-only argLine fix since it covers every launch method
- Fixed a real JWT validation bug: @Value("${jwt.secret") was missing its closing brace, silently breaking signature verification on every request
- Found and fixed a Jackson/Lombok interaction bug: primitive boolean fields named isXxx (isVeg, isDefault) silently failed to deserialize from JSON, since Lombok strips the "is" prefix from primitive boolean getters/setters, causing Jackson to derive the wrong JSON property name — fixed via @JsonProperty, then cleaned up resulting duplicate JSON keys via @JsonIgnoreProperties
- Full curl/Invoke-RestMethod regression pass across Restaurant + MenuItem endpoints: create, get-by-id (public), my-restaurants, update, nested variant/addon serialization, and negative auth tests (no token, wrong role) — all passing

**Decisions made:** 
- Menu item ownership check walks the restaurant relationship (menuItem.getRestaurant().getOwnerId()), since MenuItem has no ownerId of its own — same pattern will apply to variants/addons
- Route design: create/get-menu nested under /api/restaurants/{restaurantId}/menu-items (created in context of a restaurant); get-by-id/update/variants/addons flat under /api/menu-items/{id} (operate directly by resource ID once it exists)
- Adopted try/catch as the standard pattern for negative-auth PowerShell tests, since Invoke-RestMethod throws on non-2xx instead of returning the body directly

**Blockers/issues:** 
- Three real bugs found and fixed this session (timezone, JWT secret typo, Jackson boolean naming) — all silent failures with no startup error, reinforcing that clean compile/build doesn't guarantee correct runtime behavior

**Next session starts with:** 
- CartService + CartController — live price computation logic (cart items reference menu live, never snapshotted)

## Session 15 — 2026-08-22
**Worked on:** 
- Built CartService: addToCart (auto-creates cart on first item, enforces single-restaurant-per-cart via IllegalArgumentException), getCart (live price computation: unitPrice from variant or base price, addonsTotal summed from cart_item_addons, lineTotal computed fresh every call), removeCartItem (ownership check), clearCart
- Built CartController with class-level @PreAuthorize("hasRole('CUSTOMER')")
- Found and fixed a significant, previously-undetected security gap: @EnableMethodSecurity was never added to SecurityConfig, meaning @PreAuthorize annotations across the ENTIRE service (Restaurant, MenuItem, and now Cart controllers) were silently non-functional since they were first written -- only anyRequest().authenticated() (valid-token check) was actually enforced, not role checks
- Verified fix via direct positive test: CUSTOMER token correctly rejected with 403 on a CUSTOMER-only-blocked... [RESTAURANT_OWNER]-only cart endpoint, confirming @PreAuthorize now actually fires

**Decisions made:** 
- Kept IllegalArgumentException (400) rather than IllegalStateException (409) for the cross-restaurant-cart conflict case -- functionally fine, GlobalExceptionHandler already covers it, just less precise HTTP semantics than ideal
- Test scripts now explicitly verify prerequisite state (e.g. menu item count) before proceeding, and auto-create missing prerequisites, rather than assuming stale session variables are valid -- PowerShell variables don't persist across terminal sessions, root-caused several earlier false failures

**Blockers/issues:** 
- The @EnableMethodSecurity gap likely means any authenticated user (regardless of role) could have created/updated restaurants and menu items in every session since RestaurantController was built -- retroactively fixed now, but worth remembering as a class of bug: annotations that require separate explicit enabling can silently no-op with no startup error

**Next session starts with:** 
- Re-verify @PreAuthorize enforcement specifically on RestaurantController and MenuItemController (wrong-role tests), not just Cart
- OrderService -- checkout flow, cart-to-order snapshot, Saga orchestration begins

## Session 16 — 2026-08-23
**Worked on:** 
- Refactored item_addons from menu-item-scoped to restaurant-scoped, added menu_item_addons join table for true addon reuse across items (V4 migration, dropped+recreated affected tables since only test data existed)
- Added special_instructions free-text field to cart_items and order_items, separate from structured addons
- Updated entities (ItemAddon, new MenuItemAddonId/MenuItemAddon composite-key pair), repositories, DTOs, and all three services (MenuItemService split addAddon into createAddon + attachAddon; CartService and OrderService pass specialInstructions through)
- Found and fixed a real Hibernate bug in OrderService.placeOrder(): TransientPropertyValueException caused by querying CartItemAddon mid-loop, interleaved with unrelated writes (menu_items stock updates) within the same @Transactional block -- fixed by pre-fetching all cart item addon links into a Map before any writes begin
- Full end-to-end verification: registration -> login -> restaurant -> restaurant-level addons -> menu items -> addon attachment (confirmed same addon ID reused across two different menu items) -> variant -> cart with special instructions -> order placement -> stock decrement -> cart clear -> order history/get-by-id
- Verified out-of-stock rejection correctly returns 409 via the validation-first design

**Decisions made:** 
- Addon design settled on restaurant-level pool + explicit per-item attachment (not "suggested vs full list" two-tier system) -- owner attaches whichever addons apply per item, matches real Swiggy/Zomato behavior without extra complexity
- No stock/quantity tracking added to addons or variants, consistent with the is_available-over-numeric-counting philosophy already applied to menu items

**Blockers/issues:** 
- Unresolved: DELETE /api/cart (clearCart) returns 403 Forbidden with a token that successfully authenticates GET /api/cart moments later, under the same class-level @PreAuthorize. Real inconsistency, not yet root-caused -- worth checking for a routing ambiguity between the two @DeleteMapping methods in CartController (clearCart vs removeItem) first thing next session. Workaround used this session: direct SQL DELETE in pgAdmin to clear test cart state.
- Missing businessName field caused a silent registration failure earlier in the session -- reinforced the value of surfacing real error bodies (GetResponseStream/StreamReader pattern) instead of letting try/catch swallow details

**Next session starts with:** 
- Root-cause and fix the DELETE /api/cart 403 issue
- Once resolved, re-verify full cart-clear flow
- Begin payment-service (Node.js + MongoDB) -- first non-Java, non-Postgres service in the project

## Session 17 — 2026-08-24
**Worked on:** 
- Root-caused the DELETE /api/cart 403 mystery from Session 16 using Spring Security debug logging (logging.level.org.springframework.security: DEBUG)
- Actual cause: NOT an authorization bug. CartService.clearCart() was missing @Transactional, and its derived-delete-query call (cartItemRepository.deleteByCartId) requires an explicit transaction, unlike simple save()/deleteById() which Spring Data wraps automatically. This threw a TransactionRequiredException (a real 500-class error)
- The misleading 403 was a side-effect: after the uncaught exception, Spring internally redirects to GET /error to render the error response; since /error isn't in permitAll() and has no authenticated context for that internal redirect, Security correctly (but confusingly) rejected THAT request with 403 -- completely masking the real underlying exception from the client
- Fixed by adding @Transactional to clearCart()
- Verified fix with a definitive test: added a real item (confirmed via non-zero subtotal), cleared with no exception thrown, confirmed cart genuinely empty afterward via a clean 400 "Cart is empty" from getCart()

**Decisions made:** 
- Noted for future cleanup (not urgent): SecurityConfig's permitAll() patterns for /api/restaurants/* and /api/menu-items/* apply to all HTTP methods, not just GET as originally intended -- currently harmless since @PreAuthorize enforces the real restriction at the method level, but should eventually be scoped with HttpMethod.GET for clarity

**Blockers/issues:** 
- None remaining -- this session's investigation is fully closed
- Key lesson: an HTTP status code alone (403) can be actively misleading when it results from an internal error-handling redirect rather than the original request's real failure. Security debug logging was the only way to see the true sequence of events. Also reinforced: PowerShell variables from a prior terminal session are gone in a fresh window -- always verify a variable actually holds a real value (not blank) before trusting a test result built on it, since an empty ID silently produces a "correct-looking" 400 that proves nothing

**Next session starts with:** 
- Full regression pass across all four controllers (Restaurant, MenuItem, Cart, Order) now that Session 16-17's addon refactor and bug fixes are stable
- Begin payment-service (Node.js + MongoDB) -- first non-Java, non-Postgres service in the project


## Session 18 — 2026-08-24 (cont.)
**Worked on:** 
- Added MongoDB (mongo:7) to docker-compose.yml, separate container from Postgres, per DB-per-service and polyglot persistence design from the original architecture doc
- Fixed Windows PowerShell execution policy blocking npm (Set-ExecutionPolicy RemoteSigned, CurrentUser scope)
- Scaffolded payment-service: npm init, installed express/mongoose/dotenv/jsonwebtoken/cors, dev dependency nodemon
- Built folder structure (models/routes/controllers/middleware/config), centralized config (config/env.js) and centralized error-handling middleware (middleware/errorHandler.js) -- deliberately mirroring the "one place for config, one place for errors" pattern already established in restaurant-order-service's application.yml + GlobalExceptionHandler
- Verified MongoDB connection via terminal (docker exec + mongosh) and via app health check endpoint
- Designed and built the Payment Mongoose model: orderId/customerId/restaurantId as plain strings (no native UUID type in MongoDB, same cross-service reasoning as Postgres FK-less owner_id), method enum (CARD/UPI/COD/WALLET), status enum (PENDING/SUCCESS/FAILED/REFUNDED), timestamps: true replacing manual @PrePersist/@PreUpdate equivalent
- Began payment controller logic: simulateCharge() function -- COD always succeeds instantly, other methods simulate ~90% success rate with a generated transactionRef, designed so a real Razorpay integration can later replace just this one function without touching schema, Saga logic, or frontend contract

**Decisions made:** 
- MongoDB stays local via Docker for now, not Atlas -- consistent with Postgres also being local, and matches the project's staged infra path (Docker Compose -> K8s -> cloud) from the original architecture doc; swapping to Atlas later is a one-line MONGO_URI change given config is centralized
- Payment-service scoped to customer-pays-for-order only, NOT delivery-partner payouts -- different transaction type/timing/trigger, deferred until delivery-matching-service exists and its actual payout needs are known
- Dropped a currency field from the Payment schema -- project is single-currency (INR) scoped throughout, unnecessary complexity
- Customer selects payment method at checkout (real choice, not fixed); actual charge is simulated, not a real Razorpay SDK integration, until a frontend exists to redirect through a real checkout flow

**Blockers/issues:** 
- None

**Next session starts with:** 
- Wire paymentController into an actual Express route (routes/paymentRoutes.js), add JWT validation middleware (Node equivalent of JwtAuthFilter)
- Test payment creation end-to-end via curl/Invoke-RestMethod against the running payment-service


## Session 19 — 2026-08-25
**Worked on:** 
- Built JWT middleware (middleware/auth.js) for payment-service -- Node equivalent of JwtAuthFilter, verifies token signature via shared secret, attaches userId/userRole to req object (Express's equivalent of SecurityContextHolder)
- Built paymentRoutes.js wiring authenticate middleware + createPayment controller, mounted at /api/payments
- Fixed createPayment to pull customerId from the validated JWT (req.userId), not trust it from the request body -- same security principle as role being stripped from RegisterRequest in user-service
- Debugged and fixed a real runtime bug: "Payment is not defined" -- missing require('../models/Payment') import in paymentController.js, a Node-specific failure mode since missing imports aren't caught at compile time (no compilation step), only surface when that code path actually executes
- Full verification: successful UPI payment (customerId correctly sourced from JWT not client), COD instant-success with distinct reference prefix, no-token request correctly rejected 403, simulated ~10% UPI failure rate observed in a small sample run

**Decisions made:** 
- No role-middleware system built for payment-service yet, given only one role (CUSTOMER) needs access right now -- an inline check would suffice if/when a second role needs different payment-service access, rather than building Spring-style declarative role annotations in Express prematurely

**Blockers/issues:** 
- None -- clean session, one bug found and fixed quickly

**Next session starts with:** 
- Wire payment-service into restaurant-order-service's checkout flow -- this is where real Saga orchestration begins: OrderService calls payment-service after cart validation, handles SUCCESS (confirm order) vs FAILED (compensate: release any reserved stock, mark order PAYMENT_FAILED) as two separate database transactions coordinated by application logic, not one shared DB transaction

## Session 20 — 2026-08-26
**Worked on:** 
- Built RestClientConfig for connecting 2 diffrent service PaymentService and OrderService Together and created PaymentRequest and PaymentResponse Dto and added Payment Method field in PlaceOrderRequest and Implemented PlaceOrder Logic for payment 


**Next session starts with:** 
- Complete the Payment and orderservice logic that will work together and testing all possible testcases 


## Session 20 — 2026-08-27
**Worked on:** 
- Wired the order-to-payment Saga call in OrderService.placeOrder(): PaymentRequest/PaymentResponse DTOs, RestClient bean (payment-service base URL, connect/read timeouts), try/catch around the cross-service call with compensateFailedPayment() restoring decremented stock on failure
- Threaded the customer's JWT from OrderController through to the payment-service call via @RequestHeader
- Fixed RestClientConfig compile errors by switching to JdkClientHttpRequestFactory wrapping java.net.http.HttpClient -- more version-stable than Spring Boot's shifting internal class names
- Diagnosed and fixed a double "Bearer" prefix bug: OrderService's payment call was doing "Bearer " + authToken, but authToken (from @RequestHeader) already contained the full "Bearer ..." string, producing "Bearer Bearer eyJ..." and failing JWT verification on every attempt. Root-caused via systematic diagnostic logging added across all three services (payment-service request logger, auth.js token/secret preview) that isolated the exact malformed header value
- Verified full end-to-end Saga flow: cart -> order validation -> snapshot -> stock decrement -> payment-service call -> CONFIRMED status -> correct subtotal/tax/total calculation
- Confirmed compensation logic (stock restoration on payment failure) works correctly, verified independently before the header bug was found

**Decisions made:** 
- None new this session -- primarily debugging and verification of previously-designed Saga logic

**Blockers/issues:** 
- None remaining -- full order-to-payment flow confirmed working
- Noted for next session (cosmetic, not urgent): taxAmount/totalAmount display with 4 decimal places (e.g. 25.0000) due to BigDecimal.multiply() combining decimal scales rather than rounding -- values are correct, just need .setScale(2, RoundingMode.HALF_UP) before saving for clean display

**Next session starts with:** 
- Apply .setScale(2, RoundingMode.HALF_UP) to taxAmount/totalAmount calculation in OrderService
- Remove/quiet verbose debug logging added this session (JWT secret/token previews, request loggers) now that the bug is fixed -- useful for diagnosis, too noisy for normal operation
- Run a full regression pass across Restaurant/MenuItem/Cart/Order/Payment together, including a genuine simulated-failure case now that success is confirmed
- Then: frontend planning, per the earlier agreed sequencing (finish backend core + Saga first, frontend next, especially given the exam-timing plan)


## Session 21 — 2026-08-29
**Worked on:** 
- Closed the two identified backend gaps for restaurant owner order management: getRestaurantOrders (moved to RestaurantController, correcting a route-nesting bug where it was originally double-prefixed under OrderController's /api/orders mapping) and updateOrderStatus with a full state-machine validation (validateStatusTransition map) preventing illegal status jumps
- Fixed BigDecimal display formatting: taxAmount/totalAmount now use .setScale(2, RoundingMode.HALF_UP), fixing the 4-decimal-place display bug from Session 20
- Removed verbose JWT secret/token preview debug logging from payment-service's auth.js (added during the Bearer-bug investigation), kept the basic error message log
- Added order cancellation: V5 migration (cancellation_reason column), CancelOrderRequest DTO, OrderService.cancelOrder() reusing validateStatusTransition, new PATCH /api/orders/{id}/cancel endpoint (restaurant-owner only)
- Full regression test: status progression (CONFIRMED -> PREPARING -> READY_FOR_PICKUP -> OUT_FOR_DELIVERY -> DELIVERED), invalid transition rejection (409), terminal-state guard, owner-only access control, cancellation with reason visible to both owner and customer, re-cancellation blocked

**Decisions made:** 
- Cancellation reason is free-text, stored on the order -- kept deliberately separate from menu_items.is_available; a cancellation does NOT automatically toggle item availability, since cancellation reasons don't always relate to item stock (wrong address, customer changed mind, etc.) -- matches the existing manual-toggle-over-automatic-inference philosophy from the addon/stock design sessions
- Deferred: refund handling (payment-service REFUNDED status + reversal call) and double-submission/idempotency guard -- both scoped as next session's focus, deliberately not rushed at the end of this session
- Deferred: full idempotency-key infrastructure remains out of scope pre-exams given its open-ended debugging risk (similar in kind to the multi-session Bearer-prefix bug); a narrower double-submission guard (processing flag on Cart) was scoped as a cheaper, bounded alternative for next session instead

**Blockers/issues:** 
- None this session

**Next session starts with:** 
- Double-submission guard: add a processing flag/status check on Cart, set at the start of placeOrder() inside the transaction, to prevent a second rapid order submission from double-processing the same cart during the narrow race window before cart deletion
- Refund handling: payment-service REFUNDED status transition + reversal endpoint, called from OrderService.cancelOrder() when cancelling an order that was successfully paid
- After both: move to frontend, per the earlier agreed sequencing

## Session 22 — 2026-08-30
**Worked on:** 
- Added double-submission guard: processing boolean flag on Cart entity (V6 migration), set true at the start of OrderService.placeOrder() before any validation/writes, checked first and rejected with 409 if already true, reset to false on any failure path that doesn't delete the cart. Verified via genuine concurrent requests (PowerShell background jobs) -- one succeeded, one correctly rejected with "already being processed"
- Added refund handling: payment-service gets a new POST /api/payments/:orderId/refund endpoint (finds the SUCCESS payment for that order, transitions it to REFUNDED), protected by a new internal-service-to-service auth mechanism (X-Internal-Key header + shared secret comparison, deliberately separate and simpler than customer JWT auth since the trust model differs -- trusted peer service vs. external user)
- Wired OrderService.cancelOrder() to call the refund endpoint when cancelling a paid order (CONFIRMED/PREPARING/READY_FOR_PICKUP), with refund failure logged but not blocking cancellation itself
- Debugged and fixed the refund call failing with "Invalid internal service key" / undefined received key -- root cause was the header name itself: the original placeholder code sent .header("Authorization", "system") and only the header VALUE was updated to the real secret during the internal-auth implementation, never the header NAME (should have been "X-Internal-Key", matching what internalAuth.js middleware actually reads)
- Full end-to-end verification: place order -> cancel -> refund processed and logged in payment-service, confirmed via matching debug logs on both sides

**Decisions made:** 
- Internal service auth uses a static shared secret checked via plain string comparison (X-Internal-Key header), not JWT verification -- appropriate for trusted service-to-service calls within owned infrastructure, distinct from customer-facing auth which needs real identity/role verification

**Blockers/issues:** 
- None remaining -- this closes out all three backend gaps identified two sessions ago (double-submission guard, cancellation, refund)

**Next session starts with:** 
- All planned backend work for restaurant-order-service, payment-service is complete for the scoped feature set (idempotency-key infrastructure remains explicitly deferred, documented as future work)
- Move to frontend, per the long-agreed sequencing -- restaurant-order-service and payment-service are now stable enough to build a UI against

## Session 23 — 2026-08-31
**Worked on:** 
- Implemented full idempotency handling for the order-to-payment Saga call: idempotencyKey field on Payment schema (unique index), createPayment checks for existing key before charging and returns the original result on replay (200, not 201), new GET /api/payments/status/:idempotencyKey endpoint (internal-auth protected) for reconciliation queries
- Reworked OrderService's payment-call catch block: instead of assuming failure on any timeout/exception, it now queries payment-service for the real outcome of that specific attempt via the idempotency key, and only compensates/fails the order if the real status is confirmed FAILED or genuinely unreachable -- if reconciliation finds SUCCESS, the order is confirmed instead of incorrectly compensated
- Used order.getId() itself as the idempotency key (already stable and unique per attempt, no separate key-generation needed)
- Extensive, deliberate testing using a temporary artificial delay in payment-service to force real RestClient timeouts (not just simulated ones) -- proved three distinct scenarios with direct log evidence: (1) idempotent replay preventing a double charge when the underlying HTTP client auto-retried, (2) reconciliation correctly compensating when the real status was FAILED, (3) reconciliation correctly confirming the order when the real status was SUCCESS despite the client-side timeout
- Removed temporary test-only code (artificial response delay, forced-success override) after successful verification

**Decisions made:** 
- None new this session -- pure implementation and rigorous verification of the design from Session 22

**Blockers/issues:** 
- None remaining. This closes the idempotency gap that was the last explicitly deferred backend item since Session 17/22 discussions -- all identified Saga/payment edge cases (double-submission, cancellation, refund, idempotent replay, lost-response reconciliation) are now implemented and verified with real evidence, not just assumed

**Next session starts with:** 
- Backend scope for restaurant-order-service and payment-service is now considered complete for the project's current phase
- Move to frontend, per the long-agreed sequencing -- this was the last blocker

## Session 24 — 2026-09-02
**Worked on:**
- Scaffolded quickbite-frontend with Vite (React template), installed axios and react-router-dom, chose ESLint over Oxlint for linting
- Built src/api/axiosClient.js — factory function creating configured axios instances per service (userClient, orderClient, paymentClient), with a request interceptor attaching JWT from localStorage and a response interceptor normalizing three inconsistent backend error shapes (string body from IllegalStateException, { error: "..." } from IllegalArgumentException, dynamic field:message pairs from validation errors) into one consistent { message, status, raw } object, plus centralized console logging per failed request
- Built src/api/userService.js — thin per-endpoint wrapper functions around userClient (register/login/getMe), returning promises un-awaited so error/loading handling stays in components
- Built src/auth/AuthContext.jsx (login/logout, user state backed by localStorage) and src/auth/ProtectedRoute.jsx (role-gated route guard using useAuth + Navigate)
- Wired src/main.jsx (BrowserRouter > AuthProvider > App) and src/App.jsx (routes for /login, /customer/*, /restaurant/*, root redirect to /login)
- Built placeholder pages: Login.jsx (full working form wired to AuthContext.login, role-based redirect on success, loading-disabled submit button), CustomerHome.jsx, RestaurantDashboard.jsx (stubs)
- Fixed CORS: added CorsConfigurationSource bean to SecurityConfig in user-service and restaurant-order-service (allowed origin http://localhost:5173, credentials true), added cors middleware to payment-service's Express app
- Extracted reusable ErrorMessage component (src/components/ErrorMessage.jsx + .module.css) and started src/styles/tokens.css (--color-danger, --color-danger-bg) imported into global.css, replacing Login's inline error styling
- Verified end-to-end: login works fully (form -> userService -> axiosClient -> AuthContext -> localStorage -> role-based redirect), landing on Customer Home / Restaurant Dashboard correctly per role

**Decisions made:**
- Frontend built skeleton-first, unstyled, before any CSS polish — same layer-by-layer sequencing as the backend build
- Skipped decoding JWT client-side for role info — /login already returns { token, email, role } directly, so decoding would be pure duplication
- AuthContext.login() left uncaught internally (no try/catch) so the calling component owns error display, same separation-of-concerns pattern as userService.js
- ProtectedRoute explicitly treated as UX-only, not real security — actual enforcement remains server-side via @PreAuthorize
- Root path "/" currently hard-redirects to /login unconditionally (placeholder); revisit once a real "already logged in" check is worth adding
- Established tokens.css (raw design values) vs component CSS Modules (applied styling) split as the project's CSS convention going forward

**Blockers/issues:**
- CORS was not configured on any of the three backend services — frontend requests were blocked by the browser at the preflight stage; fixed today (root-cause note: response.data is undefined for CORS-blocked requests, so the axios error interceptor's generic fallback message fires instead of a real backend error — a useful signal for future CORS-vs-real-bug triage)

**Next session starts with:**
- Build Register pages (Customer, Restaurant-owner, Delivery-partner) reusing ErrorMessage + a form-input pattern
- Consider a shared Input/Button component once Register forms make the duplication concrete
- Continue expanding tokens.css as new components need shared values

## Session 25 — 2026-09-03
**Worked on:**
- Built src/components/Input.jsx + Input.module.css — reusable labeled input (label+htmlFor/id linkage for accessibility), controlled component pattern (value/onChange from parent), default type="text"
- Added --breakpoint-mobile token to tokens.css; created shared src/styles/AuthForm.module.css (wrapper/form layout with 400px max-width, mobile full-width via @media max-width:600px), extracted out of Login so all auth-style forms share one layout file
- Refactored Login.jsx to use Input + ErrorMessage + AuthForm.module.css instead of raw inline-styled inputs
- Built CustomerRegister.jsx (full Name/email/phone/password form, calls registerCustomer, redirects to /login on success) and RestaurantOwnerRegister.jsx (same pattern + businessName field, calls registerRestaurantOwner) — both under new src/pages/customer/ and src/pages/restaurant/ folders
- Wired /register/customer and /register/restaurant routes in App.jsx (public, no ProtectedRoute), added cross-links between Login and both Register pages via react-router-dom's Link
- Debugged and fixed a real bug in CustomerRegister: typo e.prevnetDefault() (missing 'e' in preventDefault) caused the handler to throw immediately, so no code after it ran — browser fell back to native form submission, appending all field values as a URL query string with no network request sent and no visible console error (masked by the near-simultaneous page navigation)
- Verified full end-to-end for both roles: registration -> correct row in role-specific profile table -> login -> role-based redirect (/customer, /restaurant); also verified backend validation errors (e.g. short password) surface correctly through the axios interceptor's field-error normalization into ErrorMessage

**Decisions made:**
- Registration forms deliberately stay minimal (email/password/name/phone + businessName for restaurant owners only) — gender/DOB/profile pics/addresses are explicitly post-registration, "complete your profile" concerns, matching the existing backend design decision from Session 6, not a gap to fill
- After successful registration, redirect to /login rather than auto-login — keeps register and login as two separate, single-responsibility flows instead of duplicating token-storage/redirect logic in two places
- Did not build a shared generic RegisterForm component for Customer vs Restaurant-owner — only one field differs between them, so further abstraction was judged not worth the added complexity; reuse boundary set at Input/ErrorMessage/AuthForm.module.css (shared UI+behavior), not full page composition
- Committed to a light, deliberate mobile-responsiveness approach project-wide: one shared breakpoint value documented in tokens.css, applied only where it matters (auth form width today), not a media query in every component

**Blockers/issues:**
- None remaining — one real bug found (prevnetDefault typo) and fixed; useful general lesson reinforced: a form that silently does nothing and shows a query-string URL almost always means preventDefault() didn't run, and "no visible console error" is worth a second, closer look rather than trusting at a glance

**Next session starts with:**
- Delivery-partner Register page (same pattern as Restaurant-owner, swap businessName for vehicleType/vehicleNumber)
- Consider a shared Button component now that 3+ forms will share the same submit-button pattern (disabled-while-loading text swap)
- Continue toward Customer-facing restaurant browsing/menu pages once all three registration flows exist


## Session 26 — 2026-09-04
**Worked on:**
- Built src/components/Button.jsx + Button.module.css — shared submit button with loading-state text swap and disabled styling; refactored Login, CustomerRegister, RestaurantOwnerRegister to use it (pure refactor, no behavior change)
- Built src/pages/delivery/DeliveryPartnerRegister.jsx (fullName/email/phone/password + vehicleType/vehicleNumber, calls registerDeliveryPartner) using the same Input/Button/ErrorMessage/AuthForm.module.css pattern as Customer and Restaurant-owner Register
- Built src/pages/delivery/DeliveryHome.jsx placeholder, wired /delivery/* protected route (DELIVERY_PARTNER role) in App.jsx
- Closed a redirect gap in Login.jsx: added the missing DELIVERY_PARTNER branch to the post-login role-based navigate() logic (previously only handled CUSTOMER/RESTAURANT_OWNER)
- Verified full end-to-end for Delivery Partner: registration -> correct users + delivery_partner_profile rows -> login -> redirect to /delivery -> "Delivery Partner Home" renders
- Confirmed all three registration flows (Customer, Restaurant-owner, Delivery-partner) are complete and working end-to-end on the shared reusable form foundation

**Decisions made:**
- All three Register pages deliberately kept as separate, near-identical page files rather than unified into one generic RegisterForm component -- confirmed again at 3 instances that the remaining duplication (field lists, which API function to call) isn't worth abstracting away at this scale
- Address management, gender/DOB, and profile-pic completion explicitly deferred to a dedicated future session rather than folded into today's wrap-up -- these are genuinely separate features (full CRUD, later reused at checkout) not a registration gap, consistent with the original Session 6 backend design decision
- ADMIN role intentionally left unhandled in Login's redirect logic -- no admin registration flow or pages exist yet, nothing to redirect to

**Blockers/issues:**
- None this session

**Next session starts with:**
- Build Address management page for customers (add/list/edit/delete, set-default) against the existing /me/addresses endpoints
- Consider a shared profile-completion form pattern (gender/DOB for customer, vehicle info for delivery partner, business info for restaurant owner) -- all three already have working PUT endpoints, none have frontend UI yet
- After that: begin customer-facing restaurant browsing/menu pages, the first real "app" screens beyond auth


## Session 27 — 2026-09-05
**Worked on:**
- Built src/api/addressService.js — thin wrapper functions for all four /me/addresses endpoints (get/add/update/delete)
- Built src/pages/customer/CustomerLayout.jsx — shared nav shell (Home/Addresses links + Logout) using React Router's nested-route <Outlet /> pattern; restructured App.jsx's customer route into a parent route (CustomerLayout) with index (CustomerHome) and addresses (AddressesPage) child routes
- Built src/pages/customer/AddressesPage.jsx — full CRUD address management: fetch-on-mount via useEffect, add/edit/delete/set-default, single form that switches between Add and Edit mode based on an editingId state value (null = add mode)
- Extended AddressesPage to support full field editing (not just set-default): startEdit() prefills the form from a clicked address, handleSubmit branches between addAddress/updateAddress based on editingId, resetForm() centralizes clearing, Cancel button (type="button" to avoid accidental form submission) exits edit mode
- Verified full end-to-end: list loads correctly on page visit, add creates a new address and refreshes the list, edit prefills and updates the correct address without creating a duplicate, delete removes correctly (including the edge case of deleting an address mid-edit), set-default correctly clears the previous default and refreshes

**Decisions made:**
- Reused one form for both Add and Edit rather than building a separate edit form/modal -- fields are identical between the two, only the submit behavior and button labels differ, so a single editingId state variable was enough to drive both without duplicating markup
- CustomerLayout introduced now (rather than waiting) since Addresses was the second customer-facing page -- established the nested-route + <Outlet /> shared-shell pattern before more customer pages accumulate with no way to navigate between them

**Blockers/issues:**
- None this session

**Next session starts with:**
- Profile-completion forms (gender/DOB for customer, vehicle info for delivery partner, business info for restaurant owner) against existing PUT /me/{role} endpoints
- Begin customer-facing restaurant browsing/menu pages -- the first real "app" screens beyond auth and account management

## Session 28 — 2026-09-06
**Worked on:**
- Added updateCustomerProfile, updateRestaurantOwnerProfile, updateDeliveryPartnerProfile to userService.js
- Built src/pages/customer/ProfilePage.jsx — full name/phone/gender/DOB update form, fetch-on-mount via getMe() to prefill, first use of a <select> dropdown (built directly, not through the Input component, since its structure differs meaningfully from a plain input) and a native <input type="date">
- Built src/pages/restaurant/RestaurantLayout.jsx and ProfilePage.jsx (business name/full name/phone), and src/pages/delivery/DeliveryLayout.jsx and ProfilePage.jsx (vehicle type/number/full name/phone) — same layout+profile pattern as Customer, reused via shared src/styles/DashboardLayout.module.css and src/styles/ProfilePage.module.css instead of per-role duplicate CSS files
- Restructured /restaurant and /delivery routes in App.jsx from flat routes into nested layout routes (index + profile children), matching the /customer structure from Session 27
- Debugged and fixed two real bugs: (1) gender enum mismatch -- sending an empty string for "unset" gender failed against the backend's Gender.valueOf() with no null-safe default, fixed by sending the literal PREFER_NOT_TO_SAY enum value instead; (2) DOB not populating on load -- traced to a typo (data.setDateOfBirth instead of data.dateOfBirth) silently evaluating to undefined with no console error; (3) Restaurant-owner's Save button stuck permanently on "Saving..." -- traced to handleSubmit's finally block resetting the wrong state variable (setLoading instead of setSubmitting), copy-paste artifact between two similarly-shaped functions
- Verified full end-to-end for all three roles: profile loads existing data correctly, updates persist and are reflected after a page refresh, no stuck buttons or blank fields remain

**Decisions made:**
- Customer's profilePicUrl and Restaurant's logoUrl deliberately deferred to a dedicated future session rather than built now -- file/image upload is a genuinely separate feature requiring a storage decision (local disk vs. a service like Cloudinary) that doesn't exist on the backend yet, and affects both roles identically so it's more efficient to solve once
- Delivery-partner's current_lat/current_lng intentionally left out of the profile form -- correctly identified as depending on future map integration, not a form field to fill in manually
- Shared layout/profile CSS Modules moved to a common src/styles/ location (DashboardLayout.module.css, ProfilePage.module.css) rather than duplicating per-role CSS files, since the actual styling is identical across roles and only the nav links/form fields differ in JSX
- This closes out account-management scope for all three roles: register, login, role-based layout+nav, and profile editing are now considered complete and stable

**Blockers/issues:**
- None remaining -- three real bugs found and fixed this session (gender enum, DOB typo, stuck submit button), all traced and resolved without needing to guess

**Next session starts with:**
- Decide file/image upload approach (local disk vs. cloud storage) before building Customer profilePicUrl and Restaurant logoUrl
- Begin customer-facing restaurant browsing/menu pages -- first real "app" feature screens beyond account management
- Revisit Kafka scope for Checkpoint 1 once a natural pause point is reached (deadline now expected early-to-mid October, not urgent yet)


## Session 29 — 2026-09-07
**Worked on:**
- Backend: added GET /api/restaurants (public, paginated) to browse restaurants by city with fallback to all-active-restaurants when no city given
  - Added findByCityIgnoreCaseAndIsActiveTrue(city, Pageable) and findByIsActiveTrue(Pageable) to RestaurantRepository
  - Added RestaurantService.browseRestaurants(city, Pageable) -- null/blank city falls back to unfiltered active list rather than throwing, returns Page<RestaurantResponse> via Page.map()
  - Wired browse endpoint in RestaurantController with page/size query params (PageRequest.of), no @PreAuthorize (public browsing)
- Frontend: built src/api/restaurantService.js (browseRestaurants, getRestaurantById, getMenuForRestaurant against orderClient)
- Rebuilt CustomerHome.jsx as the restaurant browsing page: city search (separate cityInput vs committed city state to avoid fetching on every keystroke), pagination (Previous/Next, page count from Page's totalPages), non-empty useEffect dependency array ([city, page]) to auto-refetch on search/page change, restaurant cards linking to detail pages
- Built RestaurantDetailPage.jsx: reads :id from the URL via useParams, fetches restaurant info + menu items in parallel via Promise.all, renders menu with veg/non-veg badges and prices; wired nested route restaurant/:id under /customer
- Debugged and fixed a real Jackson/Lombok bug (same family as Session 14's isVeg/isDefault issue): isOpen on Restaurant serialized as "open" in JSON (Lombok's boolean-getter-prefix-stripping colliding with Jackson's property-name derivation), causing the frontend's restaurant.isOpen check to always read undefined/falsy and show every restaurant as closed regardless of actual status. Fixed with @JsonProperty("isOpen") on RestaurantResponse only (not the entity or request DTOs, since deserialization uses setters and isn't affected)
- Verified full end-to-end: browse restaurants by city, pagination works across pages, click into a restaurant, see correct open/closed status and full menu with correct veg/non-veg badges and prices

**Decisions made:**
- Made pagination a full decision now (Page<RestaurantResponse>, not List) rather than a later add-on, since city-scoped restaurant browsing is genuinely unbounded-growth data
- Deliberately did NOT paginate the menu-items endpoint for a single restaurant -- menus are naturally bounded in size (one owner, realistically under ~100 items) and a customer needs to see the full menu at once to build an order; pagination there would hurt UX without solving a real scale problem
- Established a standing rule for future isXxx boolean fields: add @JsonProperty("isXxx") on the response DTO at the time the field is written, rather than discovering the bug after the fact (now hit and fixed this exact issue twice)

**Blockers/issues:**
- None remaining -- one real backend serialization bug found and fixed with the already-known fix pattern from Session 14

**Next session starts with:**
- Cart and order-placement flow from the customer side (add menu item to cart, view cart, checkout) -- the natural next step now that browsing + menu viewing work
- File/image upload (Customer profilePicUrl, Restaurant logoUrl) still deferred, no urgency
- Kafka scope for Checkpoint 1 still to be revisited, deadline expected early-to-mid October


## Session 30 — 2026-09-08
**Worked on:**
- Added createRestaurant, getMyRestaurants, updateRestaurant to restaurantService.js (reusing existing getRestaurantById for prefill)
- Rebuilt RestaurantDashboard.jsx to list the owner's restaurants (grid of cards, open/closed badge, Edit/Manage Menu links) with an "Add New Restaurant" link, replacing the earlier placeholder page
- Built RestaurantFormPage.jsx: single component handling both Create and Edit, mode derived from useParams()'s id (Boolean(id) -> isEditMode), full field set (name/description/cuisineType/restaurantType/address/city/pincode/24-7 toggle/opening-closing time/isOpen), first use of controlled checkboxes (checked + e.target.checked) and <input type="time">
- Conditional field logic: opening/closing time inputs hidden when 24/7 is checked (and explicitly nulled in the submit payload); isOpen field only included in edit-mode payload, matching the backend's Create vs Update DTO contract (isOpen isn't accepted on create)
- Wired /restaurant/new and /restaurant/:id/edit nested routes in App.jsx
- Verified full end-to-end: create a new restaurant, appears correctly in dashboard list; edit an existing restaurant, form prefills correctly including 24/7 and time fields, updates persist and reflect in the dashboard

**Decisions made:**
- One shared RestaurantFormPage for both Create and Edit (mode from the URL/route, not in-page toggle state) rather than two separate page components -- same reasoning as AddressesPage's editingId pattern, but route-driven since Create/Edit genuinely deserve distinct URLs here
- Confirmed and reinforced via a direct conversation: the project's logic/state layer (useState, handlers, useEffect, API calls) and its CSS/styling layer are cleanly separated throughout the frontend so far -- a future design pass is expected to mean rewriting .module.css files and tokens.css, with only minor JSX structural touch-ups, not rewriting component logic
- Identified a concrete gap to close before/alongside the design pass: no shared Select or Checkbox component exists yet -- dropdowns and checkboxes (gender, restaurant type, 24/7, isOpen) are currently hand-rolled per page, unlike Input/Button/ErrorMessage which are already properly shared

**Blockers/issues:**
- None this session

**Next session starts with:**
- Build shared Select.jsx and Checkbox.jsx components (matching Input's label+htmlFor/id pattern), then retrofit existing dropdowns/checkboxes across Customer and Restaurant profile/form pages to use them
- Menu item CRUD for restaurant owners (create/list/edit menu items, then variants/addons) -- the next major backend-flow-to-frontend piece
- After menu CRUD: customer-side cart and checkout flow

## Session 31 — 2026-09-09
**Worked on:**
- Built shared Select.jsx and Checkbox.jsx components matching Input's label+htmlFor/id pattern (Select takes an options array of {value, label}; Checkbox wraps its <input> inside the <label> so clicking the text also toggles it)
- Retrofitted Customer ProfilePage's gender dropdown and RestaurantFormPage's restaurant-type dropdown + both checkboxes (24/7, Currently Open) to use the new shared components
- Found and fixed three real backend bugs in RestaurantService.updateRestaurant() during a full review pass:
  1. twentyFourSeven was never applied on update -- missing entirely from the setter block
  2. A 403 masking a real crash: unchecking 24/7 with blank opening/closing time inputs sent empty strings (not null) to the backend; LocalTime.parse("") threw an uncaught DateTimeParseException, which triggered Spring's internal /error redirect, which Security then rejected with a misleading 403 -- same failure family as Session 17's cart-clear bug. Fixed by guarding with .isBlank() in addition to != null
  3. restaurantType was completely missing from UpdateRestaurantRequest and had no update logic at all -- added the field (with enum conversion via RestaurantType.valueOf(), same pattern as createRestaurant) and its setter line
- Fixed the isOpen/open duplicate-JSON-key bug on RestaurantResponse using the same two-part fix already established in Session 14 (@JsonProperty("isOpen") alone wasn't enough; added @JsonIgnoreProperties({"open"}) at the class level to suppress the getter-derived duplicate)
- Added a real business-rule validation to both createRestaurant and updateRestaurant: after all fields are applied, if twentyFourSeven is false, both openingTime and closingTime must be non-null, else throw IllegalArgumentException -- placed after all setters run so it validates the true final state being saved, not a stale pre-update state
- Added an optional className prop (default '') to all five shared components (Input, Select, Checkbox, Button, ErrorMessage), appended alongside each component's own base CSS Module class, so any page can layer extra page-specific styling onto a shared component without forking its logic or structure

**Decisions made:**
- Confirmed latitude/longitude remain intentionally absent from UpdateRestaurantRequest and its update logic -- consistent with the existing deferred-until-map-integration decision already made for these fields and for Delivery-partner's current_lat/current_lng, not an accidental gap
- Established the className-override pattern as the standard way to let a specific page restyle a shared component (e.g. a more vibrant Select on an Order page) without duplicating the component itself -- to be used consistently once real visual design work begins, rather than one-off exceptions
- Reinforced a standing rule from this session's bug-hunting: a String field from JSON needs both a null check and a blank check before being parsed/used, since an empty string and a missing field look identical to business logic but not to Java's null check

**Blockers/issues:**
- None remaining -- three real, non-trivial backend bugs found via a deliberate full-service review (not just reactive debugging) and fixed correctly in one pass

**Next session starts with:**
- Menu item CRUD for restaurant owners (create/list/edit menu items, then variants/addons) -- next major backend-flow-to-frontend piece
- After that: customer-side cart and checkout flow

## Session 32 — 2026-09-10
**Worked on:**
- Built menuItemService.js (getMenuForRestaurant, createMenuItem, getMenuItemById, updateMenuItem)
- Built MenuPage.jsx (lists a restaurant's menu items with availability badges, links to add/edit) and MenuItemFormPage.jsx (single Create/Edit component, mode derived from menuItemId route param) in pages/restaurant-owner/ -- resolved a folder-naming mix-up from earlier messages (correct folders are restaurant-owner/ and delivery/, confirmed against App.jsx's actual imports)
- Wired :id/menu, :id/menu/new, :id/menu/:menuItemId/edit nested routes under /restaurant in App.jsx
- Identified and fixed a real design gap: stockQuantity alone couldn't distinguish "leave unlimited" from "clear an existing limited value" via a plain null check. Instead of a patch-level fix, added a proper isStockUnlimited boolean field (own migration, entity column, DTO field with @JsonProperty, same pattern already used for twentyFourSeven) as the explicit source of truth
- Traced and updated every place in OrderService's Saga logic that was implicitly inferring "is this item stock-tracked" from stockQuantity != null -- validation (Step 1), decrement (Step 3), and compensateFailedPayment all switched to check !menuItem.isStockUnlimited() directly, now that create/update validation guarantees stockQuantity is never null when isStockUnlimited is false
- Added business-rule validation in MenuItemService (create and update): stockQuantity required when isStockUnlimited is false, checked after all fields applied
- Wired isStockUnlimited through the frontend MenuItemFormPage: a checkbox toggling a conditionally-rendered stock quantity input (same pattern as RestaurantFormPage's 24/7 toggle), defaulting to true (unlimited) for new items, matching the DB column's own default

**Decisions made:**
- Chose an explicit isStockUnlimited flag over a separate clearStock signal flag for the same problem -- more self-documenting schema, and directly reuses the already-proven twentyFourSeven/opening-closing-time pattern rather than introducing a new kind of "clear this field" convention
- Confirmed and standardized on the actual existing frontend folder names (pages/restaurant-owner/, pages/delivery/) after a repeated mix-up in chat instructions -- no files were actually duplicated on disk, only import paths in recent messages were wrong

**Blockers/issues:**
- None remaining -- a real cross-cutting schema change (touching MenuItemService, its DTOs, and OrderService's tested Saga logic) was traced completely and correctly across every affected file before being called done

**Next session starts with:**
- Variants and addons for menu items (create/attach flow) -- deferred from the original menu CRUD scope
- Customer-side cart and checkout flow (add to cart, view/manage cart, place order) -- the natural next big feature now that menu management is complete

## Session 33 — 2026-09-11
**Worked on:**
- Backend: added the missing GET /api/restaurants/{restaurantId}/addons endpoint (repository method, service method, public controller route) so the frontend can list a restaurant's addon pool before attaching
- Backend: added full edit/delete for variants (PUT/DELETE /api/menu-items/{itemId}/variants/{variantId}) and edit/detach for addons (PUT /api/restaurants/{restaurantId}/addons/{addonId}, DELETE /api/menu-items/{itemId}/addons/{addonId}) -- deliberately scoped addon "delete" as detach-from-this-item-only, not delete-the-shared-addon-entirely, since addons are intentionally reused across menu items
- Found and fixed several real bugs during this pass: two variant endpoints were missing their variantId @PathVariable entirely and passing itemId into methods expecting the variant's own ID (compiled fine, would have silently failed at runtime); three separate hasRole() typos (RESTAURANT-OWNER with a hyphen, REATAURANT_OWNER misspelled) causing genuine, hard-to-spot 403s with no crash involved at all -- a different bug shape from the earlier "uncaught exception disguised as 403" pattern
- Frontend: built out full variant and addon management in MenuItemFormPage, split cleanly into two self-contained child components (VariantManager.jsx, AddonManager.jsx) each owning their own local form/edit state and reporting changes back to the parent via callback props (onVariantAdded/Updated/Deleted, onAddonAttached/Updated/Detached) -- parent only stores the resulting lists, never the intermediate form state
- Added inline edit/delete (detach for addons) to both managers using the array.map-replace-by-id pattern for in-place list updates after a successful edit, avoiding a full re-fetch
- Added price validation: menu items and variants must be > 0 (a free dish/variant isn't a meaningful real state); addons allowed to be >= 0 (free addons like "no onions" are a legitimate real case) -- deliberately different rules for structurally similar fields based on real-world meaning
- Verified full end-to-end: create/edit/delete variants, create/edit/detach addons, shared addon edits reflected correctly in both the attach-pool and any menu item currently using it, all price/stock validation rules behaving correctly per field

**Decisions made:**
- Addon "delete" scoped to detach-only for now; a true "delete this addon from the restaurant entirely" (which would cascade across every menu item using it) deferred as a separate, more dangerous action needing its own confirmation flow later
- Confirmed and applied context-dependent validation rules rather than one blanket rule per data type: stock quantity (0 valid, negative invalid), menu item/variant price (must be strictly positive), addon price (0 valid, negative invalid) -- same principle already established with is-flags, now extended to numeric validation

**Blockers/issues:**
- None remaining -- multiple real bugs (missing path variables, three separate role-string typos) found and fixed via careful review rather than guesswork

**Next session starts with:**
- Customer-side cart and checkout flow (add to cart with variant/addon selection, view/manage cart, place order) -- the natural next big feature now that restaurant and menu management (including variants/addons) is fully complete on both backend and frontend

## Session 34 — 2026-09-12
**Worked on:**
- Fixed RestaurantDetailPage's menu display: added proper rendering of variants and addons (previously hidden), fixed a duplicate-price-line bug, and resolved a real pricing-display ambiguity -- items with variants now show "From ₹[lowest variant price]" instead of a flat item.price that's never actually charged once a variant is selected (confirmed against CartService and OrderService: both already correctly use variant.getPrice() when present, falling back to menuItem.getPrice() only when there's no variant -- a pure display fix, no backend logic changed)
- Built cartService.js (addToCart, getCart, removeCartItem, clearCart)
- Built AddToCartControl.jsx: per-menu-item inline add-to-cart UI with variant selection (new RadioOption component, since variant groups need shared name/group behavior that Input/Checkbox aren't shaped for), addon selection (reused existing Checkbox component), a plain quantity stepper (deliberately not using shared Button, since it's a different kind of control -- small/secondary/no loading state), availability guard (shows "Currently unavailable" instead of the control), and a temporary "Added ✓" confirmation that reverts after 2 seconds via useEffect + setTimeout with a cleanup function (return () => clearTimeout(timer)) to avoid overlapping timers on rapid re-clicks
- Added an optional onClick prop to the shared Button component to support standalone action buttons outside a <form>, with no changes required to any existing usage (prop is undefined by default, harmless on native <button>)
- Verified full end-to-end: added a variant+multiple-addons item to cart, confirmed correct real rows in carts, cart_items, and cart_item_addons tables, matching selections exactly

**Decisions made:**
- Deliberately did NOT force quantity stepper buttons or radio button groups through existing shared components (Button, Input) where the structural shape didn't genuinely fit -- same principle already established with Select vs checkboxes: shared components are for genuinely reusable shapes, not forced generalization
- Confirmed useEffect's cleanup function (the function returned from an effect) as the correct pattern for anything scheduled with setTimeout/setInterval inside a component, to prevent overlapping/stale timers

**Blockers/issues:**
- None remaining

**Next session starts with:**
- Cart page: view all cart items with quantities/addons/line totals, remove items, running subtotal
- Checkout: select a saved address, choose payment method, place order via existing POST /api/orders
- Order confirmation and order history (GET /api/orders, GET /api/orders/{id})

## Session 35 — 2026-09-13
**Worked on:**
- Built CartPage.jsx: lists cart items (menu item name, variant name, addon names, quantity × unit price, line total), Remove per item, Clear Cart, subtotal, link to checkout; treats "no cart" and "empty cart" as the same friendly empty-state (backend throws IllegalArgumentException for a genuinely missing cart row, not a 200 with an empty list)
- Confirmed cart intentionally shows subtotal only (no tax/delivery) -- those are order-time business rules living in OrderService's config, not cart concerns; full breakdown will show on the upcoming checkout page instead
- Found and fixed a real bug: CartService.addToCart() never merged identical cart lines -- every add created a new row even when menu item, variant, and addon selections exactly matched an existing line. Fixed by comparing sorted addon-ID lists (order-independent) alongside menuItem/variant match, incrementing quantity on a true match instead of inserting a duplicate row. Known, accepted scope limit: specialInstructions is not part of the match, so differing notes still merge into the existing line's notes
- Found and fixed a second real bug: removeCartItem() only deleted the CartItem row, never the parent Cart when it became empty -- left a stale, empty cart pinned to the old restaurant, which then incorrectly blocked adding items from a different restaurant afterward (clearCart already handled this correctly; removeCartItem did not). Fixed by checking for remaining items post-delete and deleting the cart if none remain, wrapped in @Transactional
- Added restaurant-closed and stock-vs-quantity checks directly to addToCart (best-effort UX guard at add time; OrderService.placeOrder remains the real, authoritative enforcement point) -- explicitly scoped as not accounting for quantity already sitting in the cart when merging, a known minor gap rather than a full cart-level stock reservation system

**Decisions made:**
- Deliberately did not build cart-level stock reservation (locking stock the moment something's added to cart) -- real added complexity (reservation timeouts, releasing on abandoned carts) for marginal benefit at this project's scale; best-effort add-time check + hard order-placement enforcement is the standard, acceptable trade-off
- Confirmed the general principle from today's parent-cleanup bug: any code path that can empty a child collection needs to check whether its parent should also be cleaned up, not just the "obvious" path (clearCart had this already; removeCartItem was the gap)

**Blockers/issues:**
- None remaining -- two real, non-trivial CartService bugs found through actual testing and fixed correctly

**Next session starts with:**
- Checkout page: cart summary with accurate subtotal + tax + delivery + total preview (mirroring OrderService's calculation), saved-address selector, payment method selector, Place Order action against POST /api/orders
- Order confirmation and order history (GET /api/orders, GET /api/orders/{id})

## Session 36 — 2026-09-16
**Worked on:**
- Built orderService.js, CheckoutPage.jsx (cart summary, saved-address selector defaulting to the customer's default address, payment method selector, client-side subtotal+tax+delivery+total preview mirroring OrderService's calculation -- explicitly a display-only estimate using hardcoded constants matching the backend's current config defaults, known to drift if those config values change), and OrderConfirmationPage.jsx (uses array index as key, justified since OrderItemResponse has no id and the list is static post-placement)
- Debugged and fixed a genuine, non-trivial Hibernate bug spanning two levels: placing an order threw TransientPropertyValueException, first from CartItemAddon → CartItem, then (after a partial fix) from CartItem → Cart. Root cause: derived bulk-delete methods (deleteByCartId, deleteByIdCartItemId) execute raw SQL directly against the DB, bypassing Hibernate's persistence context -- entities loaded earlier in the same transaction (e.g. Step 1.5's pre-fetched addon map) remained "managed" in Hibernate's memory even after their DB rows were gone via cascade, causing a conflict on the next flush. Fixed by adding @Modifying(clearAutomatically = true) to both bulk-delete repository methods, forcing Hibernate to clear its persistence context after each bulk delete, and restoring explicit, correctly-ordered cleanup (addons → items → cart) in CartService.clearCart and both success paths of OrderService.placeOrder
- Verified full order placement end-to-end including the reconciliation path (payment-service's artificial test delay triggered the timeout branch, which correctly confirmed the order via status-check reconciliation rather than incorrectly compensating a successful payment) -- confirmed correct stock decrement, correct tax/delivery/total calculation, and correct order confirmation display
- Found a final real gap: an item at zero stock (not unlimited) still showed active Add to Cart controls, since AddToCartControl only checked isAvailable, never stock quantity -- fixed by treating stockQuantity === 0 (when not unlimited) as an equivalent "can't order this" state, labeled distinctly as "Out of stock" vs "Currently unavailable"

**Decisions made:**
- Confirmed cart shows subtotal only, no tax/delivery -- those are order-time business rules living in OrderService's config, not cart concerns; full breakdown correctly belongs on checkout instead, which was built this session
- Reinforced a general Hibernate/JPA principle from this session's core bug: when a DB-level cascade exists, bulk-delete repository methods that also touch those rows must be marked @Modifying(clearAutomatically = true), or previously-loaded entities in the same transaction can be left in a stale, conflicting state even though the underlying data is correct

**Blockers/issues:**
- None remaining -- one substantial, multi-layered Hibernate bug fully root-caused (not just patched at the first symptom) and fixed correctly, verified against both the normal and reconciliation payment paths

**Next session starts with:**
- Order history page for customers (GET /api/orders) linking to individual order details
- Restaurant-owner order management view (list orders for a restaurant, update status, cancel) -- backend already complete (getOrdersForRestaurant, updateOrderStatus, cancelOrder), frontend not yet built
- Revisit Kafka scope for Checkpoint 1 now that the full customer ordering flow (browse → cart → checkout → order) is complete end-to-end

## Session 37 — 2026-09-17
**Worked on:**
- Built OrdersPage.jsx (customer): lists all past orders (restaurant name, formatted date via toLocaleString, status, total), each linking to its existing OrderConfirmationPage; used a dynamic styles[`status-${status}`] lookup with a fallback class, set up for easy per-status coloring later without further JSX changes
- Built OrdersPage.jsx (restaurant-owner): lists a restaurant's orders with items/total/cancellation reason, and only shows the valid next-status action button(s) per order (mirroring OrderService's validateStatusTransition map, duplicated intentionally on the frontend -- a known, accepted sync-risk trade-off, same category as the tax-rate constants in checkout) plus a Cancel Order action (window.prompt for reason) for cancellable statuses
- Wired both into their respective route/nav structures (nested under /customer and /restaurant/:id)
- Found and fixed a real gap: cancelling an order never restored decremented stock, so an order that consumed a menu item's last unit left it permanently marked "Out of stock" even after cancellation. Fixed by adding the same stock-restoration loop already used in placeOrder's compensateFailedPayment, applied over the order's snapshotted OrderItems (not CartItems, since the cart no longer exists at cancellation time)
- Explicitly scoped and accepted a known limitation: stock is restored uniformly for any cancellable status (CONFIRMED/PREPARING/READY_FOR_PICKUP), not distinguishing "never started preparing" from "food already made and wasted" -- a more rigorous version would only restore from CONFIRMED, deferred as acceptable for current project scope
- Verified full flow end-to-end: order progression through valid statuses only, cancellation with refund call firing correctly, and stock correctly restored and reflected back as available on the customer-facing menu after a cancellation

**Decisions made:**
- Frontend order-status action buttons intentionally duplicate the backend's transition rules as a plain JS object (NEXT_STATUSES) rather than fetching them dynamically -- acceptable duplication for now, flagged as needing a matching update if the backend's transition rules ever change

**Blockers/issues:**
- None remaining -- one real, previously-unnoticed stock-restoration gap found through actual testing (not by inspection) and fixed correctly using existing, proven logic

**Next session starts with:**
- Decide file/image upload approach (local disk vs. free-tier cloud storage e.g. Cloudinary) before building Customer profilePicUrl and Restaurant logoUrl upload
- Still pending, no urgency: Kafka scope for Checkpoint 1; visual design pass now that core flows (auth, restaurant/menu management, cart, checkout, order lifecycle for both customer and owner) are functionally complete

## Session 38 — 2026-09-18
**Worked on:**
- Backend: added Cloudinary integration across both services -- CloudinaryConfig bean (cloud-name/api-key/api-secret from .env via application.yml) in user-service and restaurant-order-service, cloudinary-http44 SDK dependency
- Added four upload endpoints/service methods, each uploading to its own Cloudinary folder (quickbite/customer-profiles, quickbite/delivery-partner-profiles, quickbite/restaurant-logos, quickbite/menu-item-pictures): Customer profile picture, Delivery-partner profile picture, Restaurant-owner logo, MenuItem picture -- all update-only (not part of any Create request), consistent with the existing design decision that registration/creation forms stay minimal and picture upload is always a subsequent action once the entity exists
- Fixed a real bug during review: all three initial UserController upload endpoints were mapped to the identical path /me/profile-picture -- would have failed to start with a mapping conflict; corrected to distinct role-appropriate paths
- Frontend: built uploadService.js (one function per entity, each wrapping the file in FormData) and a single shared ImageUpload.jsx component (file picker, instant local preview via URL.createObjectURL, explicit Upload button, loading/error state) used identically across all four upload spots via an injected uploadFn prop and an onUploaded callback -- parent pages own the resulting URL state, the component owns only the picking/previewing/uploading mechanics
- Wired ImageUpload into all four relevant pages: Customer/Delivery-partner/Restaurant-owner ProfilePage.jsx and MenuItemFormPage.jsx (wrapped in an inline arrow function to pass menuItemId alongside the file)
- Verified full upload flow end-to-end for all four entities: preview shows instantly on file selection, real Cloudinary URL persists after upload and survives a page refresh

**Decisions made:**
- Confirmed picture upload stays update-only, never part of a Create flow, since a file can't travel in the same JSON body as other creation fields and the entity's real ID is required before any upload endpoint can be called -- two sequential requests either way, so no value in trying to combine them
- Deliberately did not build a one-to-many "multiple photos per menu item" feature -- current single imageUrl column per entity is sufficient for project scope; a separate images table is a clean, well-scoped future addition if ever needed, not a rework
- Scoped next map-related work as geocoding only (Nominatim, matching the existing free Leaflet+OSM architecture decision) to fill in missing latitude/longitude on Customer/Restaurant/Delivery-partner records -- actual map display (pins, routes) treated as a separate, later feature once coordinates exist

**Blockers/issues:**
- None remaining -- one real routing-conflict bug found and fixed before it could cause a startup failure

**Next session starts with:**
- Geocoding integration via Nominatim: convert typed addresses into stored latitude/longitude for Customer addresses first, then Restaurant and Delivery-partner
- Still pending: Kafka scope for Checkpoint 1; visual design pass

## Session 39 — 2026-09-21
**Worked on:**
- Designed the location flow around pin-drop (Swiggy/Zomato style): browser GPS button + area search + draggable Leaflet pin, with reverse geocoding filling city/pincode as editable suggestions. Fully free stack (Leaflet + OpenStreetMap tiles + Nominatim), no accounts or API keys needed
- Frontend foundation: config/map.js (tile URL, attribution, default center/zoom, VITE_ env overrides with fallbacks); MapPicker (controlled component: click-to-place, draggable marker, `focus` prop with optional zoom, `readOnly` mode, Vite-safe marker icon imports); geocodingService.js (searchPlaces/reverseGeocode, converts Nominatim's raw JSON into our own {lat, lng, displayName, city, pincode} shape); utils/geolocation.js (Promise wrapper with friendly messages for the 3 error codes); CurrentLocationButton (built on shared Button); LocationPicker (search on Enter/button only, GPS, map, three accuracy tiers, stale-response guard)
- Extended shared Input to forward extra props via ...rest (placeholder, onKeyDown, maxLength, inputMode)
- Wired LocationPicker into AddressesPage and RestaurantFormPage; delivery-partner ProfilePage gets a read-only map plus a "Use my current location" button (no manual pin moving)
- Also fixed in AddressesPage: Button used `loading` instead of `submitting`, null landmark broke the controlled input, resetForm didn't clear formError
- user-service: address create now requires valid coordinates and a 6-digit pincode; update validates whatever is sent (coordinates both-or-neither), with isBlank guards on required text fields; new PUT /me/delivery-partner/location (UpdateLocationRequest, @Valid, @PreAuthorize, role check in service); currentLat/currentLng added to DeliveryPartnerProfileResponse
- restaurant-order-service: new GeoValidator utility; latitude/longitude added to UpdateRestaurantRequest and RestaurantResponse (they were never returned before, so the edit form could not load a saved pin); same validation on create/update and isBlank guards on name/addressLine/city/pincode
- Verified end-to-end for customer addresses, restaurants, and delivery-partner location

**Decisions made:**
- Pin is the source of truth; city/pincode are editable suggestions. A pin is required to save an address or restaurant, and address_line stays one fully user-typed field
- Touched-fields rule: fields the user has edited are never overwritten by map suggestions. Tracked in a ref (not state) because the callback fires after an await. Edit mode starts with both fields marked touched
- Accuracy tiers: under 500 m trusted, 500 m to 5 km pinned with a warning, over 5 km only centers the map (no pin, no auto-fill). Delivery-partner location save refuses over 5 km too
- Nominatim is called from the browser for now, isolated in one wrapper file, so moving it behind a backend proxy later is a one-file change. Plain fetch, not axiosClient, so the JWT is never sent to a third party
- Search box is deliberately not a <form> (it sits inside parent forms) and searches on Enter/button, never per keystroke (Nominatim policy)
- Validation helpers are intentionally duplicated per service (UserService private methods, GeoValidator in restaurant-order-service), consistent with no cross-service class sharing
- Skipped the India Post pincode lookup: not fresher data, only confirms district/state
- Delivery partner: no location at registration (public endpoint, and live data goes stale). Read-only map + GPS button on the profile page instead; is_available toggle deferred to the actual delivery-service work
- First submission needs the Saga only, Kafka is not required. Remaining plan: 2 days design pass, 1 day documentation

**Blockers/issues:**
- Laptop geolocation was unreliable: one attempt returned an IP-based fix with ~100 km accuracy, others were within 10-50 m of the phone's location. Handled by the accuracy tiers above
- OSM address text was wrong for a newly developed area (pin correct, reverse geocode said "Sachin" and an old pincode). No free provider fixes this because they all use the same OSM data, so the text stays editable
- MapContainer reads `center` only on first render: solved with the separate `focus` prop, plus a key remount in AddressesPage (RestaurantFormPage doesn't need it because it renders only after loading)
- City text can differ from what customers filter by (browse uses an exact city match)

**Future scope (for documentation):**
- Distance-based restaurant browsing from saved coordinates (city text becomes display-only)
- Orders only store delivery_address_id, so delivery coordinates are not snapshotted at order time
- Delivery-partner live tracking (WebSocket, watchPosition) and Redis GEO matching; is_available toggle
- Public OSM tiles/Nominatim are for light use, so production would need a proxy with caching or a paid/self-hosted provider

**Next session starts with:**
- Design pass: rewrite tokens.css and the .module.css files (logic layer stays untouched), including a small shared Notice component for non-error hints
- Then documentation for the first submission

## Session 40 — 2026-09-22
**Worked on:**
- Full dark-navy + orange accent design pass across the entire frontend: tokens.css (surfaces, accent gradient, status colors), global.css, and every shared component (Input, Button, Select, Checkbox, RadioOption, ErrorMessage, new Notice component with info/warning/success variants and icons)
- Auth pages rebuilt as a single AuthLayout with Sign In/Register tabs and role pills (Customer/Restaurant/Delivery) as nested routes sharing one persistent frame via <Outlet />, so switching tabs no longer flickers or remounts the brand panel
- New shared AppShell (sticky top bar on desktop, bottom tab bar on mobile) replacing three near-duplicate layout files; CustomerLayout/RestaurantLayout/DeliveryLayout reduced to link config
- Redesigned every customer page: CustomerHome (restaurant cards with Cloudinary-resized images, skeleton loading, empty/error states), AddressesPage (card grid + map/form editor, touched-fields rule preserved), RestaurantDetailPage (hero banner, masonry-column menu grouped by category, veg-only filter, variant picker restyled as segmented pills via :has()), CartPage (added quantity +/- stepper backed by a new PUT /api/cart/items/{id} endpoint), CheckoutPage, OrderConfirmationPage (status-aware headline + progress tracker), OrdersPage (shared StatusBadge component), ProfilePage (all three roles: sidebar with avatar/logo, name, role tag, quick nav, and the actual form on the right)
- Redesigned restaurant-owner pages: RestaurantDashboard, MenuPage, MenuItemFormPage (sticky item-summary sidebar in edit mode, live-updating as the form is typed), VariantManager + AddonManager (shared ItemOptionManager.module.css), RestaurantFormPage (map/photo/details/hours cards, success notice added on save instead of silent redirect), restaurant-owner OrdersPage (StatusBadge, per-card action state)
- Delivery ProfilePage: read-only MapPicker mode added (no drag/click) for showing last-known location; sidebar/nav pattern matches other two roles
- Cloudinary image support wired into UI: cloudinaryResize() helper (f_auto,q_auto,w_) used on restaurant cards, menu items, hero banners; restaurant cover photo upload (new backend image_url column + uploadRestaurantPicture, separate from the existing owner logo which stays on the profile)

**Decisions made:**
- Restaurant cover photo (per-branch) kept separate from the owner's logo (per-account, shared across branches) — different concerns, both kept
- Cart quantity change is a real PUT endpoint reusing addToCart's stock-check pattern against the new absolute quantity, not a client-side remove+re-add — correct pattern for a portfolio project, and it was a small addition
- RestaurantFormPage's Save Changes now shows a success notice and stays on the page in edit mode (was silently redirecting with zero feedback); create mode still redirects since there's nothing further to do until editing
- ImageUpload given a variant prop ('inline' | 'stacked') instead of forking the component, reused across profile sidebars and inline form uploads

**Blockers/issues (all resolved):**
- Two real cross-module CSS bugs found and fixed: (1) AddToCartControl referenced RadioOption's .variantPill class through its own `styles` object instead of importing RadioOption.module.css directly — CSS Modules scope classes per-file, so this silently resolved to undefined with no error; (2) an early attempt to pass a raw "inline" string as className relied on a compound selector CSS Modules hashes both halves of, so it never matched — fixed by passing a real boolean/variant prop through the component's own styles object instead of a bare string
- Leaflet map inside LocationPicker caused page-level horizontal scroll on mobile-only, single-column layouts (RestaurantFormPage) — fixed with explicit max-width: 100% on the map container plus overflow-x: hidden on the page wrapper as a defensive backstop
- CSS Modules masonry-column layout (column-count) adopted for the menu list to fix uneven card heights when items have differing numbers of variants/add-ons — correctly identified as normal content-driven height difference, not a layout bug, once isolated per category section

**Next session starts with:**
- Begin submission documentation (separate chat) — architecture, design decisions, known limitations/future scope list (Kafka, distance-based browsing, delivery live tracking, owner-logo-on-cards via events)
- First submission checkpoint: Saga + core services + this design pass is the scope; Kafka explicitly not required

## Session 41 — 2026-10-01 to 2026-10-05 — Kafka event backbone
**Worked on:**
- Docker: added Kafka (apache/kafka:3.8.0, KRaft mode, no Zookeeper) and Kafka UI (provectuslabs/kafka-ui) to docker-compose.yml, with dual listeners (PLAINTEXT internal on 9092, PLAINTEXT_HOST external on 9094) so both Docker-internal services and the host-run Spring Boot app can reach the broker
- Designed event schema: single topic per domain (order-events, payment-events), each message keyed by orderId so Kafka's per-partition ordering guarantee keeps every event for one order in order, even across producers/services. Events are lean "something happened" signals (eventType discriminator + ids + status), not full snapshots — consumers needing detail call the existing REST APIs
- restaurant-order-service (Java/Spring Kafka): OrderEventPublisher (try/catch-wrapped — a Kafka outage can never fail a real order), publishing ORDER_CONFIRMED / PAYMENT_FAILED / STATUS_CHANGED / ORDER_CANCELLED from OrderService's existing Saga transition points, including on the reconciliation-success path. Custom ObjectMapper with JavaTimeModule so Instant serializes as ISO-8601, not epoch-seconds. OrderEventListener (@KafkaListener) consumes order-events, logging each event; custom ConsumerFactory/KafkaListenerContainerFactory beans (needed because a custom ProducerFactory bean suppresses full auto-configuration) wrap JsonDeserializer in ErrorHandlingDeserializer so one bad message can't kill the whole consumer thread
- payment-service (Node/kafkajs): mirrored producer (lazy-connect, same try/catch safety rule) publishing PAYMENT_CHARGED / PAYMENT_FAILED / REFUND_SUCCEEDED / REFUND_FAILED from createPayment and refundPayment, including the previously-silent refund-failure path that only ever logged to a server console before

**Decisions made:**
- One topic per domain, not one topic per event type — correct choice for an ordered lifecycle where a single consumer often needs every stage for one order in sequence
- Kafka failures are logged, never allowed to fail the HTTP response — verified deliberately by stopping the Kafka container mid-order and confirming checkout still succeeds normally
- ADD_TYPE_INFO_HEADERS left off (polyglot stream — a Java class name in headers is meaningless to the Node consumer); Java consumer instead told its target type explicitly via JsonDeserializer.VALUE_DEFAULT_TYPE
- Deprecated Spring Kafka JsonSerializer/JsonDeserializer kept as-is (no complete replacement exists yet in this Spring Boot/Spring Kafka version pairing); suppressed locally, documented as a known future migration rather than chased mid-project

**Blockers/issues (all resolved, each a real bug found via actual testing, not assumed):**
- Docker Compose YAML indentation bug: the new kafka service block landed under the top-level volumes: section by mistake, read error message pointed straight at it
- Port 9094 was only configured inside the container's listener config, never actually published in docker-compose.yml's ports: list — container healthy the whole time, host just couldn't reach it; classic case of the error symptom (endless reconnect loop) living one layer away from the real cause
- jackson-datatype-jsr310 missing — Instant serialization failed with a clear named exception once Jackson actually tried; separately, after adding JavaTimeModule, the module's default behavior (timestamp, not ISO string) needed an explicit disable
- @KafkaListener had zero effect with no error at all until @EnableKafka was added — then a precise NoSuchBeanDefinitionException for kafkaListenerContainerFactory revealed the real second half of the problem: the custom producer config had suppressed Spring Boot's consumer auto-configuration too
- Generic type mismatch (JsonDeserializer<Object> vs the ConsumerFactory<String, OrderEvent> return type) — real compiler error, fixed by constructing JsonDeserializer with the explicit OrderEvent.class target type
- OrderEvent had no no-args/all-args constructor — Jackson could serialize it (via @Builder-generated fields) but not deserialize it; every historical test message was stuck retrying forever on the same offset until @NoArgsConstructor + @AllArgsConstructor were added
- Net effect of the last two: 18+ offsets of permanently-failing historical messages on first successful consumer startup, which the fix then let drain cleanly with no replay of already-processed events after a restart (confirmed deliberately)

**Next session starts with (new chat):**
- delivery-matching-service (Node.js + Redis GEO) — new standalone service, first real consumer of order-events (filtered on ORDER_CONFIRMED), replacing the logging-only OrderEventListener's role as "the interesting consumer"
- Then live tracking/notifications (WebSockets), then containerizing + deploying to a free tier

## Session 42 — 2026-10-10 — delivery-matching-service
**Worked on:**
- Added Redis (redis:7-alpine, no volume) to docker-compose.yml; learned Redis GEO by hand in redis-cli (GEOADD / GEOSEARCH, longitude-first ordering)
- Scaffolded delivery-matching-service (Node + Express, port 8084, src/ layout) mirroring payment-service, with reusable foundations: env.js that fails fast on missing required vars, AppError hierarchy (ValidationError/NotFound/Unauthorized/Forbidden carrying statusCode) so errorHandler needs no per-error branching, authenticate + requireRole(...) middleware factory, withRetry utility, one shared Kafka client and a topic-parameterised producer
- Built locationService as the only file touching Redis GEO: reportLocation, claimPartner, markFree, goOffline, findNearest. Redis GEO members cannot expire individually, so each ping also sets a 30s heartbeat key and findNearest drops and lazily removes partners without one
- Busy handling: separate busy flag (2h self-healing TTL) so a busy partner who keeps pinging refreshes the heartbeat but never re-enters the pool; claimPartner uses SET NX so two simultaneous orders cannot claim the same partner
- Partner endpoints POST /api/delivery/location and /offline behind authenticate + requireRole('DELIVERY_PARTNER'); partner id taken from the verified JWT, never the body
- Kafka consumer (own consumer group, fromBeginning=false, per-message try/catch) filters ORDER_CONFIRMED, fetches restaurant coordinates from restaurant-order-service (3s timeout, retries for transient failures only), finds the nearest partner and publishes DELIVERY_ASSIGNED or NO_PARTNER_AVAILABLE to a new delivery-events topic keyed by orderId
- Idempotent matching: assignment stored per order for 24h, redelivered events are skipped
- Verified end to end: nearest-first search, heartbeat expiry and cleanup, busy partner excluded while still pinging, 400/401 paths, order -> DELIVERY_ASSIGNED at 0.48 km, NO_PARTNER_AVAILABLE with no partner online, both events seen in Kafka UI

**Decisions made:**
- Events stay lean: ORDER_CONFIRMED carries restaurantId only; the matching service looks up coordinates over REST (retry + timeout) rather than snapshotting them into the event
- Partner location and availability live in Redis only (ephemeral); Postgres current_lat/lng stays as display-only "last known location". Profile-page location save does NOT make a partner matchable, a "Go online" action pinging the delivery service is needed
- fromBeginning=false for this consumer because it acts on events; replaying historical test orders would assign partners to dead orders
- Errors carry a statusCode instead of name-string checks; internalAuth middleware deliberately not built yet since nothing is called service-to-service here

**Blockers/issues:**
- restaurant-order-service failed to start with NoClassDefFoundError: UpdateOrderStatusRequest (not a port conflict): stale target/ output, "Nothing to compile - all classes are up to date"; fixed with mvnw clean
- First matching attempt returned 0 candidates because the partner's 30s heartbeat expired before the manual order; second attempt failed because the ping loop ran in a new terminal where $token was empty (PowerShell variables do not persist across terminals), so every ping got 401. Fixed by login + token check + loop in one window
- Harmless: kafkajs partitioner warning and TimeoutNegativeWarning on Node 24

**Known limitations / future scope:**
- No retry when no partner is available; no dead-letter topic; PENDING (unverified) partners can go online
- Nothing calls markFree on DELIVERED, so a partner stays busy until the 2h TTL
- restaurant-order-service does not consume delivery-events, so orders.delivery_partner_id stays null
- Lazy cleanup only removes stale partners that a search happens to find

**Next session starts with:**
- markFree on DELIVERED/CANCELLED: delivery-service consumes order-events STATUS_CHANGED/ORDER_CANCELLED to release the partner
- restaurant-order-service consumes delivery-events to store delivery_partner_id on the order
- Retry for NO_PARTNER_AVAILABLE, then delivery-partner "Go online" frontend and WebSocket live tracking

## Session 43 — 2026-10-13 — Matching safety tests, event routing, partner release
**Worked on:**
- scripts/matching-safety-test.js: calls matchOrder directly with Promise.all to force a real race. Two orders saw the same candidate before either claimed; SET NX let exactly one win. Replaying an assigned order is skipped via the per-order assignment key
- Refactored the delivery consumer to route events through an eventType -> handler map (ORDER_CONFIRMED, STATUS_CHANGED, ORDER_CANCELLED); separated JSON-parse errors from handler errors. Verified with one order: ORDER_CONFIRMED still reaches matchOrder, status change and cancellation reason arrive
- Partner release code: busy flag now stores the owning orderId; releasePartner uses a Lua compare-and-delete so only the order that claimed the partner can free them; DELIVERED and CANCELLED events release the assigned partner
- Verified by script (TEST 3): wrong order cannot release, owner releases once, second release is a no-op
- Removed an accidentally committed scratch.js and added it to .gitignore

**Decisions made:**
- Test matchOrder directly instead of racing real orders through the frontend: deterministic and repeatable
- Store the order id in the busy flag and release atomically in Lua rather than GET-then-DEL: avoids the check-then-act race already fixed with SET NX
- Keep the assignment key after release as the idempotency record
- Released partner re-enters the pool on their next ping, since the service does not know their position

**Blockers/issues:**
- Stale partner left in partners:available from an earlier test (lazy cleanup only removes entries a search touches); removed manually with ZREM
- Real-flow release was NOT verified this session (no ping loop running, so manual orders got 0 candidates); verified in Session 44

**Known limitations:**
- Orders with NO_PARTNER_AVAILABLE are stranded; nothing retries yet
- Released partners rejoin the pool on the next ping (up to about 10s)

**Next session starts with:**
- Real-flow release check, then restaurant-order-service consuming delivery-events to store delivery_partner_id


## Session 44 — 2026-10-14 — Partner release verified, delivery_partner_id stored on orders
**Worked on:**
- Real-flow release verified with a ping loop acting as the partner app: order assigned (busy flag held the orderId), cancel released the partner and a second order through DELIVERED released it again; partner returned to partners:available on the next ping both times
- restaurant-order-service now consumes delivery-events: new DeliveryEvent DTO (ignoreUnknown fields), DeliveryEventListener with its own container factory and consumer group, OrderService.assignDeliveryPartner (idempotent, ignores unknown or cancelled/payment-failed orders), deliveryPartnerId added to OrderResponse and its mapper
- Extracted the shared Kafka consumer recipe in KafkaConsumerConfig into generic buildConsumerFactory / buildContainerFactory helpers so a new event type is a two-bean addition
- Verified: DELIVERY_ASSIGNED stored delivery_partner_id (DB query and GET /api/orders/{id}); NO_PARTNER_AVAILABLE logged with the order's partner left null

**Decisions made:**
- Separate event class and consumer group per topic instead of one generic listener: delivery events have a different shape from order events and independent offsets
- Order-service only acts on DELIVERY_ASSIGNED for now; NO_PARTNER_AVAILABLE is only logged until a retry policy exists
- deliveryPartnerId stays on cancelled orders as history

**Blockers/issues:**
- First API test returned no partner: deliveryPartnerId was missing from the OrderResponse mapper; the test caught it, fixed
- Manual ping loop first ran without a token in a new terminal (PowerShell variables do not persist), reinforced the login + token-check + loop in one window pattern

**Known limitations / future scope:**
- Duplicate-event (idempotency) and unknown-order paths of assignDeliveryPartner are implemented but NOT yet verified via Kafka UI
- Stranded order 2ac63fab (NO_PARTNER_AVAILABLE) is not retried
- If DELIVERY_ASSIGNED were ever consumed before the order transaction commits, the assignment would be dropped with an "unknown order" warning (it arrived about 0.2s after confirmation here and worked)
- Frontend does not show the assigned partner yet; no "Go online" button for partners

**Next session starts with:**
- Run the two unverified tests: in Kafka UI (topic delivery-events, Produce Message) send a duplicate DELIVERY_ASSIGNED for an assigned order (expect no second "Assigned" line) and one for a random UUID (expect an "unknown order" warning)
- Retry for NO_PARTNER_AVAILABLE orders
- Show the assigned partner on the customer order page; delivery-partner "Go online" button; then WebSocket live tracking

## Session 45 — 2026-10-15 — Retry queue for stranded orders, give-up after max attempts
**Worked on:**
- Ran the two tests left open from Session 44 via Kafka UI: a duplicate DELIVERY_ASSIGNED for an already-assigned order produced no second "Assigned" line or update (idempotent); an assignment for an unknown order logged a WARN and was ignored without an exception
- Retry queue in delivery-matching-service: Redis sorted set delivery:retry (member = orderId, score = due time in epoch ms) plus a hash for the restaurantId; retryWorker ticks every 5s and takes due orders with ZREM as the atomic claim (only one worker can win an order)
- matchOrder publishes NO_PARTNER_AVAILABLE once on the first failed search; retries run internally and publish nothing; a successful retry assigns normally and clears the queue entry; cancelling an order removes it from the queue
- Max attempts: a Redis hash counter (HINCRBY, atomic, survives restarts) counts failed searches; after 6 the order is removed from the queue and NO_PARTNER_FOUND is published with the attempt count
- Verified: stranded order retried about every 15-20s; when the partner's current order was cancelled the partner was released and the next retry tick assigned a waiting order, and order-service stored its delivery_partner_id (the order stranded since Session 44); a waiting order cancelled by the restaurant stopped retrying and left an empty queue; Kafka UI showed one NO_PARTNER_AVAILABLE per order (not per retry); a fresh order gave up after 6 attempts (about 95s) with one NO_PARTNER_FOUND (attempts: 6) and empty delivery:retry and delivery:retry:attempts

**Decisions made:**
- Redis sorted set as the retry queue instead of setTimeout (lost on restart) or a Kafka delay topic (no native delayed delivery): survives restarts and fits the state the service already keeps in Redis
- Two distinct events: NO_PARTNER_AVAILABLE ("nobody right now, still trying") and NO_PARTNER_FOUND ("gave up"), so consumers can react differently
- Attempt counter lives in Redis, not memory, so a restart cannot reset it and let an order retry past the limit
- restaurantId stored in a hash rather than packed into the sorted-set member, so removal on cancel needs only the orderId
- Retry delay (15s) and max attempts (6) are short test values in env.js; production would use minutes

**Blockers/issues:**
- Retry worker logged "due is not iterable" on every tick: claimDue did not return its array. The worker's outer try/catch kept the service alive and the error repeated every 5s; fixed after comparing with the reference version
- ECONNRESET errors from Redis and Kafka at startup while Docker was still settling; both clients reconnected on their own
- Consumer group rejoin takes about 25s after each nodemon restart (old member session timeout); graceful consumer.disconnect() on shutdown not implemented

**Known limitations / future scope:**
- Nothing reacts to NO_PARTNER_FOUND yet: the order stays CONFIRMED with no partner (order 57b33513 is currently in this state)
- claimDue removes an order from the queue before processing it, so a crash in that window loses the retry (at-most-once)
- No fairness: when a partner frees up, whichever waiting order's retry tick fires first wins, not necessarily the oldest
- Receipt of NO_PARTNER_FOUND by order-service was not checked in its console

**Next session starts with:**
- Order-service reacts to NO_PARTNER_FOUND: auto-cancel the order with a reason like "No delivery partner available" and reuse the existing cancel and refund path (minimum version: add the listener branch and cancel the order status only)
- Then show the assigned partner on the customer order page, a delivery-partner "Go online" button, and WebSocket live tracking


## Session 46 — 16–18 Oct 2026: Delivery retry/give-up, cancel hardening, Kafka outage testing

### Goal
Make the delivery flow safe to demo: orders with no nearby partner retry then give up, cancellation is race-safe, and no HTTP request waits on Kafka for long.

### What was built / changed
- delivery-matching-service: Redis retry queue (sorted set + atomic attempt counter, survives restarts), retry worker, give-up after 6 attempts publishing NO_PARTNER_FOUND, cancel removes the order from the queue and releases the partner. Kafka publishing is fire-and-forget and state is saved before events are published.
- payment-service: Kafka publisher made non-blocking (one shared connect promise, send errors logged in the background, HTTP never waits); removed the internal-key console logs; the artificial slow-payment delay now runs only behind SIMULATE_SLOW_PAYMENT (checkout ~10 s -> ~0.2 s).
- restaurant-order-service: consumes delivery-events and stores delivery_partner_id; cancelOrder split into a @Transactional owner entry point plus private applyCancellation (ready for a system auto-cancel); the cancel path loads the order with a PESSIMISTIC_WRITE lock (findWithLockById); producer max.block.ms=5000 set in KafkaProducerConfig; show-sql and Security DEBUG logging turned off.

### Bugs found by testing, and fixes
- Double cancel (two simultaneous requests) both succeeded: two refund calls, two ORDER_CANCELLED events, stock restored via a lost update. Fixed with a row lock; the second request now gets 409.
- A long Kafka freeze made the order-service producer block HTTP threads for ~60 s (cold-producer cancel measured 61 s). The producer is built in KafkaProducerConfig, so the yml setting was ignored; setting max.block.ms=5000 there brought it to ~6 s.
- Payment refund used to hang while Kafka was down because the HTTP handler awaited the publish; now fire-and-forget.

### Verified
- Cancel/refund/stock restore/partner release; cancel before assignment and while waiting; missed ORDER_CANCELLED replayed after a delivery-service restart; retry queue resumes after restart; give-up emits one NO_PARTNER_FOUND.
- Kafka container frozen (warm producer): checkout, cancel and refund return in under a second, retries keep running, services recover without a restart.
- Cold-producer cancel with the broker frozen: 61 s before the fix, 6.1 s after.
- Edge cases: customer token on cancel 403; non-owner 400 with status unchanged; skipped or backwards transitions 409; invalid status 400; unknown order 400; stock unchanged on every rejected call; concurrent double cancel gives one success and one 409 with one refund and one event.

### Known limitations
- Kafka publishing is best-effort (no transactional outbox): a short outage only delays events, a long one drops them (observed on one order), and a send that fails after the 5 s bound is dropped. Events are also published inside the DB transaction, before commit.
- Delivery events can be duplicated (kafkajs retries produced six NO_PARTNER_FOUND copies during a freeze) and stale (a late ORDER_CANCELLED lets a cancelled order retry and give up), so consumers must be idempotent.
- NO_PARTNER_FOUND is only logged: orders stay CONFIRMED with no partner until auto-cancel is built.
- Refund failure is logged only (no retry job); the refund call runs while the row lock is held.
- updateOrderStatus and assignDeliveryPartner do not take the row lock yet.
- Docker-on-Windows shows periodic "bootstrap broker disconnected" warnings; no Kafka volume (topics reset on container recreate).

### Next
Lock updateOrderStatus and assignDeliveryPartner, then build auto-cancel on NO_PARTNER_FOUND in DeliveryEventListener (skip unless status is CONFIRMED, use the locked load and applyCancellation).

### Interview line
"I tested failure modes by freezing the Kafka container. That exposed a 60-second producer block and a double-cancel race, which I fixed with max.block.ms and a pessimistic row lock, and I documented the outbox as the production fix."

## Session 47 — 18–19 Oct 2026: Auto-cancel when no partner is found, extra row locks, error-response checks

### Goal
Finish the delivery flow end to end: when the delivery service gives up (NO_PARTNER_FOUND), the order is cancelled, refunded and restocked automatically, safely against duplicate, late and concurrent events.

### What was built / changed
- restaurant-order-service: new OrderService.cancelForNoPartner(orderId): loads the order with a row lock, ignores unknown orders, skips unless the status is CONFIRMED, then reuses applyCancellation (refund, stock restore, ORDER_CANCELLED event) with the reason "No delivery partner available".
- DeliveryEventListener routes NO_PARTNER_FOUND to it; DELIVERY_ASSIGNED is unchanged.
- updateOrderStatus is now @Transactional and, like assignDeliveryPartner, loads the order with findWithLockById, so a status change cannot overwrite a concurrent cancel.
- GlobalExceptionHandler: malformed or unreadable request bodies return 400 with a fixed message (no parser internals leaked).

### Verified
- No partner online: after the 6th attempt (~95 s) the order is CANCELLED with the reason shown in the UI, one refund, stock unchanged.
- Partner appears before the give-up: order stays CONFIRMED with the partner assigned, no cancel.
- Duplicate NO_PARTNER_FOUND replayed from Kafka UI: skipped ("is CANCELLED, not auto-cancelling"), no second refund.
- Owner moved the order to PREPARING before the give-up: not auto-cancelled.
- Owner cancel at ~96 s (after 5 of 6 attempts): owner won, no NO_PARTNER_FOUND, one ORDER_CANCELLED event.
- Regression: partner assignment and the full status flow to DELIVERED with the new locks; partner released on delivery.
- Error responses: wrong owner, blank reason, invalid status and unknown order each return their message; malformed JSON returns the fixed message.

### Correction to Session 46
The Session 46 log said 400 responses have an empty body. That was my PowerShell test helper hiding JSON error bodies; a raw curl check showed {"error": ...}. The line is removed.

### Known limitations
- An order the owner already moved to PREPARING is left alone when no partner is found (no cancel, no alert); it needs a manual or alert path later.
- NO_PARTNER_FOUND can be duplicated or delayed (kafkajs producer is not idempotent); the CONFIRMED guard makes the consumer safe.
- A true same-millisecond collision between an owner cancel and the auto-cancel was not directly observed; covered by the shared row lock (Session 46 double-cancel test) plus the CONFIRMED guard.
- "Order not found" returns 400 (IllegalArgumentException); a proper 404 needs a ResourceNotFoundException.
- Error shapes differ: {"error": ...} for most, a field map for validation, plain text for 409.
- Kafka publishing is still best-effort with no transactional outbox, and refund failure is only logged.

### Next
Delivery-partner frontend (online toggle, location pings, assigned order), partner-driven pickup/delivered status, then live tracking.

### Interview line
"I made the auto-cancel safe against duplicate and late events by locking the order row and only cancelling orders still in CONFIRMED, and I checked it by replaying events and racing it against manual cancels."


## Session 48 — 19–20 Oct 2026: Restaurant accept/reject, matching on acceptance, response timeout

### Goal
Make the order lifecycle realistic: the restaurant must accept or reject a paid order within 120 s, delivery matching starts only after acceptance, and preparing can start only once a delivery partner is assigned.

### What was built / changed
- restaurant-order-service: new ACCEPTED status (enum, transition map CONFIRMED -> ACCEPTED -> PREPARING). The orders.status CHECK constraint was widened to allow ACCEPTED: applied by hand to the dev database and recorded in the schema file (there is no migration tool).
- acceptOrder (row lock, ownership check, transition check, publishes ORDER_ACCEPTED) and rejectOrder (only from CONFIRMED, reason prefixed 'Rejected by restaurant: ', reuses applyCancellation for refund and stock restore).
- Refund condition now covers CONFIRMED, ACCEPTED and PREPARING (the unreachable READY_FOR_PICKUP was dropped).
- Closed a loophole: the generic status endpoint could cancel an order without refund, stock restore or ORDER_CANCELLED event; it can no longer set ACCEPTED or CANCELLED.
- PREPARING is blocked (409) until a delivery partner is assigned; cancelForNoPartner now guards on ACCEPTED.
- Restaurant response timeout: OrderTimeoutJob (@Scheduled every 10 s) cancels CONFIRMED orders older than order.accept-timeout-seconds (ORDER_ACCEPT_TIME, default 120) through cancelUnansweredOrder, which re-checks status under the row lock; reason 'Restaurant did not respond in time'.
- delivery-matching-service: the event handler now reacts to ORDER_ACCEPTED instead of ORDER_CONFIRMED.
- Infra: the Kafka external advertised listener in docker-compose.yml changed from localhost to 127.0.0.1 (suspected cause of the periodic ECONNRESET: localhost resolves to IPv6 first on Windows).

### Local setup note
The Node services (payment, delivery) need KAFKA_BROKER=127.0.0.1:9094 in their local .env files. The .env files are not committed, so this must be set by hand on a new machine.

### Verified
- Reject: CANCELLED with the reason and a refund, and matching never starts.
- Accept starts matching: partner assigned about 1.5 s later; no matching activity while the order waits for the restaurant.
- PREPARING blocked without a partner; allowed once one is assigned.
- No partner after accept: auto-cancel about 97 s later from ACCEPTED, one refund.
- Ignored order: auto-cancelled 126-130 s after placement with a refund; accepted-in-time orders are untouched; a late accept gets 409 (CANCELLED to ACCEPTED).
- Cancel from ACCEPTED refunds; double accept 409; wrong owner 400; generic status endpoint rejects ACCEPTED and CANCELLED.
- Full happy path through the API to DELIVERED, partner released.
- The first sweep cleaned up stuck CONFIRMED test orders from earlier sessions.

### Known limitations
- The owner UI has no Accept or Reject buttons yet, so orders placed through the website are auto-cancelled after 120 s until the frontend is updated.
- ACCEPTED orders have no timeout: if the restaurant accepts and never starts preparing, the partner stays reserved (up to the 2 h busy TTL) and the customer waits.
- The 120 s window runs from placement, not from payment confirmation.
- Assignment is still direct (no rider accept or decline), and the owner still moves orders to OUT_FOR_DELIVERY and DELIVERED through the API.
- The sweep polls every 10 s: safe with several instances (lock plus status guard) but not tuned (no SKIP LOCKED or index).
- Refunds are 100% for owner and system cancels; the customer cancel with a partial-refund policy is deferred (online payments only; a cancelled COD payment is still marked REFUNDED).
- Kafka publishing is best-effort. The 127.0.0.1 change is applied but not yet confirmed over a long idle run, and the Kafka container has no volume (recreating it resets topics).
- Schema changes are applied by hand, so the ACCEPTED constraint must be applied to any existing database.

### Next
Confirm the Kafka change with a 5-minute idle run, owner UI Accept and Reject buttons with status labels, then Session 49: sequential rider offers (about 40 s each, up to 4 riders) and partner-driven pickup and delivered.

### Interview line
"I modelled the order lifecycle as a state machine with actors and timeouts: the restaurant has 120 seconds to accept, matching starts only after acceptance, and every automatic cancellation takes a row lock and re-checks state, so duplicate, late and concurrent events are harmless."

## Session 49 — 21–23 Oct 2026: Accept/reject UI, shared order status helper, Kafka verification

### Goal
Make the accept/reject lifecycle usable from the website, and confirm the Kafka connection fix from Session 48 really holds.

### What was built / changed
- quickbite-frontend: new src/utils/orderStatus.js is the single source for status labels (owner and customer wording), badge tones and the actions an owner may take next. StatusBadge reads it (new role prop). orderService gains acceptOrder, rejectOrder and runOwnerAction (one mapping from action key to API call).
- Owner orders page: Accept and Reject on new orders, Start preparing disabled until a delivery partner is assigned (with a 'Finding a delivery partner...' line), one handleAction replaces two handlers, refreshes every 10 s and resyncs after an error.
- Customer order page: new Accepted step, waiting and accepted headlines, refreshes every 10 s; the list badges pick up the new customer labels automatically.
- Button now forwards a disabled prop (it was ignored before; the default keeps every other caller unchanged).
- payment-service: the MongoDB connection retries 5 times (5 s server selection timeout, 3 s between attempts) before exiting, instead of crashing on the first failure.
- Kafka: verification only, no code change.

### Bugs found by testing, and fixes
- After cancel or reject, the owner card briefly showed the old buttons. window.prompt freezes the page, so the queued 10 s refresh fired as the action started, and a stale list response overwrote the new card. Fixed with a latest-request-wins counter: stale refresh results are ignored and a finished action invalidates in-flight refreshes.
- Start preparing was clickable with no partner assigned because Button ignored disabled (the server still rejected it with a clear 409). Fixed in Button.
- Correction to Session 48: the Kafka container does have a volume (kafka-data). A force-recreate kept 3 of 4 topics; payment-events was missing, likely an unclean stop, and it is auto-created again on the next payment event.

### Verified
- Kafka (127.0.0.1 listener): broker reachable; all three consumer groups connected with lag 0 after a real order flow; two idle runs of 10+ minutes with no ECONNRESET, Connection error or timed out in either Node service (previously every ~30 s); payment-events topic auto-created on its first publish.
- Mongo retry: with the container stopped, 3 failed attempts, then it connected once the container started.
- Browser flows (owner and customer): a new order shows Accept and Reject within 10 s; accept shows the partner being found, then assigned, and enables Start preparing; the full flow to Delivered with the progress bar following; reject and cancel reasons appear on both sides; an ignored order is cancelled after 2 minutes; no partner leads to a cancel after about 90 s; clicking a stale button shows a clear 409 message and the card resyncs; Start preparing is disabled until a partner is assigned.

### Known limitations
- Polling (10 s) instead of push: updates can lag by up to 10 s, and every refresh downloads the full order list. Plan: a notification service that consumes the Kafka events and pushes a WebSocket nudge, the page refetches from REST, and a slow poll stays as a safety net.
- Events are published before the database commit, so a refetch triggered by a push could briefly see old state (publish after commit planned with the notification service).
- The 2-minute accept text in the UI is hardcoded (the backend value is ORDER_ACCEPT_TIME).
- Reject and cancel reasons use window.prompt; a reusable dialog is a later task.
- The owner still marks out for delivery and delivered until the partner app exists.
- ACCEPTED orders have no prepare timeout: the partner can stay reserved up to 2 h if the restaurant never starts.
- The Kafka container uses Docker's default 10 s stop grace period; stop_grace_period is suggested.
- Earlier limitations from Sessions 46-48 still apply (best-effort Kafka without an outbox, direct partner assignment, refund policy deferred).

### Next
Session 50: rider offers in delivery-matching-service (sequential offers of about 40 s each, up to 4 riders, total wait under about 300 s), tested through the API. Then the partner UI with partner-driven pickup and delivered, then the notification service.

### Interview line
"When the UI showed stale buttons after a cancel, I traced it to a polling response racing the action, because window.prompt queues the refresh tick, and fixed it with a latest-request-wins guard rather than just refreshing more often."

## Session 50 — 24 Oct 2026: Sequential rider offers (accept, decline, timeout) in delivery-matching-service

### Goal
Replace direct partner assignment with rider offers: the nearest rider gets an offer for 40 s, then the next one, up to 4 riders, with a total wait well under 300 s, tested through the API before any UI.

### What was built / changed
- offerStore.js (new): one Redis hash per offer (partnerId, distanceKm, restaurantId, expiresAt), an expiry sorted set, and a per-order set of riders already offered. createOffer uses HSETNX so an order can only ever have one offer. takeOffer is a Lua script that reads and deletes the offer in one step, so accept, decline, timeout and cancel race safely and exactly one of them wins.
- matchingService: matchOrder now creates an offer instead of assigning. It skips cancelled, assigned and in-flight orders, filters out riders already offered, gives up after 4 offers, and reserves the rider with the existing claimPartner. New acceptOffer (sets the assignment and publishes DELIVERY_ASSIGNED), declineOffer, expireOffer and getCurrentOffer. A cancel also removes the live offer and releases the reserved rider. The give-up and retry logic was extracted into helpers so the no-candidate path and the 4-offers path share one implementation.
- offerWorker.js (new): every 2 s it claims due offers and expires them, started next to the retry worker in app.js (same pattern as the retry queue, so offers survive in Redis instead of living in setTimeout).
- Rider API: GET /api/delivery/offers/current (offer with secondsLeft), POST /offers/:orderId/accept, POST /offers/:orderId/decline (offerController, partnerRoutes).
- Small additions: locationService.getBusyOrder, env.js (offerTimeoutSeconds 40, maxOffers 4, offerTickMs 2000), ConflictError (409) in AppError.js.
- DELIVERY_ASSIGNED is now published only when a rider accepts; the order service needed no change.
- ping-rider.ps1: one reusable script that logs in as a rider and sends a location every 10 s, used to simulate four riders.

### Bugs found by testing and fixes
- A stale accept returned 500 Something went wrong: ConflictError did not exist in AppError.js, so the service threw ConflictError is not a constructor. Added the class (409) and its export; a stale accept now returns 409 with a clear message.

### Verified
- The nearest rider is offered first and offers follow distance order (0.48, 0.88, 2.04, 3.51 km).
- Accept: DELIVERY_ASSIGNED reaches the order service, deliveryPartnerId is stored, PREPARING is allowed, the full flow to DELIVERED releases the rider (checked with rider 1 and with rider 3 after two declines).
- A stale accept and an accept by the wrong rider both return 409.
- Decline releases the rider and offers the order to the next rider; the decliner is never offered the same order again.
- Timeout (40 s): the worker expires the offer, releases the rider and offers the next one; timed-out riders are not re-offered.
- Four riders ignoring an order: 4 offers, NO_PARTNER_FOUND, then the order auto-cancels with No delivery partner available, about 162 s after ORDER_ACCEPTED (order-service log timestamps), under the 300 s target.
- Cancelling during a live offer removes the offer and the rider reservation, with no further retries.
- A duplicate ORDER_ACCEPTED produced through Kafka UI while an offer was live was skipped: no second offer, and the offer window stayed one 40 s period.
- Two orders were offered at the same time and no rider had overlapping busy windows.

### Known limitations
- Accepting at the same instant the offer times out, and two riders accepting at once, were not tested; they rely on the single atomic Lua delete.
- Expiry is enforced by the worker tick, so an accept up to about 2 s after 40 s can still succeed.
- If expireOffer fails after taking the offer, that order is not re-offered automatically.
- A restaurant-service failure on the first ORDER_ACCEPTED is logged but not retried (existing gap).
- A service restart during a live offer was not tested.
- Riders must poll GET /offers/current; there is no push and no DELIVERY_OFFERED event yet.
- Kafka publishing is still best-effort, so a lost DELIVERY_ASSIGNED would leave the order ACCEPTED while the rider is reserved.
- The refund on the no-partner auto-cancel was not re-checked this session (verified in Session 48).
- ACCEPTED orders still have no prepare timeout, and the owner still marks out for delivery and delivered.

### Next
Session 51: partner UI (go online, see the offer with a countdown, accept or decline), then partner-driven pickup and delivered, then the notification and live-tracking service.

### Interview line
"I replaced direct rider assignment with sequential 40-second offers: each offer is a Redis hash with an expiry queue, and one Lua script reads and deletes it atomically so accept, decline, timeout and cancel can race safely with exactly one winner. I tested it with four simulated riders and measured about 162 seconds before giving up, against a 300-second target."


## Session 51 — 25 Oct 2026: Delivery partner page, rider offers in the browser

### Goal
Give the delivery partner a page in the website to go online, receive the offers built in Session 50, and accept or decline them, and fix the customer order page so it follows status changes without a reload.

### What was built / changed
- quickbite-frontend: new deliveryClient (VITE_DELIVERY_SERVICE_URL) in axiosClient.js and api/deliveryService.js with the location, offline, current offer, accept and decline calls.
- New hooks/usePolling.js: one reusable polling hook that always calls the latest callback and can keep running in a hidden tab. It drives the 10 s location ping, the 3 s offer poll and the 1 s countdown.
- pages/delivery/DeliveryHome.jsx replaces the stub: Go online and Go offline with editable simulated coordinates, available or busy status, an offer card with the order, distance and a countdown, Accept and Decline, and a temporary accepted card. Go offline is disabled while the rider is busy or holding an offer. A latest-request-wins counter stops a slow poll from bringing back an offer the rider just declined, and the countdown start is kept per offer so polling does not reset it.
- OrderConfirmationPage (customer): the refresh timer called loadOrders instead of loadOrder, so every 10 s tick threw and the page only updated after a reload. Fixed. Added a headline for PREPARING, READY_FOR_PICKUP and OUT_FOR_DELIVERY (the page kept saying Order placed), and the accepted headline now tells apart a waiting order from one with a delivery partner assigned.
- No styling on purpose: design is planned for the end of the project.

### Local setup note
The frontend .env needs VITE_DELIVERY_SERVICE_URL=http://localhost:8084, and the dev server must be restarted after adding it.

### Bugs found by testing and fixes
- The customer order page only updated on reload: the polling timer called a function that did not exist (loadOrders). Fixed by calling loadOrder.
- Found by reading the code: the customer headline ignored in-progress statuses and ignored whether a partner was assigned. Both fixed; the accepted headline change was checked in the browser.

### Verified
- Go online sends a location every 10 s and the rider appears in Redis with a heartbeat; Go offline removes him; an empty coordinate shows an error; a page refresh resets to Offline and the heartbeat expires.
- A new accepted order shows the offer card within about 3 s with the distance, the countdown ticks down without resetting, and the card disappears at timeout. While the card shows, the status is busy and Go offline is disabled.
- Accept assigns the partner and the owner page shows partner assigned; Decline hands the order to the next rider and the card does not flicker back; Accept is disabled at 0 s.
- Accepting from another client first leaves the browser showing the 409 message (checked with the offer poll slowed to 15 s).
- Full flow to DELIVERED releases the rider and the status returns to available after about 10 s; a restaurant cancel after accept also releases the rider.
- The customer page follows each status change without a reload, and the accepted headline switches to Delivery partner assigned.

### Known limitations
- The accepted delivery card lives only in React state: a reload forgets it, and when the restaurant cancels the card just disappears instead of saying the order was cancelled. An active-delivery endpoint will fix this.
- The rider location is typed by hand, not the device GPS. With a real laptop location the rider would usually be outside the 5 km search radius, so the simulated mode must stay for demos.
- The backend only stores a rider location while he is not busy, so live tracking during a delivery needs one extra Redis key.
- Everything is polling (3 s offers, 10 s location, 10 s customer status); the notification and WebSocket service is still planned.
- Browsers throttle timers in a hidden tab, so the rider tab should stay visible or the 30 s heartbeat can expire.
- Go offline while busy is blocked only in the UI; the backend still deletes the busy key (not tested).
- The customer page keeps polling after a final status.
- Pickup and delivered are still marked by the owner. The delivery database and history are not started. The leftover /delivery/* route in App.jsx was left untouched.
- Earlier limitations from Sessions 46-50 still apply.

### Next
Session 52: delivery database for the delivery service (deliveries table written on accept, pickup, delivered and cancel). Then partner-driven pickup and delivered, the partner active-order card (including a cancelled state), rider history, the admin dashboard, the notification service, live tracking and Docker Compose.

### Interview line
"I built the rider's offer screen on a polling hook that always calls the latest handler, and I guarded it so a slow poll cannot bring back an offer the rider just declined, the same latest-request-wins idea I used on the owner page."

## Session 52 — 26 Oct 2026: Delivery database, delivery history rows, riders-online sampler

### Goal
Give delivery-matching-service its own database so deliveries and rider activity are recorded, as the base for rider history and the admin dashboard.

### What was built / changed
- New Postgres database quickbite_delivery owned by delivery-matching-service (one database per service), applied by hand like other schema changes. Table deliveries: one row per assigned delivery with the order id (unique), partner, restaurant name, status (ASSIGNED, PICKED_UP, DELIVERED, CANCELLED), pickup distance and TIMESTAMPTZ columns for assigned, picked up, delivered and cancelled; delivery_fee and earning exist but stay empty until the rider takes over pickup and delivered. Table partner_snapshots: one row per minute with riders online and riders busy.
- pg connection pool (config/db.js), checked at startup so a wrong DATABASE_URL fails immediately; DATABASE_URL is now required.
- repositories/deliveryRepository.js: createAssigned (ON CONFLICT DO NOTHING), markPickedUp, markDelivered, markCancelled. Every update carries a status guard, so a duplicate or late event cannot move a row backwards or overwrite a finished one. All queries are parameterised.
- matchingService: the row is created when a rider accepts an offer; pickup, delivered and cancel are recorded from the existing order events. One recordHistory helper logs a database failure instead of throwing, so history problems never block assigning or releasing a rider.
- The restaurant name now travels from the restaurant lookup through the offer (offerStore stores and returns it) into the history row.
- snapshotWorker.js: every 60 s it counts riders with a live heartbeat and riders with a busy key and stores a row. utils/intervalWorker.js is a shared helper for a non-overlapping interval worker (the retry and offer workers are not moved onto it yet).

### Local setup note
Create the quickbite_delivery database and run the two CREATE TABLE statements from the schema file, then add DATABASE_URL=postgres://USER:PASSWORD@localhost:5433/quickbite_delivery to the delivery service .env and run npm install.

### Bugs found by testing and fixes
- Startup failed: startSnapshotWorker is not a function. The worker file exports an object but app.js imported it as the function. Fixed by destructuring the import.
- The first run of the duplicate-accept test proved nothing, because after an accept the rider has no current offer and the request went to an empty order id. Repeated with the order id read from the database.
- A row stayed ASSIGNED after its order was cancelled while the table was renamed for the resilience test. This is the expected cost of swallowing history errors; the row was corrected by hand and the effect is listed below.

### Verified
- A rider accepting creates an ASSIGNED row with the restaurant name and pickup distance 0.48; preparing and ready leave it unchanged; out for delivery gives PICKED_UP with its time; delivered gives DELIVERED with its time; a restaurant cancel after accept gives CANCELLED with its time.
- A repeated accept returns 409 and the table keeps exactly one row for the order.
- With the table missing, the rider is still assigned and released and the order flow works; the console logs History update failed, and that order has no row afterwards.
- Sampler: one row per minute, online matched the number of riders pinging (3), busy was 1 while a rider held an offer and while a rider had an accepted order and returned to 0 after the cancel, and online dropped to 0 after all riders went offline.

### Known limitations
- Kafka is still best-effort and history writes are swallowed on error, so a lost event or a failed write leaves a missing row or a stale status (seen once in testing). The rider's own actions will write directly next session.
- Pickup and delivered times are the time the event is processed, not the event timestamp. Orders from before this session have no rows. delivery_fee and earning are empty.
- Snapshots are instant samples every 60 s, so offers shorter than a minute can be missed; online includes busy riders; busy is 0 while an order is only waiting in the retry phase (no rider is reserved); a rider whose heartbeat lapsed mid-delivery still counts as busy; no rows are written while the service is down; there is no cleanup (about 1,440 rows a day).
- Earlier limitations from Sessions 46-51 still apply.

### Next
Session 53: the rider's own Picked up and Delivered actions (through the delivery service, forwarding the rider token to the order service), the delivery fee and earning stored on the row, and a missing row created on demand. Then the partner active-order card with a cancelled state, rider history, the admin dashboard, the notification service, live tracking and Docker Compose.

### Interview line
"I gave the delivery service its own Postgres database and made every history write idempotent, with a unique order id and status guards, so duplicate, late or failed events cannot corrupt a rider's history, and a reporting failure never blocks assigning a rider."


## Session 53 — 27 Oct 2026: Rider pickup and delivered endpoints in the order service

### Goal
Let the assigned delivery partner, not the restaurant owner, mark an order picked up and delivered. This session covers the order service side; the delivery service side follows next session.

### What was built / changed
- OrderController: PATCH /api/orders/{id}/pickup and /deliver, DELIVERY_PARTNER only. The method-level PreAuthorize overrides the class-level CUSTOMER rule, as the owner endpoints already do.
- OrderService: pickUpOrder and deliverOrder share changeStatusAsPartner. It locks the order row, lets only the assigned partner act (otherwise 400 This is not your delivery), and when the order is already at the target status it returns the order without publishing a second event, so a retry after a failed downstream write is harmless. Otherwise it applies the existing transition check (pickup only from READY_FOR_PICKUP, deliver only from OUT_FOR_DELIVERY).
- Extracted applyStatusChange (set status, save, publish STATUS_CHANGED); the owner updateOrderStatus now uses it too instead of a duplicated block.
- The owner can still set pickup and delivered through the generic status endpoint, on purpose, until the partner screen replaces it.

### Local setup note
In the delivery service .env, DATABASE_URL must use 127.0.0.1 instead of localhost (same IPv6 problem as the Kafka listener in Session 48).

### Bugs found by testing and fixes
- Intermittent read ECONNRESET on the delivery service Postgres connections: one history row was not created and snapshot ticks failed while DATABASE_URL used localhost. Switched to 127.0.0.1, after which a new order produced its history row and the console showed no database errors. The cause (localhost resolving to IPv6 on Windows) is suspected, not proven, and the fix was confirmed in one run.

### Verified
- Pickup or deliver before the right status returns 409 with the transition message. After the owner marks ready, pickup gives OUT_FOR_DELIVERY and deliver gives DELIVERED.
- Repeating a pickup or a deliver returns 200 and the order service logs exactly one STATUS_CHANGED event per status.
- A pickup after DELIVERED returns 409, a wrong rider gets 400, the owner and the customer get 403, and an unknown order returns 400.
- The owner status endpoint still works after the refactor (PREPARING and READY_FOR_PICKUP are published as before), and the delivery service still releases the rider on the DELIVERED event.

### Known limitations
- The delivery service does not call the new endpoints yet and no screen uses them; the owner can still mark pickup and delivered. delivery_fee and earning in the deliveries table are still empty.
- The message text of the 400 responses was not checked, only the status code.
- The ECONNRESET fix is confirmed in a single run only.
- Events are still published before the transaction commits and Kafka stays best-effort. Earlier limitations from Sessions 46-52 still apply.

### Next
The delivery service pickup and deliver actions (forwarding the rider token, fee and earning stored on the delivery row), then the partner active-order card with a cancelled state, the owner stops marking pickup and delivered, rider history, the admin dashboard and Docker Compose.

### Interview line
"I made the rider's pickup and delivered endpoints idempotent and ownership-checked inside a row lock, so a retried request after a partial failure returns success without publishing a duplicate event, and I extracted the save-and-publish step so the owner and the rider share one implementation."


## Session 54 — 28 Oct 2026: Rider pickup and delivered through the delivery service, earning stored

### Goal
Let the rider's own Picked up and Delivered actions go through the delivery service, which forwards the rider token to the order service and records the delivery fee and the rider's earning on the delivery row.

### What was built / changed
- delivery-matching-service: POST /api/delivery/orders/:orderId/pickup and /deliver for the DELIVERY_PARTNER role. matchingService.pickUp and deliver first check that this rider holds the assignment (Redis assignment key, otherwise 403), then call the order service with the rider's own token through the new clients/orderClient.js, then update the deliveries row. The client maps the order service answers to the existing error classes (400 ValidationError, 403 ForbiddenError, 404 NotFoundError, 409 ConflictError) and anything else or an unreachable service to a new ServiceUnavailableError (503).
- deliveryRepository.markDelivered now takes the fee and earning and uses COALESCE with DELIVERED allowed in its status guard, so the rider's direct call and the Kafka event can arrive in either order without losing the fee and earning.
- Earning is the delivery fee times RIDER_SHARE_PERCENT divided by 100 (default 80 in env.js) and is stored at delivery time, so changing the rule later does not rewrite history. The rider is released immediately on deliver; the Kafka event stays as a fallback.
- The order service URL reuses RESTAURANT_SERVICE_URL, because restaurant-order-service is one service. New controllers/deliveryController.js and two routes.

### Local setup note
Add RIDER_SHARE_PERCENT=100 (or your share) to the delivery service .env, in that service folder, then type rs, because nodemon does not restart on .env changes and dotenv reads only the .env of the folder the service starts in.

### Bugs found by testing and fixes
- The first deliver returned 500 Something went wrong: riderSharePercent was used in matchingService but not imported (console: riderSharePercent is not defined). Fixed by adding it to the env require. The order was already DELIVERED at that point, and calling deliver again completed the row (fee and earning filled, delivered_at kept), which is the retry design working.
- The earning stayed at 24 with RIDER_SHARE_PERCENT=100 because the line was not in the delivery service .env and the service was not restarted. After adding it to the right file and restarting, a new order showed 30. Older rows keep their earning by design.

### Verified
- Pickup before the order is ready and deliver before pickup return 409 with the transition message; after the owner marks ready, pickup returns OUT_FOR_DELIVERY and a repeated pickup returns the same.
- Another rider gets 403 This is not your delivery, the owner token gets 403 from the role check, and an unknown order gets 403.
- Deliver returns DELIVERED with deliveryFee 30 and the earning, a repeated deliver returns the same numbers, and the rider's busy key is empty right after.
- The delivery row ends DELIVERED with picked up and delivered times, delivery_fee 30.00 and earning 30.00 (at 100 percent); the order that first failed with the 500 ended with 30.00 and 24.00 after the retry, with its delivered time unchanged.

### Known limitations
- No screen calls the new endpoints yet, and the owner can still mark pickup and delivered. The order service down case (503) was not tested.
- Earning is a fixed share of a flat delivery fee, with no incentive or tip. Postgres returns NUMERIC as strings, so the history endpoints must convert them.
- If the row update fails after the order service accepted, the Kafka event still sets the status but fee and earning stay empty until the rider retries.
- A rider can only act within 24 hours of the assignment (the Redis assignment key expires). Rows from before this session have no fee or earning.
- The event path logs a harmless not released line after the direct release. Earlier limitations from Sessions 46-53 still apply.

### Next
An active-delivery endpoint and the partner active-order card with a cancelled state that survives a reload, then the owner stops marking pickup and delivered, rider history, the admin dashboard and Docker Compose.

### Interview line
"I split the rider's delivery action so the order service stays the single source of truth for status while the delivery service records the earning, and I wrote the update with COALESCE so the rider's direct call and the Kafka event can arrive in either order without losing the earning."


## Session 55 — 29 Oct 2026: Active delivery endpoint for the rider

### Goal
Let the partner page know the rider's current delivery, including after a reload, and show a delivery the restaurant just cancelled, by exposing it from the delivery service.

### What was built / changed
- deliveries table: new column order_status (ACCEPTED, PREPARING, READY_FOR_PICKUP, OUT_FOR_DELIVERY, DELIVERED) so the rider's card knows whether the food is ready. The PREPARING and READY_FOR_PICKUP events advance it through advanceOrderStatus, which only moves it forward (an array_position comparison in the SQL), so a late or duplicate event cannot move it back. markPickedUp and markDelivered set it too.
- GET /api/delivery/orders/current for the DELIVERY_PARTNER role: returns the rider's active delivery (ASSIGNED or PICKED_UP) with order id, restaurant name, status, order status, pickup distance, assigned, picked up and cancelled times. When there is none, it returns a delivery the restaurant cancelled within RECENT_CANCEL_MINUTES (default 10), and only if that is the rider's latest delivery; otherwise 204. An active delivery always wins over a recent cancel.
- matchingService.getCurrentDelivery maps the row (Postgres returns NUMERIC as a string, so the distance is converted to a number) and handleStatusChange records the two new statuses. New recentCancelMinutes value in env.js, new controller function and route.

### Local setup note
Run ALTER TABLE deliveries ADD COLUMN order_status VARCHAR(20) NOT NULL DEFAULT 'ACCEPTED'; on quickbite_delivery and save it in the schema file. RECENT_CANCEL_MINUTES in the delivery service .env is optional (default 10); type rs after changing it.

### Bugs found by testing and fixes
- A delivery cancelled about nine minutes earlier reappeared after the rider finished a later delivery, so a reload would show Order cancelled again. Fixed by returning a cancelled row only when the rider has no newer delivery (a NOT EXISTS condition). The first check was inconclusive because the old cancel was already outside the window, so it was proved with a fresh cancel followed by a later delivery inside the window.

### Verified
- With no delivery the endpoint returns 204. After a rider accepts it returns ASSIGNED with order status ACCEPTED, the restaurant name and the distance as a number, and it follows PREPARING and READY_FOR_PICKUP; after pickup it shows PICKED_UP, OUT_FOR_DELIVERY and the pickup time; after deliver it returns 204 again.
- Another rider gets 204, and the owner and customer tokens get 403.
- A restaurant cancel after accept returns CANCELLED with its time (order status keeps its last value); a rider with no delivery sees nothing.
- While a new delivery is active it is returned instead of a recent cancel, and once that delivery finishes the earlier cancel no longer shows.
- With RECENT_CANCEL_MINUTES=1 a cancelled delivery stopped showing after about 70 seconds.
- The SQL condition behind advanceOrderStatus refused a backwards change (UPDATE 0), and no History update failed errors appeared in the delivery service.

### Known limitations
- The partner page does not call the endpoint yet.
- The forward-only rule was checked with the SQL condition itself, not by replaying a late Kafka event. If a PREPARING or READY_FOR_PICKUP event is lost (Kafka is best-effort), the order status on the card lags until pickup.
- The cancelled card has no reason text (the delivery row does not store it), cannot be dismissed, and is shown only for the window and only when it is the rider's latest delivery.
- Rows created before this session got order_status ACCEPTED from the column default. Earlier limitations from Sessions 46-54 still apply.

### Next
The partner active-order card in the frontend (survives a reload, shows preparing, ready and cancelled states, Picked up and Delivered buttons calling the delivery endpoints), then the owner stops marking pickup and delivered, rider history, the admin dashboard and Docker Compose.

### Interview line
"I made the rider's current-delivery endpoint safe against out-of-order Kafka events by moving the order status only forward in SQL, and I proved the cancelled state with a scenario test: cancel one order, deliver another, and check the old cancel no longer resurfaces."


## Session 56 — 31 Oct 2026: Partner active-order card, rider-driven pickup and delivered in the UI

### Goal
Give the delivery partner a card that shows the current delivery (surviving a reload, with preparing, ready and cancelled states) and Picked up and Delivered buttons, and take pickup and delivered away from the restaurant owner.

### What was built / changed
- quickbite-frontend: api/deliveryService.js gains getCurrentDelivery, pickUpOrder, deliverOrder and runDeliveryAction (one mapping from action key to API call, like runOwnerAction).
- New hooks/useRequestGuard.js: a reusable latest-request-wins helper (start, isCurrent, invalidate), used for the offer poll and the delivery poll instead of repeating the counter.
- utils/orderStatus.js stays the single source of truth for status wording and rules: it now carries partner text on six statuses plus partnerStatusText and partnerActions, so no separate delivery status file was needed.
- pages/delivery/DeliveryHome.jsx: a Current delivery card read from GET /api/delivery/orders/current every 5 s whether or not the rider is online, so it survives a reload. Picked up is disabled until the order is ready, then Delivered; after a failed action the card re-reads the server; a cancelled delivery shows a message with a Dismiss button. The old temporary accepted card is gone. Go offline is disabled while the rider is busy, holds an offer or has an active delivery.
- Owner side: Mark out for delivery and Mark delivered were removed from ownerActions and runOwnerAction, and the owner orders page shows a hint for Ready for pickup and Out for delivery instead.
- restaurant-order-service: updateOrderStatus now rejects OUT_FOR_DELIVERY and DELIVERED (400) before the transition check, so only the assigned delivery partner can set them, and a direct API call cannot bypass the screen.

### Bugs found by testing and fixes
- Go online was disabled after a reload during an active delivery, so the rider could not resume his location pings. The disable rule now applies only while the rider is online. Verified: after a reload the card shows, Go online is enabled, and after clicking it the heartbeat key exists again.

### Verified
- The card appears within about 5 s of accepting an offer, follows accepted, preparing, ready and on the way, survives a reload, and disappears after delivery; a restaurant cancel shows Delivery cancelled with Dismiss, and a dismissed card stays gone.
- Picked up is disabled for accepted and preparing, enabled when ready, then Delivered finishes the order; the delivery row ends DELIVERED with fee 30.00 and earning 30.00. A pickup sent from PowerShell and a click on Picked up in the browser together cause no error.
- Offers still work after the hook refactor (countdown without jumping back, decline and timeout).
- The owner page shows no pickup or delivered buttons and shows the hint text, the owner status endpoint returns 400 for OUT_FOR_DELIVERY and DELIVERED, the rider pickup and deliver calls still return OK, and the owner can still start preparing and mark ready.

### Known limitations
- After a reload the page shows Offline and the location pings stop until the rider clicks Go online, although the delivery card is still shown.
- A dismissed cancelled card comes back after a reload until the 10 minute window ends. Picked up depends on the READY_FOR_PICKUP event reaching the delivery service (Kafka is best-effort); if it were lost the button would stay disabled.
- The owner can no longer finish an order whose rider disappears after pickup; an admin override is needed later. Test scripts must use the delivery endpoints for pickup and delivered.
- The message text of the owner 400 was not inspected, only the status code. Everything is still polling (3 s offers, 5 s card, 10 s customer page) and the rider location is typed by hand. Earlier limitations from Sessions 46-55 still apply.

### Next
Rider history and month summary endpoints with a history page, then the admin dashboard, Docker Compose, the notification service and the design pass.

### Interview line
"I moved the rider's active delivery to a server-driven card that survives a reload, and I enforced the new ownership rule in both places: the owner screen no longer offers pickup and delivered, and the order service rejects them, so a direct API call cannot bypass the UI."


## Session 57 — 1 Nov 2026: Rider history and month summary endpoint

### Goal
Give the delivery partner a history of delivered orders by month with a summary, as the base for the history page and, later, the admin dashboard.

### What was built / changed
- delivery-matching-service: GET /api/delivery/history?month=YYYY-MM&page=0&size=10 for the DELIVERY_PARTNER role. It returns the month, page, size, totalPages, a summary (deliveries, totalEarning, averageMinutes, daysWorked) and the delivered items newest first (order id, restaurant name, assigned, picked up and delivered times, pickup distance, delivery fee, earning). The month defaults to the current month in India time. No schema change.
- deliveryRepository: summarizeDelivered and findDelivered share one month filter constant, so the list and the summary can never disagree. The partner id is optional (null means every rider), so the admin dashboard can reuse both queries. The month boundaries are built in SQL with make_timestamptz in Asia/Kolkata from integer year and month, with no date arithmetic in JavaScript, and the order is stable (delivered time, then order id) for paging.
- New historyService.js: validates month format, page of 0 or more and size from 1 to 50 (400 with a clear message), converts the NUMERIC and COUNT strings from Postgres to numbers, and computes totalPages. It is separate from matchingService, which already holds the assignment lifecycle. New historyController.js and one route.

### Bugs found by testing and fixes
- No application bugs. The first test runs failed because of PowerShell, not the endpoint: a variable followed by a question mark in a URL string is read as one variable name, and a helper named h is shadowed by the built-in alias for Get-History. Test scripts should build URLs by string joining and use long helper names.

### Verified
- The summary for October matched a manual SQL query exactly (16 deliveries, total earning 408, 5 days worked, 0.6 average minutes), the list is newest first with 6 pages of 3, page 1 shows different orders and page 99 is empty with the same totals, and money and distance values are numbers.
- Another month returns zeros and an empty list, another rider sees only his own data (zeros), and the owner and customer tokens get 403.
- Validation returns 400 with a clear message for a bad month, a negative or non-numeric page, and a size of 0 or 1000.
- A test delivery at 00:30 IST on 1 November (still 31 October in UTC) appears in November and not in October, which proves the month is cut in India time; it was removed afterwards.

### Known limitations
- No history page yet and no admin endpoints; the repository already accepts a null partner for the admin view.
- Paging uses LIMIT and OFFSET, which is fine at this size. Only DELIVERED rows count, so cancelled deliveries and deliveries whose history write failed do not appear.
- Older rows (before Sessions 54 and 55) can have an earning of 24 or no pickup time, so the average minutes ignores rows without a pickup time. The average for scripted test deliveries is only seconds.
- Month boundaries are fixed to India time. There is no caching and no new index beyond the two existing ones. Earlier limitations from Sessions 46-56 still apply.

### Next
The history page in the frontend (month picker, summary, paged list), then the admin dashboard endpoints and page, Docker Compose, the notification service and the design pass.

### Interview line
"I built the rider history so the list and the monthly summary share one SQL filter and the month boundaries are computed in the database in India time, and I proved it with a test delivery at 00:30 IST on the first of the month that counts for November and not for October."

## Session 58 — 4–5 Nov 2026: Reusable delivery history UI, admin history endpoints and admin rider-history page

### Goal
Build the delivery history screen once as a reusable component, use it for the rider and for the admin, and add the admin endpoints it needs in the delivery service.

### What was built / changed
- delivery-matching-service: GET /api/delivery/admin/history for the ADMIN role (optional partnerId, same response as the rider history) and GET /api/delivery/admin/partners (riders with a delivery row, their delivery count and last delivery). New adminRoutes is mounted before the partner routes, because the partner router applies its rider-only guard to every path under /api/delivery. adminHistoryController validates partnerId as a uuid (400), because the SQL casts it. historyService is reused (a null partner means all riders), with a new listPartners and a new listPartnersWithDeliveries query.
- quickbite-frontend: utils/format.js gets formatMinutes, formatRupees (a dash for a missing amount), currentMonthKey (India time) and a shortPartnerId alias. deliveryService.js gets getDeliveryHistory, getAdminPartners and getAdminDeliveryHistory (axios params, undefined values are omitted).
- New generic components/Pagination.jsx and hooks/usePagedHistory.js (month, page, loading, error and data; latest-request-wins through useRequestGuard; the newest fetch function is kept in a ref so an inline function cannot cause a reload loop; a month change resets the page; a failed load clears the data).
- components/DeliveryHistory.jsx is the single history screen (month picker, summary, list, empty state, pager) and receives its data function as a prop, so changing the screen means changing one file. The rider page is a five-line wrapper (pages/delivery/HistoryPage.jsx with a route and nav link). The admin page (pages/admin/RiderHistoryPage.jsx) is a rider dropdown plus the same component, remounted with a key when the rider changes. New AdminLayout, an ADMIN-guarded route group in App.jsx and an ADMIN redirect in Login.jsx.

### Local setup note
The admin test account is created by hand: register a customer in the browser, then run UPDATE users SET role = 'ADMIN' WHERE email = '...' in the user database. Any new database needs the same step.

### Bugs found by testing and fixes
- When a history load failed, the previous month's numbers and the No deliveries notice stayed on screen next to the error message. The hook now clears the data on a failed load, so only the error shows; verified by stopping the service and restarting it.

### Verified
- Rider history page: an empty month shows zeros with the empty notice; October shows 16 deliveries, 408.00, 5 days and 0.6 minutes over two pages (10 and 6 rows) newest first; amounts that were never stored show a dash instead of 0.00; paging and month changes make one request each; another rider sees zeros.
- Admin endpoints: all riders (17 deliveries and 438 with a test row), one rider equals his own history, a rider with no deliveries returns zeros, an invalid partnerId returns 400, a rider token returns 403, and the partners list returns the rider with his count (a rider token gets 403).
- Admin page: an ADMIN login lands on the rider history page, the dropdown lists the riders, the all-riders and per-rider views match the endpoints, changing the rider goes back to page 1 and the current month, a second rider added with a test row appears and shows only his own delivery, and the rider login and rider history still work.

### Known limitations
- History shows delivered orders only; cancelled deliveries and declined or timed-out offers are not shown. Filter tabs are planned next, and declines are not stored anywhere yet (only in Redis for 40 seconds).
- The admin dropdown shows a short id and an all-time delivery count, not names (names live in the user service).
- ProtectedRoute redirects a wrong role to /unauthorized, which has no page, so it shows a blank screen.
- Times are shown in the browser time zone while the month boundaries use India time. No styling yet (the design pass is at the end). The admin account is created by hand. Earlier limitations from Sessions 46-57 still apply.

### Next
A status filter on the history (Delivered by default, Cancelled, All) end to end, then an offer_outcomes table so a Declined tab and each rider's acceptance rate are possible. After that the admin dashboard (peak order times, riders online, top riders with names), Docker Compose, the notification service and the design pass.

### Interview line
"I built the delivery history as one reusable component that takes its data function as a prop, so the rider page and the admin page share the same screen: the rider page is five lines, and the admin page is a dropdown that remounts the same component with a key when the rider changes."


## Session 59 — 6 Nov 2026: History status filter, not-allowed and not-found pages

### Goal
Let the delivery history show cancelled deliveries as well (Delivered, Cancelled and All tabs) for the rider and the admin, and replace blank or wrong screens for forbidden and unknown URLs with proper pages.

### What was built / changed
- delivery-matching-service: the rider and admin history endpoints take a status of DELIVERED (the default), CANCELLED or ALL, validated with a clear 400 message and looked up with Object.hasOwn so inherited property names are not accepted. A finished delivery counts in the month it was delivered or cancelled (COALESCE of delivered_at and cancelled_at). The list and the summary still share one filter (renamed summarizeMonth and findMonth). The summary is the same on every tab (delivered figures) and gains a cancelled count; totalPages follows the active tab; items now carry status and cancelledAt.
- quickbite-frontend: usePagedHistory has a status state (a tab change goes back to page 0) and DeliveryHistory has the tab bar, with the tab list in one place (label, count and empty text). Rows are labelled through statusLabel, cancelled rows show no earning, and the API calls forward the status. The admin page needed no change.
- New utils/roleHome.js (one role to home path map, used by Login and the new pages), a shared components/MessagePage.jsx, and the Unauthorized and NotFound pages built on it. Login uses the helper instead of an if chain.
- App.jsx: a /unauthorized route; the three leftover /customer/*, /restaurant/* and /delivery/* routes were removed because they rendered the home page without the navigation for any unknown URL; a not-found route is the last child of each of the four layouts (customer, restaurant, delivery, admin) so the navigation stays, plus a top-level catch-all.

### Bugs found by testing and fixes
- Unknown URLs under /customer, /restaurant and /delivery showed the home page full screen without the navigation bar (the leftover splat routes), and other unknown URLs showed a blank page. Fixed as above and verified for all four roles.

### Verified
- The reference numbers came from the database: October for rider 1 has 16 delivered and 11 cancelled, so All has 27.
- API: the default is delivered, status CANCELLED returns the cancelled rows with no delivery time or earning and the same summary, ALL returns 27 items split 16 and 11, lower-case is accepted, an unknown status returns 400, and the admin endpoint returns the same cancelled rows.
- UI: the tabs show 16, 11 and 27, Delivered is the default and unchanged, Cancelled and All rows are labelled and newest first (3 pages for All), changing tab resets the page, an empty month shows zeros with the notice, requests carry the status, and the admin page behaves the same for all riders.
- Pages: every role's login lands on its home; a wrong-role URL shows Not allowed with a link to that role's home (including /admin for non-admins and /customer for the admin); unknown URLs inside each layout show Page not found with the navigation intact; logged out shows Go to sign in and protected paths redirect to login; a logged-in unknown top-level URL shows the page with a link home; all existing routes still open.

### Known limitations
- Declined and timed-out offers are not stored (they live in Redis for 40 seconds), so there is no Declined tab yet.
- The status value constructor was not run through the API. The Cancelled tab only holds deliveries cancelled after the rider accepted, and a cancelled delivery counts in the month it was cancelled, which can differ from the month it was assigned.
- The top-level not-found and not-allowed pages have no navigation bar. No styling yet (the design pass is at the end). The admin dropdown shows short ids, and times follow the browser time zone while the months use India time. Earlier limitations from Sessions 46-58 still apply.

### Next
An offer_outcomes table in the delivery database (declined and timed-out offers) so a Declined tab and each rider's acceptance rate are possible, then the admin dashboard (peak order times, riders online, top riders with names), Docker Compose, the notification service and the design pass.

### Interview line
"I added the status filter to the history by keeping one SQL filter for the list and the summary, so the tab counts and the page counts always agree, and I fixed a routing leftover that rendered the home page without navigation for any unknown URL by giving each layout its own not-found route."

## Session 60 — 18–19 Nov 2026: Offer outcomes, Declined tab and acceptance rate

### Goal
Store what happens to every offer a rider receives, so the history can show declined and missed offers and each rider gets an acceptance rate. This finishes the delivery-matching-service for now.

### What was built / changed
- quickbite_delivery: new table offer_outcomes (order, rider, outcome ACCEPTED, DECLINED or TIMED_OUT, restaurant name, distance, resolved time) with UNIQUE (order_id, partner_id), applied by hand. A rider is never offered the same order twice, so the pair is unique and the insert is safe to repeat.
- matchingService: a recordOutcome helper, going through the same recordHistory wrapper that never blocks the rider, is called in acceptOffer, declineOffer and expireOffer; deliveryRepository.recordOutcome uses ON CONFLICT DO NOTHING. An offer cancelled together with its order is not recorded, because it is not the rider's choice and must not lower his acceptance rate.
- History query: one CTE (events) unions the finished deliveries and the declined or timed-out offers into one row shape, so one month filter, one ordering and one pager serve every tab. The summary gains a declined count and acceptanceRate (accepted offers divided by offers recorded in the month, one decimal, null when none). Items carry partnerId, status (DELIVERED, CANCELLED, DECLINED, TIMED_OUT) and eventAt. The status filter now accepts DELIVERED (default), CANCELLED, DECLINED (declined plus timed out) and ALL.
- Frontend: DeliveryHistory has a Declined tab and counts for all four tabs; rows are labelled Declined or Missed (timed out) with the distance; the summary shows the acceptance rate (new formatPercent helper); the row key includes order, rider and status, because in the admin all-riders view the same order can appear more than once.

### Local setup note
Run the offer_outcomes CREATE TABLE from the schema file on quickbite_delivery. The project was restored on a spare laptop from the zip backup and a Docker database backup after a hardware fault; the Java services now run from VS Code or Maven, and every host in the .env files uses 127.0.0.1.

### Bugs found by testing and fixes
- No application bugs found in this session.

### Verified
- A decline, a timeout and an accept each wrote one row (DECLINED, TIMED_OUT, ACCEPTED, with restaurant name and distance).
- A repeated decline returns 409, an accept after a decline returns 409, the table keeps one DECLINED row for the order and rider, and a direct duplicate insert reports INSERT 0 0.
- October is unchanged (16 delivered, 11 cancelled, total earning 408, acceptance rate null). November shows declined 2 and acceptance rate 33.3 (one accepted out of three offers). An invalid status, including constructor, returns 400, and the admin endpoint returns the same declined rows.
- UI: the tabs read Delivered, Cancelled, Declined and All with counts, the Declined tab lists the declined and missed offers newest first with the distance and no earning, All mixes all kinds with a consistent page count, October is unchanged with a dash for the rate, and the admin page behaves the same with no duplicate-key warning.

### Known limitations
- The acceptance rate only exists from the day the table was created; earlier months show a dash. Timed-out offers count as not accepted.
- The admin all-riders list does not show which rider a row belongs to (partnerId is in the response).
- The Cancelled tab only holds deliveries cancelled after the rider accepted. No styling yet. Earlier limitations from Sessions 46-59 still apply.

### Next
The notification service with WebSocket (status pushes for the customer and restaurant pages, rider offers), the admin dashboard (peak order times, riders online, top riders with names), Docker Compose, the design pass, and the README with the demo script.

### Interview line
"I stored every offer outcome in its own table and merged it with the delivery history through a single SQL CTE, so one filter, one sort and one pager serve the Delivered, Cancelled and Declined tabs, and the rider's acceptance rate comes from the same data."

## Session 61 — 19–20 Nov 2026: Notification service skeleton (Kafka consumer and authenticated WebSocket)

### Goal
Start the notification service as a new, self-contained Node service that listens to the order and delivery events and accepts authenticated WebSocket connections. This is the base for status nudges, rider offers and live rider tracking in the next sessions.

### What was built / changed
- New notification-service (Node, Express, ws, kafkajs, jsonwebtoken, dotenv) on port 8085. Config in config/env.js with required() for JWT_SECRET, kafkaClient and AppError copied from the delivery service conventions; no producer, database or Redis, because this service only consumes.
- Kafka consumer: its own group (notification-service-consumers) so it receives every event instead of splitting them with the delivery service, reads order-events and delivery-events with fromBeginning false (no replay of old events after a restart), a handlers map by eventType, and a try/catch per message so one bad event never stops the consumer. The notifier is a placeholder that only logs; routing comes next.
- WebSocket server on /ws sharing the HTTP server with Express. The client authenticates with a first message {type:'auth', token} (a token in the URL would end up in logs, and browsers cannot set headers on a WebSocket); no auth within 5 seconds closes the socket (4401), a non-auth first message closes with 4401, invalid JSON with 4400, and an Origin outside ALLOWED_ORIGINS with 1008, because WebSockets ignore CORS. verifyToken is its own helper.
- hub.js keeps one Map of channel to a Set of sockets. The personal channel comes from the verified token (customer:<sub> and partner:<sub>), never from what the client sends; owners and other roles get none yet. A 30 s ping drops dead sockets (laptop sleep, Wi-Fi drop).
- GET /health returns the live connection count.
- Graceful shutdown on SIGINT and SIGTERM: sockets close with 1001, the consumer disconnects so it leaves the Kafka group, and a 5 s timer stops it from hanging.
- .gitignore (node_modules, .env) and .env.example with placeholder values.

### Bugs found by testing and fixes
- The first shutdown version logged "stopConsumer is not defined": app.js did not import it, so the consumer never left the group and the next start waited about 24 s to join. Fixed the import; after the fix the consumer logs Stopped and rejoins in about 3 s.
- A TimeoutNegativeWarning appears at startup. --trace-warnings shows it comes from kafkajs requestQueue (the value is minus the current time in milliseconds), not from our code; Node clamps it to 1 ms and nothing breaks, so it is left as is.

### Verified
- Kafka: a no-partner order logged NO_PARTNER_AVAILABLE, NO_PARTNER_FOUND and ORDER_CANCELLED; an accepted order logged ORDER_CONFIRMED, ORDER_ACCEPTED, NO_PARTNER_AVAILABLE, DELIVERY_ASSIGNED and four STATUS_CHANGED events.
- WebSocket with wscat: a customer token and a rider token both get {"type":"ready"}; a bad token, a 5 s silence and a first message that is not auth close with 4401; non-JSON closes with 4400; an evil.com Origin closes with 1008; an authenticated message after ready is ignored for now.
- /health shows 2 connections with two sockets open, then 1, then 0, so close cleans up the hub.
- Kafka stopped: the service retries and exits with "Startup failed"; after Kafka restarts it starts normally.
- Routing keys: the customerId in ORDER_CONFIRMED and ORDER_ACCEPTED equals the customer token's sub, and the rider token's sub equals the partnerId in DELIVERY_ASSIGNED, so customer:<sub> and partner:<sub> will match the events.
- Shutdown: Ctrl+C closes the client with 1001, logs Stopped for the consumer, and the next start joins the group in about 3 s. git add -n lists 13 files with no .env and no node_modules.

### Known limitations
- The notifier only logs; no event is pushed to a socket yet, and the socket only understands auth (no track or watch messages).
- A socket stays authorized after its token expires. Notifications are not stored, so anything sent while a client is offline is lost (the frontend will refetch on reconnect and keep a slow poll).
- One instance only: sockets live in memory, so several instances would each need their own consumer group.
- DELIVERY_ASSIGNED carries only orderId, partnerId and distanceKm, so it needs customerId and restaurantId added in the delivery service before it can be routed.
- The harmless kafkajs TimeoutNegativeWarning remains. .env.example exists only in this service. No frontend, tests or Dockerfile yet.

### Next
Coordinates in orders (a delivery latitude and longitude snapshot at placement and restaurant and delivery coordinates in the order response) together with a distance-based delivery fee and GST. Then the rider location pipeline, the tracking map on the customer order page, status nudges with a useLiveRefresh hook, rider offer push, and pagination on the long orders lists if time is left.

### Interview line
"I built the notification service as its own Kafka consumer group with WebSocket authentication on the first message instead of in the URL, so every event reaches it, tokens stay out of logs, and the channel a user can listen on comes from the verified token and never from the client."

## Session 62 — 21 Nov 2026: Distance-based delivery fee, stored delivery coordinates and delivery quote

### Goal
Replace the flat delivery fee with a fee based on the distance between the restaurant and the customer's address, store the delivery point on every order, and show the real fee on the checkout page before the order is placed. The stored coordinates are also the base for the rider tracking map.

### What was built / changed
- quickbite_orders: orders gets delivery_latitude, delivery_longitude and delivery_distance_km, all nullable so old orders stay valid; applied by hand and added to the schema file.
- restaurant-order-service: GeoUtils (haversine distance) and DeliveryFeePolicy (plain classes with no Spring, BigDecimal money). The rule is fee = min(base + max(0, km - included km) x per km, cap), rounded to 2 decimals. Settings in application.yml (order.delivery: base-fee 20, included-km 2, per-km 8, max-fee 80) replace the old flat order.delivery-fee, and DeliveryFeeConfig builds the policy from them, so the class stays unit-testable.
- The address coordinates come from user-service: a UserAddressClient calls the customer's address list with the customer's own token and picks the chosen address, so ownership is enforced there and nothing is trusted from the browser. A second RestClient bean (userRestClient, 3 s connect and 5 s read timeouts) was added and the payment client is marked @Primary so the existing injection keeps working.
- OrderService has one private quoteDelivery method (restaurant point, address lookup, distance rounded to 2 decimals, fee from the rounded distance) used by both placeOrder and getDeliveryQuote. It runs before any write, so a failed lookup stops the order before stock is touched. The order stores the coordinates, the distance and the fee, and the total includes the fee.
- New GET /api/orders/delivery-quote?addressId= returns distanceKm and deliveryFee (DeliveryQuoteResponse); the coordinates stay inside the service.
- quickbite-frontend: getDeliveryQuote in orderService.js and a useDeliveryQuote hook that uses useRequestGuard, so the last selected address always wins. CheckoutPage shows the real fee and distance for the selected address, the total follows it, Place Order is disabled until a quote exists, and an address without a pin shows the warning and sends no request. The fixed fee of 30 was removed.

### Bugs found by testing and fixes
- The checkout summary kept showing the fixed fee of 30 and total after changing the address, because the fee was a frontend constant; fixed with the quote endpoint.
- The red error banner stayed after the customer picked another address; it is now cleared when the address changes.

### Verified
- Unit tests: 7 tests pass (zero distance, one degree of latitude and longitude, and fees at 0.4, 2, 2.01, 3.5, 7.25 and 10 km including the cap).
- Orders to test addresses: 0.56 km gives fee 20.00 and total 104.00, 5.00 km gives 44.00 and 128.00, 10.01 km gives 80.00 (the formula gives 84.08, so the cap applies) and 164.00. The stored distance equals an independent SQL haversine check on every row, and total equals subtotal plus tax plus fee.
- Errors: an address without a pin returns 400 with a clear message, an unknown address id returns 400 "Delivery address not found", a malformed id returns a 400 JSON error, and with user-service stopped the order returns 409 "Could not verify the delivery address right now"; the next order works, so the cart is not left stuck. Old orders keep their fee of 30 and empty coordinates.
- Quote endpoint with curl: 9.72 km gives 80.00, 5.00 km gives 44.00, and the same three error cases.
- UI: the default address (0.49 km) shows 20, and the near, 5 km and 10 km addresses show 20, 44 and 80 with the km next to the fee and a matching total; the no-pin address shows dashes, a disabled button and no request; switching addresses quickly always ends on the last choice; with user-service stopped the warning shows and the button is disabled, and it recovers after a restart; an order placed from the 5 km address shows fee 44 and total 128, equal to the preview. The rider history shows the new fees (20 and 80).

### Known limitations
- The distance is a straight line (haversine), not road distance. GST is still one flat rate and the tax rate is still a constant (0.05) in the frontend checkout, while the backend reads order.tax-rate, so changing the tax means changing both places.
- user-service has no endpoint for one address, so the whole address list is read; a user-service outage returns 409 instead of 503. Old addresses without a pin cannot be used until they are re-pinned, and old orders have no coordinates.
- The owner orders page still shows the total including the delivery fee. The coordinates are not in OrderResponse yet. The rider earning is fee x RIDER_SHARE_PERCENT, which is 100 in the delivery service .env (default 80 in env.js), so earning equals the fee for now.
- Test addresses named "TEST ..." remain in the dev database. Earlier limitations from Sessions 46-61 still apply.

### Next
The rider location pipeline: the delivery service publishes the rider's point to a rider-locations topic while a delivery is active, the notification service keeps the latest point per order, and a track message with an ownership check pushes it over WebSocket. After that come the coordinates in the order response, the tracking map, a trip simulator, status nudges and rider offer push.

### Interview line
"I moved the delivery fee from a flat number to a distance-based rule in one backend method used by both the checkout preview and the placed order, so they can never disagree, and the address coordinates come from user-service with the customer's own token instead of from the browser."

## Session 63 — 22 Nov 2026: Tax rate from the backend and the live rider location pipeline

### Goal
Remove the last fixed number from the checkout (the tax rate) and build the pipeline that carries the rider's live position from the delivery service to the customer's WebSocket, with an ownership check. This is the base for the tracking map.

### What was built / changed
- restaurant-order-service: DeliveryQuoteResponse gets taxRate, filled from order.tax-rate. quickbite-frontend: CheckoutPage no longer has a tax constant; the rate, the tax amount and the total all come from the quote and show a dash when no quote exists.
- delivery-matching-service: new trackingService. reportLocation calls publishLocation after a successful update without awaiting it, and it never throws, so tracking cannot slow or break the rider. The Redis busy key is the cheap filter for idle riders, then findCurrentForPartner(partnerId, 0) gives the active delivery. It publishes RIDER_LOCATION (orderId, lat, lng, phase, occurredAt) to the new rider-locations topic keyed by orderId, with phase TO_RESTAURANT while ASSIGNED and TO_CUSTOMER once PICKED_UP. The event has no rider id.
- notification-service: consumes rider-locations as a third topic. locationStore keeps the newest point per order ordered by the rider's timestamp and ignores older, duplicate or too old (over 5 minutes) points, with a sweep for finished orders. The notifier routes RIDER_LOCATION to the order's channel and, on DELIVERED or CANCELLED, sends tracking-ended and drops the channel. The consumer fails at startup if one of its own event types has no handler function.
- WebSocket track message: customers only, UUID check, and ownership verified by calling order-service GET /api/orders/{id} with the customer's own token (orderAccess, 3 s timeout), so the ownership rule stays in one place. The reply is tracking, then the last known point at once, then live location messages. Errors are NOT_FOUND (not yours or unknown), FORBIDDEN, NOT_TRACKABLE (finished orders), UNAVAILABLE (order-service down) and TOO_MANY (10 channels per socket). A guard stops a socket that closed during the lookup from leaking into the hub.
- ORDER_SERVICE_URL is a required setting (also in .env.example), ServiceUnavailableError was added, and the service has its first automated tests (node:test, npm test).

### Bugs found by testing and fixes
- After the first run of the track message no location reached the socket: the consumer did not route RIDER_LOCATION to the notifier, and the check that skips unknown event types hid it silently. Routing was corrected, and a startup check now throws when one of our own event types has no handler function.
- A Kafka freeze test showed points sent during the freeze arriving late, and a consumer rejoin replaying older points (position 72.8 after 73.4). The store now ignores any point not newer than the stored one, covered by unit tests.
- Rider updates slowed to about once a minute while the rider page tab was in the background. This is browser timer throttling, not our code; the rider page has to stay in a visible window.

### Verified
- Unit tests: 4 pass (newest point wins, an older point and a duplicate are ignored, a point over 5 minutes old is ignored, clear removes the point).
- Tax: the 5% preview shows 4.00 and total 104; with the rate temporarily at 10% the preview and the placed order show 8.00 and 108, the order keeps 8.00 after the rate is set back to 5%, the next preview shows 4.00 again, and an address without a pin shows dashes. application.yml is back at 0.05.
- Publisher (Kafka UI): an idle online rider publishes nothing for 5 minutes; an accepted delivery publishes about every 10 s with the right order id and TO_RESTAURANT, then TO_CUSTOMER after pickup; the coordinates follow the rider page; points stop after Delivered and after a cancel and none are sent during an offer; invalid coordinates return 400 and publish nothing; with Kafka paused the points were buffered and arrived after unpause, and both consumers rejoined their groups without a restart.
- WebSocket (wscat): the customer gets tracking, the last point at once and a location about every 10 s with the phase change at pickup; another customer gets NOT_FOUND, the owner and the rider get FORBIDDEN, a malformed or unknown id gets NOT_FOUND; tracking the same order twice on one socket answers both with no duplicate points; two windows both receive tracking-ended on Delivered; an auto-cancelled order sends tracking-ended and gives NOT_TRACKABLE afterwards; a new socket gets UNAVAILABLE while order-service is stopped and tracking works again after the restart; closing a socket lowers the connection count by one; an idle authenticated window stayed connected for about six minutes.

### Known limitations
- A socket stays authorized after its token expires, because the ownership check runs once when tracking starts.
- The last points are in memory, so a notification-service restart forgets them until the next point (about 10 s); single instance only.
- Only customers can track; the restaurant owner map is not built. The rider page still reports every 10 s (4 s during an active delivery is planned), and a hidden browser tab is throttled to about one report a minute.
- There is no tracking map or frontend socket client yet, and the order response has no coordinates yet. The kafkajs TimeoutNegativeWarning remains. Earlier limitations from Sessions 46-62 still apply.

### Next
Coordinates in the order response (the restaurant point and the delivery point, without handing the customer's exact pin to the restaurant owner) and the tracking map on the customer order page, with a useOrderTracking hook on one shared socket and the existing Leaflet map setup. Then the 4 s rider interval during a delivery, a trip simulator button for the demo, status nudges with a useLiveRefresh hook, rider offer push, and pagination on the long order lists if time allows. After that come the admin dashboard, Docker Compose, the design pass and the README.

### Interview line
"I built live tracking as a one-way pipeline: the delivery service publishes the rider's position to Kafka and the notification service pushes it over a WebSocket only to the customer who owns the order, verified by asking the order service with the customer's own token. A Kafka freeze test showed positions jumping backwards after a replay, so I made the store ignore any point that is not newer than the one it has."

## Session 64 — 23 Nov 2026: Customer tracking map (tracking info endpoint, shared socket client and live map)

### Goal
Show the customer a live map of the delivery: the restaurant, the delivery address and the rider moving between them, built on the tracking pipeline from Session 63.

### What was built / changed
- restaurant-order-service: new customer-only GET /api/orders/{id}/tracking returns the restaurant point and the delivery point of the order (TrackingInfoResponse). It is separate from OrderResponse on purpose: that DTO also feeds the restaurant owner's list, and the owner must not receive the customer's exact pin. The ownership rule moved into one private findOwnedOrder used by getById and getTrackingInfo.
- notification-service: new untrack message (hub.unsubscribe, with unsubscribeAll reusing it, and trackHandler.handleUntrack) so a page can stop listening on the shared socket. scripts/track-check.js logs in, opens the socket, tracks one order and prints what arrives, with an optional untrack after N seconds, for repeatable checks.
- quickbite-frontend: one shared socket per login (live/liveSocket.js without React, LiveProvider mounted in main.jsx inside AuthProvider, customers only). It reconnects with a growing delay (1 s up to 15 s with a little jitter), asks for every tracked order again after each reconnect, retries track after UNAVAILABLE, and does not retry for a bad token or a refused origin. useOrderTracking(orderId, enabled) returns position, state, available and connected.
- TrackingMap (react-leaflet, reusing MAP_CONFIG) shows restaurant, home and rider markers and a dashed line from the rider to the current target (the restaurant, then home after pickup). It refits the view only when the rider first appears or the phase changes, so a customer who zooms is not pulled back, and useAnimatedPosition glides the rider marker between reports. OrderTracking fetches the two fixed points once and shows the map on the order page for CONFIRMED to OUT_FOR_DELIVERY; the trackable statuses and the phase wording live in utils/orderStatus.js.

### Bugs found by testing and fixes
- The first run of the tracker showed "Reconnecting..." forever: the live provider was not mounted yet, and the text could not tell a missing socket from a lost one. The hook now reports availability and the page says "Live updates are off" when there is no socket.
- No other application bugs found. A marker position that looked wrong turned out to be correct: the order's address was not the test address assumed in the test notes (checked with the track-check output and a screenshot).

### Verified
- API with a PowerShell helper: the customer gets 200 and both points equal the database values; an old order returns the restaurant point and a null delivery point; another customer gets 400; the owner, the rider and no token get 403; an unknown or malformed id gets 400; the owner's list and the normal order response do not contain the delivery point.
- track-check script: after untrack no more locations arrive, while without it they keep coming every 10 s; another customer gets NOT_FOUND and the owner FORBIDDEN; the points received equal the coordinates typed on the rider page.
- Browser: Connected with the live position and phase text; leaving the order page sends untrack and returning sends track over the same connection; the section disappears when the order is delivered; owners, riders and a logged-out browser open no socket; after the notification service restarts the page shows Reconnecting... and then catches up with the position sent during the outage (Kafka keeps the points). The map shows the three markers, the rider glides to new positions, the dashed line goes to the restaurant and to home after pickup, panning is not undone by new points, a reload restores the last position, and the map disappears on delivery.

### Known limitations
- The line is straight, not a road route; the markers are emoji placeholders for the design pass; no styling yet.
- Each browser tab opens its own socket, and in development React StrictMode opens and closes one extra socket (a console warning only).
- An untrack that arrives while the ownership lookup of the same track is still running does not cancel it, so the subscription can stay until the order ends or the socket closes (the client ignores those messages).
- Only customers can track; the restaurant owner map is not built. The rider page still reports every 10 s, and a hidden or fully covered browser window is throttled to about one report a minute.
- Old orders without a delivery point show "The map is not available for this order". Earlier limitations from Sessions 46-63 still apply.

### Next
Rider trip simulator: a rider-only route endpoint in the order service (the restaurant and delivery points of the rider's own delivery), a Simulate trip button on the rider page, and a 4 s reporting interval during a delivery. Then status nudges (useLiveRefresh) for the customer and restaurant pages, rider offer push, the admin dashboard, Docker Compose, the design pass and the README.

### Interview line
"I kept the moving rider position on the WebSocket and fetched the two fixed points once from a customer-only endpoint, so the customer's exact pin never reaches the restaurant owner, and the map glides between reports and only refits when the phase changes, so it never fights a customer who is zooming."

## Session 65 — 24 Nov 2026: Rider trip simulator, rider route endpoint, durable delivery ownership and a never-stuck matching fix

### Goal
Let one click on the rider page walk the rider to the restaurant and then to the customer so the live tracking can be demonstrated without moving a laptop, make pickup and delivery survive the loss of Redis keys, and make sure a matching error cannot leave an order stuck.

### What was built / changed
- restaurant-order-service: new rider-only GET /api/orders/{id}/route returns the restaurant point and the delivery point of the rider's own delivery. The ownership rule is the order's deliveryPartnerId (the same as pickup and deliver), only active statuses (ACCEPTED to OUT_FOR_DELIVERY) are allowed, and a finished order returns 409. The customer and rider endpoints share one toTrackingInfo mapper.
- quickbite-frontend: getRouteInfo in orderService.js, utils/geo.js (distanceMeters and moveToward), and useTripSimulator. The simulator only changes the latitude and longitude fields on the rider page, so the normal reporting loop sends the points and everything downstream is unchanged. The target is the restaurant until pickup and then the customer's address, so it waits at the restaurant by itself. DeliveryHome has a Simulate trip button, disables the fields while simulating, reports every 4 s during a delivery (10 s when idle), and its delivery poll no longer pauses when the window is hidden.
- delivery-matching-service: pickup and deliver no longer depend only on the Redis assignment key. assertAssignedTo reads Redis first and, when it disagrees, asks the deliveries table (deliveryRepository.isActiveFor: ASSIGNED or PICKED_UP for this order and rider) and repairs the lost key. A malformed order id returns 400 instead of reaching Postgres, and the two AppError requires were merged. matchOrder now wraps the matching (renamed findRider) in a try/catch: any error goes through the same scheduleRetryOrGiveUp path as "no rider nearby", so the order is retried and, after the maximum attempts, NO_PARTNER_FOUND auto-cancels it with a refund.
- Local test helper qb-helpers.ps1 (tokens, a request function that reads error bodies, a result printer) is git-ignored because it holds dev passwords.

### Bugs found by testing and fixes
- An order left in READY_FOR_PICKUP overnight could not be picked up ("This is not your delivery"): the guard read only the Redis assignment key, and Redis keeps its data weakly (no append-only file, an anonymous volume, hourly snapshots). Fixed with the database check above. The failure was reproduced on purpose by deleting the two Redis keys of a live delivery and then confirming that pickup and delivery succeed and the key is repaired.
- A first attempt to repair the order by hand set the rider's busy key instead of the assignment key, which only made the rider show busy; the dev order was cleaned up by SQL and the key deleted.
- A matching experiment called a repository function that did not exist, the matching threw, the consumer logged and committed the message, and the order stayed ACCEPTED with no retry. The experiment was removed (not committed) and the underlying gap is fixed: matchOrder now catches errors and retries or gives up.
- The simulation kept moving after the owner cancelled while the rider window was in the background, because the delivery poll paused when the window was hidden; the poll now runs when hidden.

### Verified
- Route endpoint (PowerShell helper): own delivery 200 with the same four numbers as the customer's tracking endpoint, another rider 400, a customer, the owner and no token 403, an unknown id 400, a finished order 409, a malformed id 400.
- Simulator in the browser and with the track-check script: points arrive 4 s apart and move about 50 m each (25 m every 2 s), the rider walks to the restaurant and waits, walks to the customer after pickup, stops on arrival, the customer map follows and tracking-ended arrives on delivery; Stop simulation freezes the fields while reporting continues; cancelling the order while simulating stops the simulation within about 5 s with the rider window visible.
- Durable guard: another rider gets 403 normally and after the keys are deleted, a malformed id gets 400, pickup and delivery return 200 after both Redis keys were deleted, the assignment key is back afterwards, and the rider page shows available again.
- Never-stuck matching: with the broken call temporarily in place, the failed matching was retried and the order was finally auto-cancelled, so nothing stayed in ACCEPTED; after the call was removed a normal order is offered to the rider within seconds.

### Known limitations
- An error after a rider has already been claimed (between claimPartner and createOffer) is not covered by the retry, so that rider can stay busy until the 2 hour busy key expires.
- Redis persistence is weak (no append-only file, anonymous volume); a wipe also loses the retry queue and offers in flight. Planned for the Docker Compose step. The delivery service has no graceful shutdown, so each restart takes about 25 s to rejoin Kafka.
- A rider can press Picked up or Delivered from anywhere; the proximity rule is planned. Reloading the rider page sets the rider offline locally and resets the fields. A hidden or covered browser window is still throttled to about one update a minute.
- A rider whose Redis keys are lost can still be offered a second order while the first is open. Orders in READY_FOR_PICKUP or later cannot be cancelled by the owner. Earlier limitations from Sessions 46-64 still apply.

### Next
One session for the status nudges (notification routing, useLiveRefresh on the customer and restaurant pages) and the pickup and delivered proximity rule (the rider's last position stored in Redis, the route endpoint reused through orderClient, a setting to switch it off for demos). Then rider offer push, the admin dashboard, Docker Compose with Redis persistence, the design pass and the README.

### Interview line
"When an order became impossible to pick up after Redis lost its keys, I made the durable deliveries table the source of truth, with Redis as the fast path that repairs itself, and I reproduced the failure on purpose by deleting the keys of a live delivery before and after the fix."


## Session 66 — 25–26 Nov 2026: Live status nudges for customer and owner pages and a pickup and delivery proximity rule

### Goal
Make the customer order page and the restaurant orders page update within about a second instead of waiting for a poll, and stop a rider from marking Picked up or Delivered from far away.

### What was built / changed
- restaurant-order-service: assignDeliveryPartner publishes a PARTNER_ASSIGNED event after the partner is saved (order, customer and restaurant ids and the status, no rider id). DELIVERY_ASSIGNED could not be used: it has no customer or restaurant id, and it fires before the order service has saved the partner, so a refetch could still see the old state.
- notification-service: every order event (confirmed, accepted, status changed, cancelled, payment failed, partner assigned) sends a tiny order-changed nudge with only the order id to the customer's channel and the restaurant's channel; the page refetches the details over REST with its own token. New watch and unwatch messages let a restaurant owner subscribe to a restaurant; ownership is checked by calling the order service GET /api/restaurants/my with the owner's own token, with the same failure replies as track (NOT_FOUND, FORBIDDEN, UNAVAILABLE, TOO_MANY). A shared ws/validation.js, one fetchAsUser request function in orderAccess and channel helpers in hub.js remove duplication. scripts/live-check.js (flags --track, --watch, --untrack-after) replaces track-check.js. The consumer's missing-handler check now runs at startup, and an unused import and the startup log line were corrected.

- quickbite-frontend: liveSocket keeps one subscription map for track and watch (re-sent after every reconnect, retried after UNAVAILABLE), the provider also connects for restaurant owners, and the new useLiveRefresh hook refetches 400 ms after a nudge and keeps usePolling as the safety net (30 s while connected, 10 s otherwise; the interval switch itself refetches on connect and disconnect). The customer order page and the owner orders page use it, and the customer page got a latest-request-wins guard.
- delivery-matching-service: the rider's last position is stored in the heartbeat key ("lat,lng", expires with the 30 s heartbeat; locationService.getLastPosition). orderClient has one callOrderService used by changeOrderStatus and the new getRoute. assertNear runs after the ownership check in pickUp (restaurant) and deliver (customer): the rider must be within PROXIMITY_RADIUS_METERS (150) of the stop, with clear 409 messages; ENFORCE_RIDER_PROXIMITY=false switches the rule off for demos; utils/geo.js holds the haversine.

### Bugs found by testing and fixes
- No application bugs found. A customer page that updated 30-50 s after a no-partner cancel was the retry schedule (six attempts about 15 s apart before NO_PARTNER_FOUND), not a delay in the nudges; the restaurant timeout cancel is instant.

### Verified
- Nudges (live-check script): an order with seven events gave seven nudges, a cancelled order gave four, DELIVERY_ASSIGNED sent none, and another customer received nothing.
- Customer page: accept, partner assigned, preparing, ready, picked up and delivered show in about 1 s; one refetch about 0.4 s after a nudge plus one every 30 s and no 10 s polling while connected; with the notification service stopped it falls back to 10 s and after the restart refreshes at once; quick consecutive changes end on the final state.
- Owner page: a new order, the rider assignment and a cancel appear in about 1 s; the same 30 s and 10 s rhythm; unwatch is sent when leaving the page; riders open no socket. Script checks: another owner, an unknown id and a malformed id get NOT_FOUND, a customer and a rider get FORBIDDEN, and a stopped order service gives UNAVAILABLE.
- Proximity (PowerShell helper): no recent location 409, pickup from 479 m 409, another rider 403, pickup at the restaurant 200, delivery from 488 m 409, delivery at the customer 200; the rider page shows the 409 text and the simulator completes the full trip.

### Known limitations
- A nudge sent while a page is offline is lost (the reconnect refetch and the poll cover it). An unwatch or untrack that arrives while the ownership lookup of the same request is still running does not cancel it. Only customers and owners use the socket; rider offers are still polled every 3 s.
- The owner and customer order lists are not paginated, and the owner page refetches the whole list on every nudge.
- The proximity rule needs a position newer than 30 s, so a hidden or covered rider window can block pickup; the radius is fixed at 150 m; a repeated Picked up from far away now shows the distance message instead of the idempotent success; the ENFORCE_RIDER_PROXIMITY=false switch was not tested. Earlier limitations from Sessions 46-65 still apply.

### Next
The design pass (about 1 to 3 days), starting with the tracking map: a real road route instead of the straight dashed line, with the simulator walking along it. Then the admin dashboard, Docker Compose (Redis persistence, graceful shutdown), rider offer push if time allows, and the README with the demo script.

### Interview line
"I built live updates as nudge and refetch: Kafka events trigger a tiny order-changed message over a WebSocket, the page reloads the real data over REST with its own token, and a slow poll stays as a safety net, so a lost message or a dead socket can never leave a page stale."


## Session 67 — 26–27 Nov 2026: Road route on the tracking map and a simulator that follows the roads

### Goal
Replace the straight dashed line on the customer's tracking map with the real road route and make the rider simulator drive along the roads, so the live demo looks like a real delivery app.

### What was built / changed
- quickbite-frontend: utils/routing.js asks a routing server (OSRM style, base URL in MAP_CONFIG.routingUrl with a VITE_ROUTING_URL override) for the road path between two points. Identical requests share one promise (cache keyed by points rounded to 4 decimals, failures are not cached), there is one retry after 1.2 s on 429 or 5xx, and every fallback logs its reason in the console.
- useRoadRoute fetches one route per phase (the origin is read at that moment, so the moving rider never triggers new requests). TrackingMap draws the remaining road path as a solid line (remainingPath cuts the part already driven) and falls back to the dashed straight line when no route is available, using one Polyline with a key that differs between road and straight.
- useTripSimulator fetches the road path once per leg and walks along it (advanceAlong in utils/geo.js, 25 m every 2 s). When the path ends it finishes with a straight hop to the exact stop, because a road ends at the nearest street and the 150 m proximity rule needs the real point. Without a route it keeps the old straight walk.

### Bugs found by testing and fixes
- The road line stayed dashed after a phase change and on later orders: react-leaflet reused one Polyline layer that had been created with the dashed fallback style, and Leaflet merges style updates, so the dash was never removed. Fixed with a single Polyline keyed by road or straight, which rebuilds the layer. An early suspicion of demo-server rate limiting was wrong, because no routing warning appeared.
- Silent fallbacks made the cause hard to see, so the routing helper now logs the status or code whenever it returns no route.

### Verified
- The routing server answers a PowerShell request with code Ok, a distance and a duration.
- Customer map: a solid road line from the rider to the restaurant and from the restaurant to home, switching at pickup; the line shortens as the rider moves; it survives a refresh; a second and third order are solid on both legs; repeated legs make no new route requests.
- Simulator: follows the roads on both legs, stops on the exact stop, passes the 150 m pickup and delivery check and stops by itself at home.
- Fallback: with VITE_ROUTING_URL pointing at an unreachable address the map shows the dashed straight line and the simulator walks straight, with a console warning and no page error; after removing the setting the road lines came back.

### Known limitations
- The public OSRM demo server is for light use only; for deployment use a self-hosted or another provider through VITE_ROUTING_URL and check its terms.
- The route is fetched from the rider's first point of each phase; a rider far off the path is not re-routed.
- Reloading the rider page resets the fields to the defaults in DeliveryHome and sets the rider offline, so a reload during a simulation puts the rider back on the start point.
- The markers are emoji placeholders, there is no ETA yet and no styling. Earlier limitations from Sessions 46-66 still apply.

### Next
The design pass (1 to 3 days of copy and paste), then the admin dashboard, Docker Compose (Redis persistence, graceful shutdown) and the README with the demo script. Optional small items: keep the rider page's online state and fields in sessionStorage, and show an ETA from the route duration.

### Interview line
"To make live tracking look like a real delivery app I draw the road route from a routing service and make the simulator follow the same path, with a shared request cache and a straight-line fallback, and I traced a stubborn dashed-line bug to Leaflet merging style updates on a reused layer."

## Session 68 — 28 Nov–1 Dec 2026: Admin dashboard (names lookup, delivery stats, order stats, dashboard page)

### Goal
Give the admin an overview of the platform (orders, peak hours, riders online, top riders with names), built so each service only answers about its own data.

### What was built / changed
- user-service: admin-only GET /api/users/admin/names?ids= (findByIdIn, getNames, at most 100 ids) returns only id to full name; the rider dropdown now shows names.
- delivery-matching-service: GET /api/delivery/admin/stats?month= with KPIs from the same summarizeMonth query the history uses, riders online and busy by hour from partner_snapshots (all 24 hours, zero-filled), the top 5 riders, and "online now" hidden when the latest snapshot is older than 3 minutes. Month parsing moved to utils/month.js and is shared with the history service.
- restaurant-order-service: AdminController at /api/admin (class-level ADMIN) with GET /api/admin/orders/stats?month= (placed, delivered, cancelled, payment failed, cancel rate, revenue and average of delivered orders, orders per hour and per day zero-filled, top restaurants) through AdminStatsService and native count queries.
- quickbite-frontend: StatCard, BarChart and LineChart (plain div and SVG, no chart library), useUserNames, useAdminStats (both services with allSettled, last good data kept on a failed refresh, 60 s refresh) and DashboardPage at /admin/dashboard with the shared Input for the month, an admin index redirect and a Dashboard link.

### Bugs found by testing and fixes
- The rider history page crashed ("partners is not defined") because the names hook call was outside the component; moved inside, after the state.

### Verified
- Names lookup (PowerShell): admin gets names, an unknown id is skipped, customer, rider and no token 403, a malformed id 400.
- Delivery stats: November 32 delivered, 10 cancelled, 6 declined, earning 744; October equals the history page (16, 11, 408); riders online by hour equals a SQL check; history unchanged after the refactor; rider and customer 403, no token 401, bad month 400.
- Order stats: November placed 66, delivered 32 (equal to the delivery service), cancelled 34, rate 51.5, revenue 3526.50, average 110.20; the hour, day and restaurant buckets each add up to placed; October placed 144; owner, customer and no token 403, bad month 400.
- Dashboard UI: November and October match the APIs; with the delivery service stopped the order half shows with an error and Refresh brings the delivery half back after a restart; a customer gets Not allowed; rider names show in the dropdown.

### Known limitations
- orders.placed_at has no time zone and is written in the JVM's local time, so the hour chart is right only while the JVM runs in India time (Docker needs TZ Asia/Kolkata). October delivered orders differ between services (31 and 16) because early orders were completed before the delivery service existed.
- The error text does not say which service failed, the charts have no axes beyond labels and no styling, and the Riders, Restaurants and Users admin pages are not built. Earlier limitations from Sessions 46-67 still apply.

### Next
Docker Compose (Redis append-only file and a named volume, TZ, graceful shutdown), the design pass, the README with the demo script, and optionally the admin management pages.

### Interview line
"Each service only answers about its own data and the browser combines them, and I checked every number against SQL and across services, for example delivered orders equal in the order and delivery services."


## Session 69 — 9–10 Dec 2026: Admin users and restaurants pages, fake payment gateway with a checkout form

### Goal
Finish the admin pages for the demo and replace the "simulated" card, UPI and wallet choice with a real-looking checkout form backed by a tokenised fake gateway.

### What was built / changed
- user-service: admin-only GET /api/users/admin/users?role=&q=&page=&size= (one JPQL query with optional role and search, newest first with an id tie-break, size capped at 50), and a generic PageResponse record.
- restaurant-order-service: AdminRestaurantService and GET /api/admin/restaurants?q=&page=&size= with placed and delivered orders per restaurant from one grouped query for the whole page; placeOrder forwards an optional paymentMethodId; PaymentDeclinedException with noRollbackFor so a declined payment is saved as PAYMENT_FAILED; owner and customer lists hide those rows.
- payment-service: POST /api/payments/methods validates card (Luhn, expiry, CVV), UPI and wallet and returns a single-use token (15 minute TTL index); only brand, last 4 digits and a label are stored; createPayment claims the token with an atomic findOneAndUpdate; results are decided by test values (4000 0000 0000 0002 declined, 4000 0000 0000 9995 insufficient funds, failure@razorpay declined) and the random 10 percent decline is gone.
- quickbite-frontend: usePagedList, SearchForm, DataTable and Tabs (shared and reused by Users, Restaurants and the history page), UsersPage and RestaurantsPage (owner names through useUserNames), PaymentForm, usePaymentDetails, paymentValidation and paymentService, CheckoutPage creates the token and then places the order; axiosClient gives a request with no response its own message.

### Bugs found by testing and fixes
- A declined payment left no order row: placeOrder is @Transactional and threw IllegalStateException, so Spring rolled back everything including the PAYMENT_FAILED save; the dashboard count stayed 0 and the PAYMENT_FAILED event pointed at an order that did not exist. Fixed with a dedicated PaymentDeclinedException (a subclass of IllegalStateException, so the 409 handler is unchanged) and noRollbackFor; the payment-service-down path still rolls back on purpose because the real payment status is unknown.
- The committed failed rows would have shown in the owner's and the customer's order lists; new StatusNot repository methods hide them.
- Payment field errors looked like plain text; they now use the shared ErrorMessage.
- With payment-service stopped, online methods showed the generic error because the token request got no response; the shared axios client now says it cannot reach the server.

### Verified
- Users API: 18 users equal to SQL, role filter, case-insensitive search, 9 pages at size 2, size and page clamped, bad role 400, customer, rider and no token 403, no password hash.
- Restaurants API: 12 restaurants, placed and delivered equal to SQL (Cloud Restaurant 220 and 69, Full Test Restaurant 15 and 1), search and paging, customer, owner and no token 403.
- Admin UI: both pages page, search and filter correctly, customer gets Not allowed, owner names fall back to a dash when user-service is stopped.
- Payment API: token 201 without the outcome, bad Luhn, past expiry and short CVV 400, success, idempotent replay 200, reused token 400, decline FAILED with a reason, COD without a token.
- Checkout UI: COD, card success, validation messages and formatting, decline then retry, UPI success, decline and invalid id, wallet; the order request carries only paymentMethodId.
- Decline: one PAYMENT_FAILED row whose id equals the event id, stock unchanged, lists hide it, the retry succeeds; payment service stopped creates no order row, with card, UPI and wallet showing the cannot-reach message and COD showing Payment could not be processed.
- Admin order stats: the committed declines show as paymentFailed (2 in December) and are not counted as placed.

### Known limitations
- The payment service is both gateway and merchant backend, so this is a simulation; the card goes browser to payment service over plain HTTP locally and needs HTTPS when deployed.
- A decline publishes PAYMENT_FAILED from both the order and payment services and notification-service does not deduplicate.
- The dashboard has no payment-failed card yet (the API returns the number).
- The admin pages are read-only (no block, unblock, activate or deactivate), restaurant counts are all-time, and a separate Riders admin page was not built because Users has a Riders tab and rider history exists.
- The wallet has no login step and failed attempts have no screen of their own. Earlier limitations from Sessions 46-68 still apply.

### Next
Docker Compose (Redis append-only file and a named volume, TZ Asia/Kolkata, database init scripts from the schema files, Kafka internal listener, graceful shutdown), the design pass, the README with the demo script, then deployment. Optional: a payment-failed card on the dashboard, deduplicating the failure event, moving usePagedHistory onto usePagedList.

### Interview line
"I built a fake gateway that works like real checkout: the browser exchanges the card for a single-use token and the order service only ever sees the token, and I fixed a bug where a declined payment rolled back its own failure record by giving declines a dedicated exception with noRollbackFor."

## Session 70 — 10–11 Dec 2026: Docker Compose stack, env examples, SQL init scripts and the design pass

### Goal
Run the whole system with one command on any machine, document every setting without leaking secrets, create the databases and demo data automatically, and finish the styling of the admin and payment pages for desktop and phone.

### What was built / changed
- docker-compose.yml: infrastructure by default, the five services and the frontend under an app profile; healthchecks and service_healthy dependencies; Redis append-only file on a named volume; TZ Asia/Kolkata; required secrets fail fast with a message.
- Dockerfiles: multi-stage Maven builds with Java 21 for the two Spring services, Node 24 images for the three Node services, a Vite build served by nginx for the frontend; every .dockerignore keeps .env out of the images.
- Config: payment, Kafka and user service URLs in the order service read environment variables with the old values as defaults; graceful shutdown is enabled through environment variables in compose.
- .env.example in the root and in every service, with key names and placeholder values only.
- infra/postgres-init: schema scripts for the three databases and seed scripts for four demo accounts (pgcrypto bcrypt hashes) and a demo restaurant with four menu items.
- Frontend design pass: Badge, Panel, StatCard, DataTable (cards on a phone), SearchForm, Tabs, Pagination and Button variants, one control-height token, styled admin pages, payment form, delivery history and a payment-failed card on the dashboard.

### Bugs found by testing and fixes
- The first init-script run failed: the orders and delivery scripts began with \connect, but the databases did not exist yet because only the users database is created by POSTGRES_DB; the CREATE DATABASE lines were put back before the \connect lines. The failure was hard to see because the test container was started with --rm and its log disappeared with it.
- The Postgres healthcheck over the local socket can pass while the temporary init server is running, so dependent services could start before their databases existed; the check now uses TCP, which only works once initialisation has finished.
- The payment URL in the order service was hardcoded to localhost, which would break inside a container; it is now configurable.
- The search box and its button had different heights because each got its height from its own padding; one --control-height token now sizes every input, select and button.
- Failed network calls all showed the generic error; a request with no response now says the server cannot be reached.

### Verified
- All services start in compose and none restarts; API smoke tests for users, order stats and delivery stats return 200; the full order run through the UI (simulator, road route, notifications) works; card success and decline; admin pages; reload on a nested route; stopping the stack takes under 5 seconds; user service logs a graceful shutdown.
- The images contain no .env file.
- Fresh start in a second compose project (qbfresh, new volumes): init scripts finish without errors, all four seeded logins work, the admin lists four users and one restaurant, Demo Kitchen takes an order through delivery; the original dev data came back intact afterwards.
- Column lists of the users, orders and delivery databases built from the scripts equal the live ones.
- Every page was checked at desktop and phone width.

### Known limitations
- CORS in the user and order services allows only http://localhost:5173; VITE_* values are fixed at build time, and the browser reaches the services through published localhost ports.
- The Node services only forward the stop signal; they do not yet close their Kafka, Redis and database connections.
- Kafka can log a transient topic-partition or group-coordinator error for a few seconds after start, and the Kafka client prints a negative-timeout warning once at start; both recover without action.
- Init scripts run only on an empty volume, so a schema change needs an ALTER on running databases as well as an edit to the scripts; the seed passwords are demo values to change before a public deployment.
- The rider simulator stalls when the rider tab is in the background because the browser throttles timers; keep the rider window visible during the demo.
- Earlier limitations from Sessions 46-69 still apply.

### Next
Owner and customer order history with filters, a month picker, paging and a summary; deactivate or delete for restaurants and menu items; admin actions (deactivate users, suspend restaurants); then the README with the demo script, and deployment.

### Interview line
"I containerised a five-service system with one compose file, wrote init scripts that create the schemas and demo data on an empty volume, and proved it by starting a second compose project with fresh volumes while my development data stayed untouched."

## Session 71 — 11–15 Dec 2026: Order history and customer cancel, deactivation of restaurants and users, kept sign-in, rider GPS and maps

### Goal
Give owners and customers a proper order history with summaries, let customers cancel, let owners and admins take restaurants and users offline without deleting history, keep people signed in while their token is valid, and give the rider a real map and a real GPS mode.

### What was built / changed
- restaurant-order-service: OrderHistoryService with active and history endpoints for owners and customers (month, tab, paging and a summary from GROUP BY queries), a customer cancel that reuses the existing refund and event logic, GST shown separately from the restaurant's sales, restaurant deactivate (owner) and suspend (admin) with a listed rule of active and not suspended.
- user-service: users.is_active, admin activate and deactivate with self and admin safeguards, a login refusal, an account check in JwtAuthFilter and a light /session endpoint.
- infra init scripts: the two new columns (restaurants.admin_suspended and users.is_active), the only schema changes since the first scripts.
- quickbite-frontend: shared HistoryView, RankList, ConfirmButton, CancelOrderButton and DialogProvider; rewritten owner and customer order pages; deactivate and suspend controls on the owner dashboard and the admin Restaurants and Users pages; token expiry handling, a one-minute account check and a direct redirect for signed-in people; a rewritten rider home with Demo trip and Live GPS, remembered position and a map.
- delivery-matching-service: the offer now carries the pickup name and coordinates, and the rider's offer card shows a pickup map.
- Order tracking panel redesigned with a live status pill, a bordered map box and a legend; the admin dashboard shows Top riders beside the rider chart; dates in the admin lists show the day only.

### Bugs found by testing and fixes
- A suspension overwrote the owner's own deactivation, so a restored restaurant went live again; the two flags are now independent and customers see a restaurant only when it is active and not suspended.
- Admin buttons updated only after a refresh because the list hook had no refresh function; added.
- A dialog hook placed at module level crashed the whole app, and one placed inside a handler threw React error 321 on click; hooks now sit at the top of the component.
- A banned user stayed in the app for up to five minutes; the check runs every minute, on tab focus, and against a lightweight endpoint, and the login page says why they were signed out.
- A rider's simulated position restarted from the start after a ban and unban; the position, mode and online state are kept per rider for the tab.

### Verified
- Owner summary for November equals SQL (66 received, 32 delivered, 34 cancelled, sales 2650.00), the tabs and paging match their counts, bad inputs return 400, other roles 403.
- Customer cancel: 409 for delivered and preparing orders, 200 for a confirmed one with the reason shown to the owner, card payment refunded.
- Restaurant suspend, restore and owner deactivation; user deactivation with the login message, an immediate 403 for the old token on the user service, self-protection, and an owner's restaurants following the owner.
- Every screen at desktop and phone width; the rider demo trip with the map; the sign-in persistence.

### Known limitations
- Only the user service rejects a deactivated user's token at once; the other services accept it until it expires and the browser signs the user out within a minute. Immediate revocation everywhere needs short-lived tokens with a refresh token or a deny-list fed by a Kafka event.
- The No partner found and Not accepted tabs match the cancellation reason text; a cancelled_by column would be cleaner.
- A COD order cancelled after acceptance shows its payment as REFUNDED; the menu of a deactivated restaurant is readable by direct URL; no reason is stored for a ban.
- Live GPS needs HTTPS and a phone and was not tested on a device; the demo trip stops on a hard refresh and stalls in a background tab; payments do not store the method label.
- Data loading lives in effects in each page, so the advisory React-Compiler lint rules are off.
- Earlier limitations from Sessions 46-70 still apply.

### Next
Deploy with Docker Compose behind HTTPS, rehearse the demo, then the README and demo script.

### Interview line
"A deactivated user's token is still a valid signature, so I made the user service check the account on every request, the browser verify it every minute, and I documented that revoking everywhere needs short-lived tokens or a deny-list."

## Session 72 — 16 Dec 2026: Public demo link through ngrok and mobile fixes

### Goal
Make the app usable from any phone over the internet for the demo, without breaking the normal localhost setup.

### What was built / changed
- infra: docker-compose.tunnel.yml, an optional override that builds the frontend with same-origin service URLs, mounts the tunnel nginx config and allows PUBLIC_URL on the notification service; PUBLIC_URL added to .env.example.
- quickbite-frontend: nginx.tunnel.conf forwards the API paths and the /ws socket to the services, so one HTTPS address serves the whole app; LiveProvider builds the socket URL from either a relative or a full service URL.
- quickbite-frontend: the rider's Google Maps link now sends the rider position as the start point; the file picker and the menu item edit page fit phone screens.

### Bugs found by testing and fixes
- Google Maps started the route from the wrong place because the link had no origin; the rider position is now sent.
- The file picker ran off the screen on phones and made the menu item page scroll sideways; the photo and picker now stack on narrow screens.
- A custom ngrok name showed as offline; the free plan only serves the assigned dev domain.

### Verified
- Through the proxy on localhost, /api/users/me, /api/admin/restaurants and /api/admin/orders/stats returned 200, and an order was delivered with the rider map.
- On a phone through ngrok: order status, rider location on the customer page, demo trip and Live GPS.
- The edit pages fit the phone screen.

### Known limitations
- The public link works only while the laptop, Docker and ngrok are running, and the free plan shows a warning page to visitors.
- The delivery map once appeared only after a refresh; the cause is not yet known.
- Demo accounts use simple passwords and there is no change password screen, so the tunnel runs only during a demo.
- No password reset, email verification, delivery OTP or order notifications, and an accepted delivery is not reassigned if the rider stays idle.
- Earlier limitations still apply; Live GPS has now been tried on a phone, with only a small movement.

### Next
Demo on 17 Dec, then the README, demo video, showcase page and change password.

### Interview line
"I put nginx in front of my services so one HTTPS address serves the UI, the APIs and the WebSocket, and kept it in a Compose override so local development stayed unchanged."