# Nx Folder Structure: Best Practices

How to organize `apps/`, `libs/` and `packages/` in an Nx workspace, with a focus on an Angular + NestJS project.

---

## 1. Overview

| Folder | Contains | Rule of thumb |
|---|---|---|
| `apps/` | Things you **deploy or run** (Angular app, Nest API, e2e projects) | Thin: wiring, routing, config, bootstrapping |
| `libs/` | Everything else: features, UI, data access, utilities, shared types | Where most of your code lives |
| `packages/` | Independently **publishable or standalone packages** | Usually not needed in an integrated workspace |

---

## 2. apps/

An app is an entry point that gets built and deployed. It should contain very little logic:

- Bootstrapping (`main.ts`)
- Routing and top-level providers
- Environment and runtime configuration
- Assembling features that live in libs

Example:

```
apps/
  frontend/        # Angular app
  frontend-e2e/    # e2e tests for the frontend
  backend/         # NestJS API
  backend-e2e/     # e2e tests for the backend
```

**Warning sign:** if you write business logic or reusable components inside an app, move them to a lib.

---

## 3. libs/

Libs hold the real code. Organize them by **scope** (domain or app) and **type** (what the lib does).

### Lib types

| Type | Purpose | May depend on |
|---|---|---|
| `feature` | Smart components, pages, use-cases for a domain | ui, data-access, util |
| `ui` | Presentational, reusable components with no data fetching | util |
| `data-access` | API services, state management, HTTP calls | util |
| `util` | Pure helpers, validators, formatters | only other util |

### Example layout

```
libs/
  frontend/
    users/
      feature/        # user pages and containers
      data-access/    # UsersApiService, state
      ui/             # user-card, user-form
  backend/
    users/            # Nest module, controller, service
    database/         # DB module / data access
  shared/
    models/           # DTOs and interfaces used by BOTH frontend and backend
    util/             # framework-agnostic helpers
```

The `shared/models` lib is a key benefit of a monorepo: one definition of `User`, used by Angular and Nest, so the API contract cannot drift.

---

## 4. packages/

The meaning depends on the workspace style:

| Style | Uses | Notes |
|---|---|---|
| **Integrated** (required for Angular) | `apps/` and `libs/` | Normally no `packages/` folder |
| **Package-based** (npm/pnpm workspaces, TS project references) | `packages/` often replaces `libs/` | Each folder is a real npm package with its own `package.json` |

Use `packages/` or a publishable lib when you want to:

- Publish something to npm (UI kit, SDK)
- Share code with other repositories

For a single Angular + Nest project, skip `packages/`. If you later need to publish a library, generate it as publishable:

```bash
npx nx g @nx/js:lib libs/shared/sdk --publishable --importPath=@myorg/sdk
```

---

## 5. Best practices

1. **Keep apps thin, put code in libs.** This enables caching, `affected` and reuse.
2. **Do not over-split early.** Start with a few libs per domain. Extract a lib when code is reused, a domain grows, or you want to enforce a boundary. Dozens of tiny libs add overhead without benefit.
3. **Enforce boundaries with tags** (see section 6).
4. **Separate by platform.** Angular code must never import Nest libs, and the reverse. Only `shared/*` libs (framework-agnostic, no Angular or Nest imports) may be used by both.
5. **Organize by domain, not only by technical layer.** `libs/frontend/users/...` scales better than one giant `libs/components`.
6. **Expose a public API per lib.** Only what is exported from `index.ts` is public. Import through the path alias, never via deep relative paths into another lib.
7. **Avoid circular dependencies.** Use `npx nx graph` to spot them. Boundary rules prevent most of them.
8. **Use consistent names.** For example `frontend-users-feature` or `shared-models` keep the graph readable and tags predictable.
9. **Prefer generating over hand-creating.** Use `nx g ... --dry-run` so config, aliases and tsconfig stay consistent.

---

