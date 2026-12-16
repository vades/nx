# Vertical Slice Architecture (VSA) in Nx & Angular

**Stack:** Nx Monorepo · Angular 22 · `@ngrx/signals` · ShadNG + Tailwind CSS · TypeScript Path Aliases (No ESLint required)

---

## 1. Core Principles

Instead of creating separate Nx library projects for every feature or utility, this setup divides the frontend into **three focused Nx libraries** (`features`, `core`, and `ui-kit`):

1. **`features` (`libs/web/features`):** A single root library holding vertical business slices (`dashboard`, `playground`, `rag`, `auth`). Each slice owns its routed pages, slice-specific components, and private `data-access/` folder—without generating separate `project.json` or `tsconfig` files per feature.
2. **`core` (`libs/web/core`):** Cross-cutting Angular infrastructure—route `guards`, HTTP `interceptors`, global `errors`, reusable `pipes`, and shared cross-feature state (`session`/`tenant`).
3. **`ui-kit` (`libs/web/ui-kit`):** Pure visual building blocks—ShadNG components, reusable app `layouts`, and stateless presentational components driven by inputs/outputs and content projection.
4. **Enforce boundaries via `src/index.ts` and path aliases:** Even without ESLint, TypeScript path aliases in `tsconfig.base.json` keep layers clean as long as you never write deep relative imports (`../../../`) across library boundaries.

---

## 2. Monorepo Folder Structure (`libs/web`)

```text
apps/
└── web/                                          # Thin application host (bootstrap, providers, top-level routes)
    └── src/app/
        ├── app.config.ts                         # Registers router, functional interceptors, global ErrorHandler
        └── app.routes.ts                         # Wires layouts from ui-kit, guards from core, and routes from features

libs/
├── shared/
│   ├── contracts/                                # Monorepo-shared Zod schemas & DTOs (used by web + api)
│   └── utils/                                    # Pure framework-agnostic helpers
└── web/
    ├── features/                                 # @org/web-features (Single Nx lib for all vertical slices)
    │   ├── project.json                          # Single project config for all features
    │   ├── tsconfig.json
    │   └── src/
    │       ├── index.ts                          # Exports ONLY feature route arrays (dashboardRoutes, ragRoutes, authRoutes)
    │       └── lib/
    │           ├── dashboard/                    # VERTICAL SLICE: Dashboard
    │           │   ├── pages/
    │           │   ├── components/               # Dashboard-only components
    │           │   ├── data-access/              # Dashboard SignalStore, API service, mappers
    │           │   └── dashboard.routes.ts
    │           ├── playground/                   # VERTICAL SLICE: Playground
    │           │   ├── pages/
    │           │   ├── components/
    │           │   ├── data-access/
    │           │   └── playground.routes.ts
    │           └── auth/                         # VERTICAL SLICE: Auth (with login & register sub-slices)
    │               ├── login/
    │               ├── register/
    │               ├── data-access/
    │               └── auth.routes.ts
    ├── core/                                     # @org/web-core (Cross-cutting Angular logic)
    │   ├── project.json
    │   ├── tsconfig.json
    │   └── src/
    │       ├── index.ts                          # Exports guards, interceptors, error handlers, pipes, shared state
    │       └── lib/
    │           ├── guards/                       # Functional route guards (authGuard, guestGuard, tenantGuard)
    │           ├── interceptors/                 # Functional HTTP interceptors (authInterceptor, tenantInterceptor, errorInterceptor)
    │           ├── errors/                       # Global ErrorHandler, normalized error models
    │           ├── pipes/                        # Reusable Angular pipes
    │           └── state/                        # Shared cross-feature SignalStores (SessionStore, TenantStore)
    └── ui-kit/                                   # @org/web-ui-kit (Visual primitives & layouts)
        ├── project.json
        ├── tsconfig.json
        └── src/
            ├── index.ts                          # Exports ShadNG components, layouts, and presentational widgets
            └── lib/
                ├── components/                   # ShadNG components + reusable presentational components (page-header, empty-state)
                └── layouts/                      # Slot-based app layouts (app-shell-layout, auth-layout)

```

## 3. Where Components & Logic Belong

| Artifact                                | Target Location                          | Rule of Thumb                                                                            |
| --------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| **ShadNG primitives**                   | `libs/web/ui-kit/src/lib/components/`    | Pure UI primitives (`button`, `card`, `dialog`, `table`) with zero domain logic          |
| **App & auth layouts**                  | `libs/web/ui-kit/src/lib/layouts/`       | Slot-based wrappers (`ng-content` / `router-outlet`); no feature store or HTTP injection |
| **Reusable presentational UI**          | `libs/web/ui-kit/src/lib/components/`    | Driven by inputs/signals and outputs; reusable across multiple features                  |
| **Slice-specific components**           | `libs/web/features/<slice>/components/`  | Specific to one domain (e.g., chat message bubble, citation card, upload dropzone)       |
| **Slice state & API calls**             | `libs/web/features/<slice>/data-access/` | Feature-private SignalStores and HTTP/stream services                                    |
| **Guards, interceptors, pipes, errors** | `libs/web/core/src/lib/`                 | Cross-cutting Angular mechanics shared across slices                                     |
| **Cross-feature session/tenant state**  | `libs/web/core/src/lib/state/`           | Only state needed by 2+ slices or by guards/interceptors                                 |

