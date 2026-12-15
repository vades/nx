# Vertical Slice Architecture (VSA) in Nx & NestJS (Example: `auth` API)

**Stack:** Nx Monorepo · NestJS · Zod (`libs/shared/contracts`) · PostgreSQL (`Prisma` + `pg`) · TypeScript Path Aliases (No ESLint required)

---

## 1. Core Principles of Vertical Slice Architecture in NestJS

Instead of splitting your backend into global horizontal folders (`controllers/`, `services/`, `repositories/`, `dtos/`), **Vertical Slice Architecture** organizes code by **business capability and individual use cases**:

1. **Each domain feature is an Nx NestJS library (`libs/api/features/<domain>`):** `auth`, `rag`, and `tenants` each live in their own NestJS library exporting a single NestJS module (`AuthApiModule`, `RagApiModule`) registered in `apps/api/src/app/app.module.ts`.
2. **Inside each feature library, group by use-case slice (`register/`, `login/`, `refresh-token/`):** Each slice holds its own controller (or route handler), use-case service/handler, and validation schema—so modifying `register` never forces you to touch `login`.
3. **Cross-cutting primitives live in `libs/api/common` (backend-shared) and `libs/shared/*` (monorepo-shared):** Just as `libs/shared/*` holds contracts and utilities shared across both `web` and `api`, `libs/api/common` holds NestJS-specific cross-cutting pieces (`guards`, `pipes`, `filters`, `decorators`) reused across multiple backend feature slices.
4. **Database & infrastructure stay isolated in shared backend libraries:** Prisma client, `pg.Pool`, and low-level infrastructure live in `libs/api/storage`, while AI orchestration lives in `libs/api/rag-core`.
5. **Request/Response contracts live in `libs/shared/contracts`:** Zod schemas and TypeScript DTOs are shared directly between `libs/web/features/*` and `libs/api/features/*` without duplicating types.

---

## 2. Monorepo Folder Structure (`libs/api`)

```text
apps/
└── api/                                            # Thin NestJS host (bootstrap, global pipes/filters, AppModule)
    └── src/
        ├── main.ts                                 # App bootstrap, CORS, global validation/exception setup
        └── app/
            └── app.module.ts                       # Imports AuthApiModule, RagApiModule, StorageModule

libs/
├── shared/
│   ├── contracts/                                  # Monorepo-shared Zod schemas & DTOs (RegisterSchema, LoginSchema, etc.)
│   └── utils/                                      # Monorepo-shared pure framework-agnostic helpers
└── api/
    ├── features/                                   # VERTICAL SLICES (Business Domains)
    │   ├── auth/                                   # @org/api-feature-auth
    │   │   └── src/
    │   │       ├── index.ts                        # Exports ONLY AuthApiModule (and public auth tokens/types if needed)
    │   │       └── lib/
    │   │           ├── auth-api.module.ts          # Registers slice controllers, providers, and JwtModule
    │   │           ├── register/                   # VERTICAL SLICE 1: User + Tenant Registration
    │   │           │   ├── register.controller.ts  # POST /auth/register
    │   │           │   ├── register.handler.ts     # Creates User + Tenant + Membership, hashes password, signs tokens
    │   │           │   └── register.spec.ts
    │   │           ├── login/                      # VERTICAL SLICE 2: User Login
    │   │           │   ├── login.controller.ts     # POST /auth/login
    │   │           │   ├── login.handler.ts        # Verifies credentials, issues access/refresh tokens
    │   │           │   └── login.spec.ts
    │   │           ├── refresh-token/              # VERTICAL SLICE 3: Token Rotation
    │   │           │   ├── refresh-token.controller.ts
    │   │           │   └── refresh-token.handler.ts
    │   │           └── shared/                     # Slice-private helpers (password-hasher.service.ts, token-signer.service.ts)
    │   └── rag/                                    # @org/api-feature-rag (upload-document/, chat-stream/, delete-document/)
    ├── common/                                     # @org/api-common (Backend cross-cutting: JwtAuthGuard, TenantGuard, ZodValidationPipe, HttpExceptionFilter)
    ├── storage/                                    # @org/api-storage (PrismaService, PgPoolProvider, vector SQL repo)
    └── rag-core/                                   # @org/api-rag-core (Vercel AI SDK providers, chunking, embeddings)
```

