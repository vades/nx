# Vertical Slice Architecture (VSA) in Nx & Angular

**Stack:** Nx Monorepo · Angular 22 · `@ngrx/signals` · ShadNG + Tailwind CSS · TypeScript Path Aliases (No ESLint required)

---

## 1. Core Principles of Vertical Slice Architecture

Instead of organizing your frontend into horizontal technical buckets (`services/`, `models/`, `state/`, `components/`), **Vertical Slice Architecture** organizes code by **business capability / user feature**:

1. **Each feature owns its entire vertical slice:** A feature library (`dashboard`, `rag`, `auth`) contains its own routed pages, feature-specific UI components, SignalStore state, API services, and domain models inside its own `data-access/` folder.
2. **Feature `data-access` stays private by default:** Do not export feature-internal stores or services from the feature library's `src/index.ts`. Only promote state or services to `data-access-shared` when two or more slices genuinely need the same state (such as active user session or active tenant).
3. **Cross-cutting primitives live in thin shared libraries:** Reusable UI components (`ui-kit`), pure pipes (`pipelines`), route guards (`guards`), and HTTP interceptors (`interceptors`) stay stateless or depend only on `data-access-shared`.
4. **Enforce boundaries via `src/index.ts` and path aliases:** Even without ESLint, TypeScript path aliases in `tsconfig.base.json` act as strict module walls as long as you never use deep relative imports (`../../../`) across library boundaries.

---

## 2. Monorepo Folder Structure (`libs/web`)

```text
apps/
└── web/                                      # Thin application shell (routing, global providers, layout)
    └── src/app/
        ├── app.config.ts                     # Registers global interceptors, router, and providers
        └── app.routes.ts                     # Lazy-loads vertical feature slices

libs/
├── shared/
│   ├── contracts/                            # Zod schemas & shared DTOs (used by web + api)
│   └── utils/                                # Pure framework-agnostic helpers
└── web/
    ├── features/                             # VERTICAL SLICES (Business Domains)
    │   ├── dashboard/                        # @org/web-feature-dashboard
    │   │   └── src/
    │   │       ├── index.ts                  # Exports ONLY dashboardRoutes
    │   │       └── lib/
    │   │           ├── pages/                # Routed smart pages
    │   │           ├── components/           # Dashboard-only presentational widgets
    │   │           ├── data-access/          # Dashboard SignalStore, API service, error mapper
    │   │           └── dashboard.routes.ts
    │   ├── rag/                              # @org/web-feature-rag
    │   │   └── src/
    │   │       ├── index.ts                  # Exports ONLY ragRoutes
    │   │       └── lib/
    │   │           ├── pages/                # Chat page, Documents page
    │   │           ├── components/           # Chat bubble, citation card, upload dropzone
    │   │           ├── data-access/          # RagChatStore, DocumentsStore, ChatStreamService
    │   │           └── rag.routes.ts
    │   └── auth/                             # @org/web-feature-auth
    │       └── src/
    │           ├── index.ts                  # Exports ONLY authRoutes
    │           └── lib/
    │               ├── register/             # Sub-slice: register page, form, local state
    │               ├── login/                # Sub-slice: login page, form, local state
    │               ├── data-access/          # AuthApiService, auth error mapper
    │               └── auth.routes.ts
    ├── data-access-shared/                   # @org/web-data-access-shared (SessionStore, TenantStore, ThemeService)
    ├── interceptors/                         # @org/web-interceptors (authInterceptor, tenantInterceptor, errorInterceptor)
    ├── guards/                               # @org/web-guards (authGuard, guestGuard, tenantGuard)
    ├── ui-kit/                               # @org/web-ui-kit (ShadNG components, pure UI widgets)
    └── pipelines/                            # @org/web-pipelines (reusable Angular pipes)
```

---

## 3. CLI Instructions: Scaffolding the Structure

Run these commands from the workspace root to generate every library using `@nx/angular:lib`.

### Step 1: Generate Vertical Slice Feature Libraries