---

## 4. CLI Instructions: Scaffolding the 3 Libraries

Run these commands from the workspace root to create the three libraries once—without generating extra config files per feature:

### Step 1: Generate the 3 Web Libraries

```bash
npx nx g @nx/angular:lib libs/web/features --name=web-features --style=css --linter=none
npx nx g @nx/angular:lib libs/web/core --name=web-core --style=css --linter=none
npx nx g @nx/angular:lib libs/web/ui-kit --name=web-ui-kit --style=css --linter=none

```

### Step 2: Generate Vertical Slices Inside `libs/web/features`

Use `@nx/angular:component` and `@nx/angular:service` directly inside `libs/web/features/src/lib/<slice>/`:

```bash
# Dashboard slice
npx nx g @nx/angular:component libs/web/features/src/lib/dashboard/pages/dashboard-page --style=css
npx nx g @nx/angular:service libs/web/features/src/lib/dashboard/data-access/dashboard

# Playground slice
npx nx g @nx/angular:component libs/web/features/src/lib/playground/pages/playground-page --style=css
npx nx g @nx/angular:service libs/web/features/src/lib/playground/data-access/playground

# Auth slice (login & register sub-slices)
npx nx g @nx/angular:component libs/web/features/src/lib/auth/login/login-page --style=css
npx nx g @nx/angular:component libs/web/features/src/lib/auth/register/register-page --style=css
npx nx g @nx/angular:service libs/web/features/src/lib/auth/data-access/auth

```

### Step 3: Generate Cross-Cutting Pieces Inside `libs/web/core`

```bash
npx nx g @nx/angular:guard libs/web/core/src/lib/guards/auth --functional
npx nx g @nx/angular:guard libs/web/core/src/lib/guards/tenant --functional
npx nx g @nx/angular:interceptor libs/web/core/src/lib/interceptors/auth --functional
npx nx g @nx/angular:interceptor libs/web/core/src/lib/interceptors/error --functional
npx nx g @nx/angular:pipe libs/web/core/src/lib/pipes/relative-time

```

### Step 4: Generate Layouts & Presentational Components Inside `libs/web/ui-kit`

```bash
npx nx g @nx/angular:component libs/web/ui-kit/src/lib/layouts/app-shell-layout --style=css
npx nx g @nx/angular:component libs/web/ui-kit/src/lib/layouts/auth-layout --style=css
npx nx g @nx/angular:component libs/web/ui-kit/src/lib/components/page-header --style=css

```

_(Add `--skip-tests` to any generator command if you prefer to add unit tests selectively.)_

---

## 5. Dependency & Import Rules (Without ESLint)

Keep dependencies strictly one-directional across your three libraries:

| Library                 | Allowed Imports                                                                | Forbidden Imports                                                                        |
| ----------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| **`apps/web`**          | `@org/web-features`, `@org/web-core`, `@org/web-ui-kit`, `@org/shared/*`       | Deep internal files (`libs/web/*/src/lib/...`)                                           |
| **`@org/web-features`** | `@org/web-core`, `@org/web-ui-kit`, `@org/shared/*`                            | Cross-slice `data-access` imports (`dashboard` must not import `playground/data-access`) |
| **`@org/web-core`**     | `@org/shared/*`, `@org/web-ui-kit` (only if an error boundary/dialog needs UI) | `@org/web-features` (prevents circular auth/routing dependencies)                        |
| **`@org/web-ui-kit`**   | `@org/shared/*`, `@angular/*`, `@shadng/*`                                     | `@org/web-features`, `@org/web-core`                                                     |

### Key Recommendations

1. **Keep `libs/web/features/src/index.ts` minimal:** Export only feature route arrays (`dashboardRoutes`, `playgroundRoutes`, `authRoutes`). Never export slice-internal `data-access/` stores or helper components from `index.ts`.
2. **Keep feature slices isolated inside `features`:** Even though `dashboard`, `playground`, and `auth` share `libs/web/features`, treat each slice folder as an independent module—never import `../auth/data-access/...` from `dashboard`.
3. **Promote shared state to `core/state` only on the second consumer:** Keep slice state inside `<slice>/data-access/` by default; move it to `libs/web/core/src/lib/state/` only when two or more slices (or a guard/interceptor) need the same state.
4. **Keep `ui-kit` free of HTTP and store dependencies:** Pass data into `ui-kit` components via `input()` signals and emit user actions via `output()`, keeping layouts and ShadNG primitives portable and easy to test.
5. **Inspect dependencies visually anytime:** Run `npx nx graph` to verify the one-way dependency chain (`apps/web` -> `features` -> `core` -> `ui-kit` -> `shared`).