---

## 3. Cross-Cutting Guards & Pipes (`libs/api/common`)

Cross-cutting logic applies across **many endpoints or slices** so you do not duplicate authentication, tenant isolation, or payload validation inside every controller or handler.

### Guards — "Should this request be allowed in?"

Guards run after middleware and before pipes and handlers, returning `true` or throwing `401 Unauthorized` / `403 Forbidden`:

- **`JwtAuthGuard` (Authentication):** Verifies the `Authorization: Bearer <token>` header and attaches the authenticated user payload (`userId`, `email`) to the request.
- **`TenantGuard` (Multi-Tenant Authorization):** Resolves the active tenant ID and verifies the authenticated user's membership (`TenantMembership`) in that tenant, attaching `tenantId` to the request so downstream slices stay tenant-isolated.
- **Boundary rule:** Guards check access and context—not business rules (such as quota limits or duplicate-email checks), which live inside the slice handler.

### Pipes — "Is the incoming data valid and in the right shape?"

Pipes validate and transform incoming data (`@Body()`, `@Param()`, `@Query()`) _before_ it reaches the controller method, throwing `400 Bad Request` on invalid input:

- **`ZodValidationPipe`:** Validates incoming payloads against a Zod schema from `libs/shared/contracts` (e.g., `RegisterRequestSchema` or `ChatRequestSchema`) and passes clean, typed data to the controller.
- **Boundary rule:** Pipes validate shape and types—not database state.

### Request Execution Flow

```text
Incoming HTTP Request
       │
       ▼
  [ Guards ]   ──▶ JwtAuthGuard (valid token?)
       │       ──▶ TenantGuard (member of tenant?)
       ▼
   [ Pipes ]   ──▶ ZodValidationPipe (body matches schema?)
       │
       ▼
[ Controller ] ──▶ Thin HTTP adapter; passes validated payload + user/tenant to handler
       │
       ▼
 [ Handler ]   ──▶ Pure slice business logic (DB transaction, pgvector query, AI SDK)

```

---

## 4. CLI Instructions: Scaffolding the `auth` API Slice

Run these commands from your Nx workspace root using `@nx/nest` generators:

### Step 1: Generate the Backend Libraries

```bash
# 1. Auth vertical slice feature library
npx nx g @nx/nest:lib libs/api/features/auth --name=api-feature-auth

# 2. Cross-cutting NestJS primitives (guards, decorators, Zod validation pipe, exception filters)
npx nx g @nx/nest:lib libs/api/common --name=api-common

# 3. Shared storage library (if not already created)
npx nx g @nx/js:library libs/api/storage --name=api-storage

```

### Step 2: Generate the Auth Module & Use-Case Slices

Use Nx's NestJS generators (`@nx/nest:module`, `@nx/nest:controller`, `@nx/nest:service`) targeting each vertical slice folder inside `libs/api/features/auth/src/lib/`:

```bash
# Generate the feature's root NestJS module
npx nx g @nx/nest:module libs/api/features/auth/src/lib/auth-api

# Generate Slice 1: register
npx nx g @nx/nest:controller libs/api/features/auth/src/lib/register/register --flat
npx nx g @nx/nest:service libs/api/features/auth/src/lib/register/register --flat

# Generate Slice 2: login
npx nx g @nx/nest:controller libs/api/features/auth/src/lib/login/login --flat
npx nx g @nx/nest:service libs/api/features/auth/src/lib/login/login --flat

# Generate Slice 3: refresh-token
npx nx g @nx/nest:controller libs/api/features/auth/src/lib/refresh-token/refresh-token --flat
npx nx g @nx/nest:service libs/api/features/auth/src/lib/refresh-token/refresh-token --flat

# Generate shared slice-internal helpers (password hashing & token signing)
npx nx g @nx/nest:service libs/api/features/auth/src/lib/shared/password-hasher --flat
npx nx g @nx/nest:service libs/api/features/auth/src/lib/shared/token-signer --flat

```

