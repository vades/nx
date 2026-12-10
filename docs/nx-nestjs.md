# NestJS in Nx: Instructions and Most Used Commands

Uses the `@nx/nest` plugin. Run all commands from the workspace root with `npx nx ...`.

---

## 1. Setup

```bash
npx nx add @nx/nest
```

---

## 2. Create an application

```bash
npx nx g @nx/nest:app apps/backend --dry-run
npx nx g @nx/nest:app apps/backend
```

Pick a unit test runner and e2e option when asked. The generated app contains `main.ts`, `app.module.ts`, `app.controller.ts` and `app.service.ts`.

By default the API is served at `http://localhost:3000/api` (global prefix `api`).

---

## 3. Run, build, test

```bash
npx nx serve backend                      # dev mode with watch/rebuild
npx nx build backend                      # build -> dist/apps/backend
npx nx build backend -c production
npx nx test backend
npx nx lint backend
npx nx e2e backend-e2e
```

Run the built output:

```bash
node dist/apps/backend/main.js
```

Run frontend and backend together:

```bash
npx nx run-many -t serve -p frontend backend
```

---

## 4. Generate code

Nest generators are available via `@nx/nest`. Pass the project with `--project`.

```bash
npx nx g @nx/nest:module users --project=backend
npx nx g @nx/nest:controller users --project=backend
npx nx g @nx/nest:service users --project=backend
npx nx g @nx/nest:resource users --project=backend     # module + controller + service (+ DTOs/entity, if supported)
npx nx g @nx/nest:guard auth --project=backend
npx nx g @nx/nest:interceptor logging --project=backend
npx nx g @nx/nest:pipe parse-id --project=backend
npx nx g @nx/nest:filter http-exception --project=backend
```

> Available generators and options can differ by version. Check:
> ```bash
> npx nx list @nx/nest
> npx nx g @nx/nest:resource --help
> ```

### Libraries

```bash
npx nx g @nx/nest:library libs/backend/users
```

---

## 5. Typical module structure

```
apps/backend/src/app/
  app.module.ts
  users/
    users.module.ts
    users.controller.ts
    users.service.ts
    dto/
      create-user.dto.ts
      update-user.dto.ts
    entities/
      user.entity.ts
```

Remember to import each new module in `AppModule` (generators usually do this automatically).

---

## 6. Core Nest concepts in 30 seconds

```ts
// users.controller.ts
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }
}
```

```ts
// users.service.ts
@Injectable()
export class UsersService {
  findAll() { return []; }
}
```

| Piece | Purpose |
|---|---|
| Module | Groups related controllers and providers |
| Controller | Handles HTTP routes |
| Provider / Service | Business logic, injected via DI |
| Guard | Authorization / access checks |
| Pipe | Validation and transformation |
| Interceptor | Cross-cutting logic around handlers |
| Filter | Exception handling |

---

## 7. Validation, config, docs (common add-ons)

Install:

```bash
npm install class-validator class-transformer @nestjs/config @nestjs/swagger
```

Enable validation in `main.ts`:

```ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
```

Config from `.env`:

```ts
ConfigModule.forRoot({ isGlobal: true })
```

Swagger (API docs) in `main.ts`:

```ts
const config = new DocumentBuilder().setTitle('API').setVersion('1.0').build();
const document = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('docs', app, document);
```

Never commit `.env` files with secrets. Add `.env` to `.gitignore`.

---

## 8. Sharing types between Angular and Nest

Create a shared library and put DTO interfaces there:

```bash
npx nx g @nx/js:lib libs/shared/models
```

```ts
// libs/shared/models/src/lib/user.ts
export interface User { id: string; name: string; }
```

Import in both apps:

```ts
import { User } from '@nxapp/shared/models';
```

Check the real alias in `tsconfig.base.json`. This keeps frontend and backend types in sync.

---

## 9. Connecting with the Angular frontend

- Backend serves under `/api` on port 3000.
- Frontend uses a dev proxy (`/api` -> `http://localhost:3000`) as described in the Angular guide.
- If you do not use a proxy, enable CORS in `main.ts`:
  ```ts
  app.enableCors({ origin: 'http://localhost:4200' });
  ```

---

## 10. Database (quick pointers)

| Option | Install |
|---|---|
| TypeORM | `npm i @nestjs/typeorm typeorm pg` |
| Prisma | `npm i prisma @prisma/client` then `npx prisma init` |
| Mongoose | `npm i @nestjs/mongoose mongoose` |

Pick one and wrap it in its own module or library (for example `libs/backend/data-access`).

---

## 11. Testing

```bash
npx nx test backend
npx nx test backend --watch
npx nx test backend --code-coverage
npx nx affected -t test
```

Controllers and services are easy to unit test using Nest's `Test.createTestingModule`.

---

## 12. Troubleshooting

| Problem | Fix |
|---|---|
| Port 3000 busy | Set `PORT` env var or change it in `main.ts` |
| Stale or odd build errors | `npx nx reset` |
| Dependency injection error ("can't resolve dependencies") | Check the provider is listed in the module's `providers` and the module is imported |
| 404 on routes | Remember the global prefix: `/api/...` |
| CORS errors | Use the Angular proxy or `app.enableCors()` |

---

## 13. Cheat sheet

| Goal | Command |
|---|---|
| Add plugin | `npx nx add @nx/nest` |
| New app | `npx nx g @nx/nest:app apps/backend` |
| New resource | `npx nx g @nx/nest:resource users --project=backend` |
| Serve | `npx nx serve backend` |
| Build | `npx nx build backend -c production` |
| Tests | `npx nx test backend` |
| Lint | `npx nx lint backend` |
| Frontend + backend | `npx nx run-many -t serve -p frontend backend` |
| Preview any generator | add `--dry-run` |