Inside `libs/web/features/src/lib/auth/`, treat each user flow (`login`, `register`, `forgot-password`, `confirm-password`) as its own **sub-slice** with its own page component and local form/UI state, while keeping shared auth HTTP calls and error mapping in `auth/data-access/` (and promoting active user session/tokens to `libs/web/core` so guards and interceptors can read them).

### 1. Folder Structure (`libs/web/features/src/lib/auth`)

```text
libs/web/features/src/lib/auth/
├── auth.routes.ts                         # Lazy routes for login, register, forgot-password, confirm-password
├── login/                                 # SUB-SLICE 1: Login
│   ├── login-page/
│   │   ├── login-page.ts
│   │   ├── login-page.html
│   │   └── login-page.css
│   └── login.store.ts                     # Optional local SignalStore (submitting, errorMessage)
├── register/                              # SUB-SLICE 2: Register
│   ├── register-page/
│   │   ├── register-page.ts
│   │   ├── register-page.html
│   │   └── register-page.css
│   └── register.store.ts
├── forgot-password/                       # SUB-SLICE 3: Forgot Password
│   ├── forgot-password-page/
│   │   ├── forgot-password-page.ts
│   │   ├── forgot-password-page.html
│   │   └── forgot-password-page.css
│   └── forgot-password.store.ts
├── confirm-password/                      # SUB-SLICE 4: Confirm / Reset Password
│   ├── confirm-password-page/
│   │   ├── confirm-password-page.ts
│   │   ├── confirm-password-page.html
│   │   └── confirm-password-page.css
│   └── confirm-password.store.ts
├── components/                            # Auth-only shared UI (e.g., password-strength-meter, social-auth-buttons)
└── data-access/                           # Auth slice API & error mappers (private to auth)
    ├── auth-api.service.ts                # HTTP calls: login(), register(), forgotPassword(), confirmPassword()
    └── auth-error.mapper.ts               # Maps API error codes to user-friendly form messages

```

_(Note: Keep **current user & token state** in `libs/web/core/src/lib/state/session.store.ts`. When `LoginPage` or `RegisterPage` succeeds via `AuthApiService`, it updates `SessionStore` in `core` so `authGuard` and `authInterceptor` immediately see the authenticated session without importing `features/auth`.)_

---

### 2. CLI Commands to Generate the Sub-Slices

Run these from your Nx workspace root:

```bash
# Sub-slice pages
npx nx g @nx/angular:component libs/web/features/src/lib/auth/login/login-page --style=css
npx nx g @nx/angular:component libs/web/features/src/lib/auth/register/register-page --style=css
npx nx g @nx/angular:component libs/web/features/src/lib/auth/forgot-password/forgot-password-page --style=css
npx nx g @nx/angular:component libs/web/features/src/lib/auth/confirm-password/confirm-password-page --style=css

# Auth slice API service (private to auth/data-access)
npx nx g @nx/angular:service libs/web/features/src/lib/auth/data-access/auth-api

```

---

### 3. Wiring `auth.routes.ts` and `ng-admin`

Define all four sub-slice routes in `libs/web/features/src/lib/auth/auth.routes.ts`:

```ts
import { Routes } from '@angular/router';

export const authRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login-page/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    loadComponent: () => import('./register/register-page/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./forgot-password/forgot-password-page/forgot-password-page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'confirm-password',
    loadComponent: () => import('./confirm-password/confirm-password-page/confirm-password-page').then((m) => m.ConfirmPasswordPage),
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
];
```

In `ng-admin`'s `app.routes.ts`, wrap `authRoutes` with your `AuthLayout` from `ui-kit` and `guestGuard` from `core` (so already-logged-in users are redirected to `/dashboard`):

```ts
{
  path: 'auth',
  component: AuthLayout,
  canActivate: [guestGuard],
  loadChildren: () =>
    import('@org/web-features').then((m) => m.authRoutes),
}

```

### Why This Split Works Cleanly

- **Each sub-slice stays small and independent:** Changing `confirm-password` (for example, reading a `?token=` query param) never touches `login` or `register`.
- **No duplicate HTTP boilerplate:** All four sub-slices share `AuthApiService` and Zod contracts from `libs/shared/contracts` (`LoginSchema`, `RegisterSchema`, `ForgotPasswordSchema`, `ConfirmPasswordSchema`).
- **Zero circular dependencies:** `SessionStore` lives in `@org/web-core`, so `authGuard`, `guestGuard`, and `authInterceptor` never import anything from `@org/web-features`.
