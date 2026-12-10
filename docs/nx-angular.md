# Angular in Nx: Instructions and Most Used Commands

Uses the `@nx/angular` plugin. Run all commands from the workspace root with `npx nx ...`.

---

## 1. Setup

```bash
npx nx add @nx/angular
```

Requirements:

- A recent Node.js LTS
- A workspace **without** TypeScript project references (use the `angular-monorepo` preset when creating the workspace). Otherwise you get: *"The @nx/angular plugin doesn't support the existing TypeScript setup"*.

---

## 2. Create an application

```bash
npx nx g @nx/angular:app apps/frontend --dry-run
npx nx g @nx/angular:app apps/frontend
```

Typical choices:

| Question | Suggestion |
|---|---|
| Stylesheet | CSS or SCSS |
| Bundler | esbuild |
| SSR / prerendering | No (add later if needed) |
| Unit test runner | Default offered (Vitest or Jest) |
| E2E | Playwright, or None |
| Standalone components | Yes (default in modern Angular) |

---

## 3. Run, build, test

```bash
npx nx serve frontend                     # http://localhost:4200
npx nx serve frontend --port=4300
npx nx build frontend                     # development build
npx nx build frontend -c production       # production build -> dist/apps/frontend
npx nx test frontend
npx nx test frontend --watch
npx nx lint frontend
npx nx e2e frontend-e2e
```

---

## 4. Generate code

Use the project name and path. Add `--dry-run` to preview.

### Components

```bash
npx nx g @nx/angular:component apps/frontend/src/app/users/user-list/user-list
npx nx g @nx/angular:component user-list --path=apps/frontend/src/app/users --standalone
```

Useful flags: `--inline-template`, `--inline-style`, `--change-detection=OnPush`, `--skip-tests`.

### Other building blocks

```bash
npx nx g @nx/angular:service apps/frontend/src/app/users/users
npx nx g @nx/angular:directive apps/frontend/src/app/shared/highlight
npx nx g @nx/angular:pipe apps/frontend/src/app/shared/format-date
npx nx g @nx/angular:guard apps/frontend/src/app/auth/auth
npx nx g @nx/angular:interceptor apps/frontend/src/app/core/auth
```

> The exact generators and arguments can vary slightly between versions. Check with:
> ```bash
> npx nx list @nx/angular
> npx nx g @nx/angular:component --help
> ```

### Libraries (shared code)

```bash
npx nx g @nx/angular:library libs/shared/ui --standalone
npx nx g @nx/angular:library libs/frontend/feature-users
```

Libraries are imported via a path alias, for example:

```ts
import { UserCardComponent } from '@nxapp/shared/ui';
```

Check the real alias in `tsconfig.base.json`.

---

## 5. Suggested folder layout

```
apps/
  frontend/
    src/app/
      core/        # singleton services, interceptors, guards
      features/    # feature areas (users, orders, ...)
      shared/      # app-local shared bits
libs/
  shared/
    ui/            # reusable components
    util/          # helpers
    data-access/   # API services, models
```

Keep apps thin and move reusable logic to libs.

---

## 6. Calling a NestJS backend (proxy)

Avoid CORS problems in development with a proxy. Create `apps/frontend/proxy.conf.json`:

```json
{
  "/api": {
    "target": "http://localhost:3000",
    "secure": false,
    "changeOrigin": true
  }
}
```

Reference it in `apps/frontend/project.json` under the `serve` target:

```json
"serve": {
  "options": {
    "proxyConfig": "apps/frontend/proxy.conf.json"
  }
}
```

Then call the API with relative URLs:

```ts
this.http.get('/api/users');
```

Remember to provide HTTP in `app.config.ts`:

```ts
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(appRoutes), provideHttpClient()],
};
```

---

## 7. Environments and configuration

- Build configurations live in `project.json` (`development`, `production`).
- Use `-c <name>` to select one.
- For environment values, either use Angular file replacements or load a runtime `config.json` from `public/` (preferred for values that differ per deployment).

---

## 8. Testing

```bash
npx nx test frontend
npx nx test frontend --code-coverage
npx nx affected -t test
```

---

## 9. Module boundaries (optional but recommended)

Add tags in each `project.json`:

```json
"tags": ["type:app", "scope:frontend"]
```

Then restrict imports in the ESLint `@nx/enforce-module-boundaries` rule, for example: apps may import features, features may import ui and data-access, ui may import only util.

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| Plugin refuses TS setup | Recreate workspace with `angular-monorepo` preset |
| Strange stale errors | `npx nx reset` |
| Version mismatch after upgrade | `npx nx migrate latest`, `npm install`, `npx nx migrate --run-migrations` |
| Port 4200 busy | `npx nx serve frontend --port=4300` |
| CORS errors in dev | Use the proxy config above |

---

## 11. Cheat sheet

| Goal | Command |
|---|---|
| Add plugin | `npx nx add @nx/angular` |
| New app | `npx nx g @nx/angular:app apps/frontend` |
| New component | `npx nx g @nx/angular:component <path>` |
| New library | `npx nx g @nx/angular:library libs/<name>` |
| Serve | `npx nx serve frontend` |
| Prod build | `npx nx build frontend -c production` |
| Unit tests | `npx nx test frontend` |
| Lint | `npx nx lint frontend` |
| Preview any generator | add `--dry-run` |