```bash
npx nx g @nx/angular:lib libs/web/features/dashboard \
  --name=web-feature-dashboard \
  --style=css

npx nx g @nx/angular:lib libs/web/features/rag \
  --name=web-feature-rag \
  --style=css

npx nx g @nx/angular:lib libs/web/features/auth \
  --name=web-feature-auth \
  --style=css

```

### Step 2: Generate Shared Data-Access & Cross-Cutting Libraries

```bash
# Shared cross-feature state (session, active tenant, theme)
npx nx g @nx/angular:lib libs/web/data-access-shared \
  --name=web-data-access-shared \
  --style=css

# Functional HTTP interceptors
npx nx g @nx/angular:lib libs/web/interceptors \
  --name=web-interceptors \
  --style=css

# Functional route guards
npx nx g @nx/angular:lib libs/web/guards \
  --name=web-guards \
  --style=css

# ShadNG & presentational UI components
npx nx g @nx/angular:lib libs/web/ui-kit \
  --name=web-ui-kit \
  --style=css

# Reusable Angular pipes
npx nx g @nx/angular:lib libs/web/pipelines \
  --name=web-pipelines \
  --style=css

```

### Step 3: Generate Building Blocks Inside a Slice

Use standard Nx Angular generators pointed directly at the target folder:

```bash
# Generate a routed page inside the RAG slice
npx nx g @nx/angular:component libs/web/features/rag/src/lib/pages/rag-chat-page \
  --style=css

# Generate a feature-local service inside RAG's data-access folder
npx nx g @nx/angular:service libs/web/features/rag/src/lib/data-access/chat-stream

# Generate a sub-slice component inside Auth (login & register)
npx nx g @nx/angular:component libs/web/features/auth/src/lib/login/login-page --style=css
npx nx g @nx/angular:component libs/web/features/auth/src/lib/register/register-page --style=css

# Generate a functional guard and functional interceptor
npx nx g @nx/angular:guard libs/web/guards/src/lib/auth --functional
npx nx g @nx/angular:interceptor libs/web/interceptors/src/lib/auth --functional

```

---

## 4. Dependency & Import Rules (Without ESLint)

Because you are not using ESLint, follow these four rules to keep slices decoupled and prevent circular dependencies:

| Library                                       | Allowed Imports                                                                    | Forbidden Imports                                            |
| --------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **`apps/web`**                                | `features/*`, `data-access-shared`, `guards`, `interceptors`, `ui-kit`, `shared/*` | Internal files inside any library's `src/lib/*`              |
| **`features/*`** (`dashboard`, `rag`, `auth`) | `data-access-shared`, `ui-kit`, `pipelines`, `shared/*`                            | Other `features/*` libraries (`rag` cannot import `auth`)    |
| **`guards` & `interceptors**`                 | `data-access-shared`, `shared/*`                                                   | Any `features/*` library (prevents circular auth loops)      |
| **`data-access-shared`**                      | `shared/*`                                                                         | `features/*`, `guards`, `interceptors`, `ui-kit`             |
| **`ui-kit` & `pipelines**`                    | `shared/*`, `@angular/*`, `@shadng/*`                                              | `features/*`, `data-access-shared`, `guards`, `interceptors` |

### Key Practical Guardrails

1. **Treat `src/index.ts` as a strict public API:**

- In `libs/web/features/*/src/index.ts`, export **only** the route array (e.g., `export * from './lib/rag.routes';`).
- Never export `lib/data-access/*` from a feature's `src/index.ts`.

2. **Always import via workspace path aliases:**

- Import `@org/web-ui-kit` or `@org/web-data-access-shared`—never write relative paths like `../../../ui-kit/src/lib/...`.

3. **Promote state only on the second consumer:**

- Keep `RagChatStore` inside `features/rag/src/lib/data-access/`. Only move state into `data-access-shared` when at least two separate features need to read or mutate it.

4. **Visualize dependencies anytime with Nx Graph:**

- Run `npx nx graph` to inspect your workspace dependency diagram in the browser and verify that no feature slice points to another feature slice.