### Step 3: Generate Cross-Cutting Guards & Pipes in `libs/api/common`

```bash
npx nx g @nx/nest:guard libs/api/common/src/lib/guards/jwt-auth --flat
npx nx g @nx/nest:guard libs/api/common/src/lib/guards/tenant --flat
npx nx g @nx/nest:pipe libs/api/common/src/lib/pipes/zod-validation --flat
npx nx g @nx/nest:filter libs/api/common/src/lib/filters/http-exception --flat

```

---

## 5. How a Vertical Slice Works End-to-End (`register`)

Each slice follows a strict, predictable flow with zero cross-slice tangling:

1. **Contract (`libs/shared/contracts`):** Defines `RegisterRequestSchema` (`email`, `password`, `tenantName`) and `AuthResponseDto` (`accessToken`, `refreshToken`, `user`, `tenant`).
2. **Controller (`register/register.controller.ts`):** Handles **only** HTTP routing (`@Post('register')`), validates input with `ZodValidationPipe(RegisterRequestSchema)`, and delegates immediately to `RegisterHandler`.
3. **Handler (`register/register.handler.ts`):** Executes the single business transaction—checks duplicate email via `PrismaService`, hashes the password via `PasswordHasherService`, creates `Tenant` + `User` + `TenantMembership` in one Prisma transaction, and returns signed tokens from `TokenSignerService`.
4. **Module (`auth-api.module.ts`):** Registers `RegisterController`, `LoginController`, `RefreshTokenController`, their handlers, and slice-local helpers (`PasswordHasherService`, `TokenSignerService`).
5. **Public Export (`libs/api/features/auth/src/index.ts`):** Exports **only** `AuthApiModule`.

---

## 6. Dependency & Import Rules (Without ESLint)

Even without ESLint, follow this dependency table and treat every library's `src/index.ts` as its sole public boundary:

| Library                                  | Allowed Imports                               | Forbidden Imports                                                       |
| ---------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------- |
| **`apps/api`**                           | `features/*`, `storage`, `common`, `shared/*` | Internal files inside any library's `src/lib/*`                         |
| **`features/*`** (`auth`, `rag`)         | `storage`, `common`, `rag-core`, `shared/*`   | Other `features/*` libraries (`rag` cannot import `auth` internals)     |
| **`common`** (Guards, Pipes, Decorators) | `storage`, `shared/*`, `@nestjs/*`            | Any `features/*` library (prevents circular NestJS module dependencies) |
| **`storage` & `rag-core**`               | `shared/*`                                    | `features/*`, `common`                                                  |

### Key Practical Guardrails

1. **Never inject one slice's handler into another slice:** `LoginHandler` never calls `RegisterHandler`. If two slices in `auth` share logic (like password hashing or JWT signing), extract it into `libs/api/features/auth/src/lib/shared/`.
2. **Never import `features/auth` inside `libs/api/common` guards:** `JwtAuthGuard` and `TenantGuard` verify the JWT and attach `request.user` / `request.tenantId` using shared config/storage—keeping `common` completely independent of `features/auth`.
3. **Keep controllers thin (under ~30 lines):** Controllers parse HTTP params/bodies and return DTOs; all database queries and business rules belong in the slice's `*.handler.ts`.
4. **Verify workspace boundaries visually anytime:** Run `npx nx graph` to confirm `api-feature-auth` and `api-feature-rag` have zero edges between them.