## 6. Enforcing boundaries with tags

Tag each project in its `project.json`:

```json
{
  "name": "frontend-users-feature",
  "tags": ["scope:users", "type:feature", "platform:web"]
}
```

Suggested tag dimensions:

| Dimension | Values |
|---|---|
| `type` | `app`, `feature`, `ui`, `data-access`, `util` |
| `platform` | `web`, `api`, `shared` |
| `scope` | domain name, for example `users`, `orders`, `shared` |

Configure the `@nx/enforce-module-boundaries` ESLint rule (in `eslint.config.mjs` or `.eslintrc.json`, depending on your setup):

```json
{
  "@nx/enforce-module-boundaries": [
    "error",
    {
      "enforceBuildableLibDependency": true,
      "allow": [],
      "depConstraints": [
        { "sourceTag": "type:app", "onlyDependOnLibsWithTags": ["type:feature", "type:ui", "type:data-access", "type:util"] },
        { "sourceTag": "type:feature", "onlyDependOnLibsWithTags": ["type:ui", "type:data-access", "type:util"] },
        { "sourceTag": "type:ui", "onlyDependOnLibsWithTags": ["type:util"] },
        { "sourceTag": "type:data-access", "onlyDependOnLibsWithTags": ["type:util"] },
        { "sourceTag": "type:util", "onlyDependOnLibsWithTags": ["type:util"] },
        { "sourceTag": "platform:web", "onlyDependOnLibsWithTags": ["platform:web", "platform:shared"] },
        { "sourceTag": "platform:api", "onlyDependOnLibsWithTags": ["platform:api", "platform:shared"] },
        { "sourceTag": "platform:shared", "onlyDependOnLibsWithTags": ["platform:shared"] }
      ]
    }
  ]
}
```

Check that the rule applies with `npx nx lint <project>`. A violating import will fail linting.

---

## 7. Public API and path aliases

Each lib exports through its `src/index.ts`:

```ts
// libs/shared/models/src/index.ts
export * from './lib/user';
```

Aliases live in `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@nxapp/shared/models": ["libs/shared/models/src/index.ts"]
    }
  }
}
```

Usage:

```ts
import { User } from '@nxapp/shared/models';   // good
import { User } from '../../../libs/shared/models/src/lib/user';   // avoid
```

The alias prefix (`@nxapp`) is an example. Use your workspace's own prefix.

---

## 8. Scaffolding example for Angular + NestJS

```bash
# Apps
npx nx g @nx/angular:app apps/frontend
npx nx g @nx/nest:app apps/backend

# Shared
npx nx g @nx/js:lib libs/shared/models
npx nx g @nx/js:lib libs/shared/util

# Frontend domain
npx nx g @nx/angular:library libs/frontend/users/feature
npx nx g @nx/angular:library libs/frontend/users/data-access
npx nx g @nx/angular:library libs/frontend/users/ui

# Backend domain
npx nx g @nx/nest:library libs/backend/users
```

Add `--dry-run` first, and check `npx nx g <generator> --help` for options such as `--tags`, `--directory` and `--importPath`, since they can vary by version.

---

## 9. When to create a new lib

Create one when:

- Code is used by more than one app or feature
- A domain is large enough to deserve clear ownership
- You need a boundary (for example, "UI must not call the API")
- You want faster builds and tests through `affected` and caching

Do not create one when:

- The code is used in exactly one place and is small
- You are only splitting files for tidiness (use folders inside the lib instead)

---

## 10. Quick checklist

- [ ] Apps contain only wiring and configuration
- [ ] Logic lives in libs, grouped by domain
- [ ] Every lib has a type tag and a platform tag
- [ ] Boundary rule is configured and `nx lint` passes
- [ ] Shared types live in `libs/shared/models`
- [ ] Imports go through path aliases and `index.ts`
- [ ] `nx graph` shows no cycles
- [ ] No `packages/` folder unless you publish something
