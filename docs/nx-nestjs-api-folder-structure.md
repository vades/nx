# Nx + NestJS API: Folder Structure & Conventions

Developer documentation for organizing a NestJS API in an Nx monorepo, using an **auth API** as the running example. It is the backend counterpart of the Angular structure guide and uses the same scope/type/tag approach.

---

## Table of Contents

1. [Core Principle](#1-core-principle-thin-app-fat-libs)
2. [Library Types](#2-library-types)
3. [High-Level Structure](#3-high-level-structure)
4. [Where Things Go](#4-where-things-go)
5. [Anatomy of a Library](#5-anatomy-of-a-library)
6. [Public vs Private](#6-public-vs-private-what-actually-enforces-it)
7. [Naming Conventions](#7-naming-conventions)
8. [Enforcing Boundaries with Tags](#8-enforcing-boundaries-with-tags)
9. [Complete Example: `auth` API](#9-complete-example-auth-api)
10. [Wiring It Together (Code)](#10-wiring-it-together-code)
11. [Request Lifecycle & Cross-Cutting Concerns](#11-request-lifecycle--cross-cutting-concerns)
12. [Generator Commands](#12-generator-commands)
13. [Practical Tips](#13-practical-tips)
14. [Pragmatic Simplification for Small Projects](#14-pragmatic-simplification-for-small-projects)

---

## 1. Core Principle: Thin App, Fat Libs

- `apps/api` is a thin shell: `main.ts` (bootstrap), `AppModule` (composes domain modules), global providers.
- `libs/` contains the actual business code, organized by **scope** (domain: `auth`, `users`, `orders`, `shared`) and **type** (role of the lib).
- Inside a lib, follow standard NestJS layering:

```
Controller  →  Service (business logic)  →  Repository (data access)
 (HTTP)         (no HTTP, no DB details)     (no business rules)
```

Controllers stay thin: validate input via DTOs, call a service, return a result. Services never touch `Request`/`Response`. Repositories hide the ORM (Prisma, TypeORM, MikroORM).

---

## 2. Library Types

| Type | Purpose | Can depend on |
|---|---|---|
| `feature` | Nest module, controllers, services, strategies, DTOs, domain exceptions | feature, data-access, util, contracts |
| `data-access` | Entities/schemas, repositories, DB module for the domain | data-access, util, contracts |
| `util` | Stateless helpers: guards, decorators, pure functions, constants, types | util, contracts |
| `contracts` | Request/response interfaces and enums shared with the frontend (no Nest imports) | contracts |
| `testing` | Mocks, fixtures, test helpers | data-access, util, contracts |

A second tag dimension, **platform**, keeps backend code out of the browser bundle:

| Platform tag | Meaning |
|---|---|
| `platform:node` | Uses Nest, Node APIs, DB drivers. Never imported by Angular. |
| `platform:browser` | Angular-only code. |
| `platform:shared` | Pure TypeScript (contracts, enums). Safe on both sides. |

---

## 3. High-Level Structure

```
apps/
  api/
    src/
      main.ts
      app/
        app.module.ts
        app.controller.ts          (health / root, optional)
    project.json
  api-e2e/                         HTTP-level end-to-end tests

libs/
  auth/                            see section 9
  users/
    feature-users/
    data-access/
    contracts/
  orders/
    feature-orders/
    data-access/
    contracts/
  shared/
    data-access/                   DatabaseModule, ORM service, base repository, migrations
    util/                          global filter, logging interceptor, pipes, pagination helpers
    config/                        env validation, config loaders
    feature-mail/                  MailModule + MailService
    contracts/                     ErrorResponse, Pagination, shared enums
    testing/

.env / .env.example                at workspace root, validated at startup
```

---

## 4. Where Things Go

| Thing | Location |
|---|---|
| **Module** (`*.module.ts`) | `<domain>/feature-<name>/src/lib/` |
| **Controllers** | `<domain>/feature-<name>/src/lib/controllers/` |
| **Services** (business logic) | `<domain>/feature-<name>/src/lib/services/` |
| **DTOs** (class-validator classes) | `<domain>/feature-<name>/src/lib/dto/` |
| **Passport strategies** | `<domain>/feature-<name>/src/lib/strategies/` |
| **Guards** (reusable by other domains) | `<domain>/util/src/lib/guards/` |
| **Guards** (domain-internal) | `<domain>/feature-<name>/src/lib/guards/` |
| **Custom decorators** (`@Public`, `@Roles`, `@CurrentUser`) | `<domain>/util/src/lib/decorators/` |
| **Entities / schemas** | `<domain>/data-access/src/lib/entities/` |
| **Repositories** | `<domain>/data-access/src/lib/repositories/` |
| **Migrations / seeds** | `shared/data-access` (or `apps/api/src/migrations`) |
| **Domain exceptions** | `<domain>/feature-<name>/src/lib/errors/` |
| **Global exception filter** | `shared/util/src/lib/filters/` |
| **Interceptors** (logging, timeout, response mapping) | `shared/util/src/lib/interceptors/` |
| **Pipes** | `shared/util` (generic) or `<domain>/util` (domain-specific) |
| **Middleware** | `shared/util/src/lib/middleware/` |
| **Config** (`registerAs`, env validation) | `<domain>/feature-<name>/src/lib/config/`; global env schema in `shared/config` |
| **Events** (EventEmitter2 payloads) | `<domain>/feature-<name>/src/lib/events/`, public types in `contracts` |
| **JWT payload / authenticated-user types** | `<domain>/util/src/lib/types/` |
| **API request/response types** (shared with Angular) | `<domain>/contracts` |
| **Mocks, fixtures, test factories** | `<domain>/testing` |

---

## 5. Anatomy of a Library

```
libs/auth/feature-auth/
  project.json
  tsconfig.json
  src/
    index.ts        <- public API (barrel file)
    lib/            <- implementation
      ...
```

- **`src/index.ts`** is the only entry point other projects may import from.
- **`src/lib/`** holds implementation. It is the Nx generator default, not a requirement. Keep it for consistency.
- Inside `src/lib/`, group by purpose (`controllers/`, `services/`, `dto/`, `strategies/`, `errors/`, `config/`).

---

## 6. Public vs Private: What Actually Enforces It

There are **three** separate mechanisms in a Nest + Nx codebase. Do not confuse them.

| Mechanism | Controls | Where |
|---|---|---|
| `src/index.ts` exports | What other **libraries/apps** can import (TypeScript level) | each lib |
| Nx tags + `enforce-module-boundaries` | Which libs may depend on which (lint level) | ESLint config |
| Nest `exports: []` in `@Module` | Which **providers** other Nest modules can inject (DI level) | each module |

Example: `TokenService` is a provider in `AuthModule` but **not** in `exports`, so no other module can inject it, even if some file re-exported the class from `index.ts`. `AuthService` is exported, so other modules importing `AuthModule` can inject it.

Folders alone prevent nothing.

---

## 7. Naming Conventions

**Files:** kebab-case with the Nest suffix pattern `name.type.ts`.

| Kind | File | Class |
|---|---|---|
| Module | `auth.module.ts` | `AuthModule` |
| Controller | `auth.controller.ts` | `AuthController` |
| Service | `token.service.ts` | `TokenService` |
| Guard | `jwt-auth.guard.ts` | `JwtAuthGuard` |
| Strategy | `jwt.strategy.ts` | `JwtStrategy` |
| DTO | `login.dto.ts` | `LoginDto` |
| Entity | `refresh-token.entity.ts` | `RefreshTokenEntity` |
| Repository | `refresh-token.repository.ts` | `RefreshTokenRepository` |
| Decorator | `current-user.decorator.ts` | `CurrentUser` |
| Filter | `all-exceptions.filter.ts` | `AllExceptionsFilter` |
| Interceptor | `logging.interceptor.ts` | `LoggingInterceptor` |
| Pipe | `parse-uuid.pipe.ts` | `ParseUuidPipe` |
| Exception | `auth.exceptions.ts` | `InvalidCredentialsException` |
| Config | `auth.config.ts` | `authConfig` |
| Constants | `auth.constants.ts` | `AUTH_COOKIE_NAME` |

**Libraries:** `<scope>-<type>-<name>`, e.g. `auth-feature-auth`, `auth-data-access`.
**Import paths:** `@my-org/auth/feature-auth`, `@my-org/auth/util`.
**Routes:** kebab-case, plural nouns for resources, verbs only for actions: `/auth/forgot-password`, `/orders/:id`. Prefix and version globally: `/api/v1/...`.
**Error codes:** `UPPER_SNAKE_CASE` prefixed by domain: `AUTH_INVALID_CREDENTIALS`.
**Env variables:** `UPPER_SNAKE_CASE`, grouped by prefix: `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL`.

---

## 8. Enforcing Boundaries with Tags

Tag every library in `project.json`:

```json
"tags": ["scope:auth", "type:feature", "platform:node"]
```

ESLint config for `@nx/enforce-module-boundaries`:

```js
depConstraints: [
  // Type constraints
  { sourceTag: 'type:feature',     onlyDependOnLibsWithTags: ['type:feature', 'type:data-access', 'type:util', 'type:contracts'] },
  { sourceTag: 'type:data-access', onlyDependOnLibsWithTags: ['type:data-access', 'type:util', 'type:contracts'] },
  { sourceTag: 'type:util',        onlyDependOnLibsWithTags: ['type:util', 'type:contracts'] },
  { sourceTag: 'type:contracts',   onlyDependOnLibsWithTags: ['type:contracts'] },
  { sourceTag: 'type:testing',     onlyDependOnLibsWithTags: ['type:data-access', 'type:util', 'type:contracts'] },

  // Scope constraints
  { sourceTag: 'scope:auth',   onlyDependOnLibsWithTags: ['scope:auth', 'scope:users', 'scope:shared'] },
  { sourceTag: 'scope:users',  onlyDependOnLibsWithTags: ['scope:users', 'scope:shared'] },
  { sourceTag: 'scope:orders', onlyDependOnLibsWithTags: ['scope:orders', 'scope:users', 'scope:shared'] },
  { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },

  // Platform constraints
  { sourceTag: 'platform:node',    onlyDependOnLibsWithTags: ['platform:node', 'platform:shared'] },
  { sourceTag: 'platform:browser', onlyDependOnLibsWithTags: ['platform:browser', 'platform:shared'] },
  { sourceTag: 'platform:shared',  onlyDependOnLibsWithTags: ['platform:shared'] },
]
```

Effects:

- A `type:data-access` lib cannot import a `type:feature` lib (no circular layering).
- `orders` cannot import `auth` internals.
- Angular libs (`platform:browser`) can import `contracts` but never anything Nest-related.

---

## 9. Complete Example: `auth` API

### Endpoints

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | public | Create account |
| POST | `/api/v1/auth/login` | public | Email + password, returns tokens |
| POST | `/api/v1/auth/refresh` | refresh token | Rotate tokens |
| POST | `/api/v1/auth/logout` | authenticated | Revoke refresh token |
| GET | `/api/v1/auth/me` | authenticated | Current user |
| POST | `/api/v1/auth/forgot-password` | public | Send reset email |
| POST | `/api/v1/auth/reset-password` | public (reset token) | Set new password |

### Overview

```
libs/auth/
  feature-auth/    → @my-org/auth/feature-auth      module, controllers, services, strategies, DTOs, errors, config
  data-access/     → @my-org/auth/data-access       token entities and repositories
  util/            → @my-org/auth/util              guards, decorators, JWT/user types (reusable by other domains)
  contracts/       → @my-org/auth/contracts         request/response types shared with Angular
  testing/         → @my-org/auth/testing           mocks and fixtures
```

Why guards and decorators live in `util` and not in `feature-auth`: other domains (`orders`, `users`) need `JwtAuthGuard`, `@Roles()` and `@CurrentUser()`. Putting them in `util` lets those domains depend on a tiny, stateless lib instead of the whole auth module.

### Full tree

```
libs/auth/
│
├── feature-auth/                            tags: scope:auth, type:feature, platform:node
│   └── src/
│       ├── index.ts                         export { AuthModule } from './lib/auth.module';
│       │                                    export { AuthService } from './lib/services/auth.service';
│       └── lib/
│           ├── auth.module.ts
│           ├── auth.constants.ts
│           │
│           ├── controllers/
│           │   ├── auth.controller.ts           register, login, refresh, logout, me
│           │   ├── auth.controller.spec.ts
│           │   └── password.controller.ts       forgot-password, reset-password
│           │
│           ├── services/
│           │   ├── auth.service.ts              orchestrates register/login/logout
│           │   ├── token.service.ts             sign/verify/rotate JWTs  (NOT exported by module)
│           │   ├── password.service.ts          hash/verify (argon2 or bcrypt)
│           │   ├── password-reset.service.ts    create/validate reset tokens, send mail
│           │   └── *.spec.ts
│           │
│           ├── strategies/
│           │   ├── jwt.strategy.ts              access token validation
│           │   ├── jwt-refresh.strategy.ts      refresh token validation
│           │   └── local.strategy.ts            (optional) email+password via Passport
│           │
│           ├── dto/
│           │   ├── register.dto.ts
│           │   ├── login.dto.ts
│           │   ├── refresh-token.dto.ts
│           │   ├── forgot-password.dto.ts
│           │   ├── reset-password.dto.ts
│           │   └── auth-response.dto.ts         implements contracts' AuthResponse
│           │
│           ├── errors/
│           │   └── auth.exceptions.ts           InvalidCredentialsException, TokenExpiredException,
│           │                                    EmailAlreadyUsedException, ResetTokenInvalidException
│           │
│           ├── config/
│           │   ├── auth.config.ts               registerAs('auth', ...)
│           │   └── auth-config.schema.ts        env validation for JWT_* variables
│           │
│           ├── events/
│           │   └── auth.events.ts               UserRegisteredEvent, PasswordResetRequestedEvent
│           │
│           └── mappers/
│               └── auth-user.mapper.ts          entity → response DTO
│
├── data-access/                             tags: scope:auth, type:data-access, platform:node
│   └── src/
│       ├── index.ts
│       └── lib/
│           ├── auth-data-access.module.ts
│           ├── entities/
│           │   ├── refresh-token.entity.ts
│           │   └── password-reset-token.entity.ts
│           └── repositories/
│               ├── refresh-token.repository.ts
│               └── password-reset-token.repository.ts
│
├── util/                                    tags: scope:auth, type:util, platform:node
│   └── src/
│       ├── index.ts
│       └── lib/
│           ├── guards/
│           │   ├── jwt-auth.guard.ts            global guard, respects @Public()
│           │   ├── jwt-refresh.guard.ts
│           │   └── roles.guard.ts
│           ├── decorators/
│           │   ├── public.decorator.ts
│           │   ├── roles.decorator.ts
│           │   └── current-user.decorator.ts
│           ├── types/
│           │   ├── jwt-payload.type.ts
│           │   └── authenticated-user.type.ts
│           └── password-policy.util.ts          pure function, no Nest dependency
│
├── contracts/                               tags: scope:auth, type:contracts, platform:shared
│   └── src/
│       ├── index.ts
│       └── lib/
│           ├── login-request.ts
│           ├── register-request.ts
│           ├── auth-response.ts
│           ├── user-role.enum.ts
│           └── auth-error-code.enum.ts          AUTH_INVALID_CREDENTIALS, ...
│
└── testing/                                 tags: scope:auth, type:testing, platform:node
    └── src/
        ├── index.ts
        └── lib/
            ├── mocks/
            │   ├── token.service.mock.ts
            │   └── refresh-token.repository.mock.ts
            └── fixtures/
                ├── user.fixture.ts
                └── tokens.fixture.ts
```

### Related shared libs the auth API relies on

```
libs/shared/
  data-access/src/lib/       database.module.ts, prisma.service.ts (or TypeORM config), base.repository.ts
  util/src/lib/
    filters/all-exceptions.filter.ts
    interceptors/logging.interceptor.ts
    pipes/validation.pipe.factory.ts
  config/src/lib/            env.schema.ts, app.config.ts
  feature-mail/src/lib/      mail.module.ts, mail.service.ts, templates/reset-password.hbs
  contracts/src/lib/         error-response.ts, pagination.ts
```

---

## 10. Wiring It Together (Code)

### `libs/auth/contracts`: shared with Angular

```ts
// auth-response.ts
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; roles: UserRole[] };
}
```

### `libs/auth/util`: types, decorators, guards

```ts
// types/authenticated-user.type.ts
export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
}

// types/jwt-payload.type.ts
export interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
}
```

```ts
// decorators/public.decorator.ts
import { SetMetadata } from '@nestjs/common';
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

// decorators/roles.decorator.ts
export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

// decorators/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
export const CurrentUser = createParamDecorator(
  (field: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const user = ctx.switchToHttp().getRequest().user as AuthenticatedUser;
    return field ? user?.[field] : user;
  },
);
```

```ts
// guards/jwt-auth.guard.ts
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    return isPublic ? true : super.canActivate(context);
  }
}

// guards/roles.guard.ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;
    const { user } = context.switchToHttp().getRequest();
    return required.some((role) => user?.roles?.includes(role));
  }
}
```

### `libs/auth/feature-auth`: config, strategy, exceptions

```ts
// config/auth.config.ts
import { registerAs } from '@nestjs/config';

export const authConfig = registerAs('auth', () => ({
  accessSecret: process.env.JWT_ACCESS_SECRET as string,
  accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
  refreshSecret: process.env.JWT_REFRESH_SECRET as string,
  refreshTtl: process.env.JWT_REFRESH_TTL ?? '7d',
}));
```

```ts
// strategies/jwt.strategy.ts
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(@Inject(authConfig.KEY) config: ConfigType<typeof authConfig>) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.accessSecret,
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    return { id: payload.sub, email: payload.email, roles: payload.roles };
  }
}
```

```ts
// errors/auth.exceptions.ts
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { AuthErrorCode } from '@my-org/auth/contracts';

export class InvalidCredentialsException extends UnauthorizedException {
  constructor() {
    super({ code: AuthErrorCode.InvalidCredentials, message: 'Invalid email or password' });
  }
}

export class EmailAlreadyUsedException extends ConflictException {
  constructor() {
    super({ code: AuthErrorCode.EmailAlreadyUsed, message: 'Email is already registered' });
  }
}
```

```ts
// dto/login.dto.ts
export class LoginDto implements LoginRequest {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
```

### Controller (thin) and module

```ts
// controllers/auth.controller.ts
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.auth.register(dto);
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.auth.login(dto);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  refresh(@CurrentUser() user: AuthenticatedUser): Promise<AuthResponse> {
    return this.auth.refresh(user);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@CurrentUser('id') userId: string): Promise<void> {
    return this.auth.logout(userId);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }
}
```

```ts
// auth.module.ts
@Module({
  imports: [
    ConfigModule.forFeature(authConfig),
    PassportModule,
    JwtModule.register({}),          // secrets supplied per call in TokenService
    AuthDataAccessModule,
    UsersModule,                     // from @my-org/users/feature-users
    MailModule,                      // from @my-org/shared/feature-mail
  ],
  controllers: [AuthController, PasswordController],
  providers: [
    AuthService,
    TokenService,
    PasswordService,
    PasswordResetService,
    JwtStrategy,
    JwtRefreshStrategy,
  ],
  exports: [AuthService],            // TokenService stays private to this module
})
export class AuthModule {}
```

```ts
// src/index.ts of feature-auth
export { AuthModule } from './lib/auth.module';
export { AuthService } from './lib/services/auth.service';
export * from './lib/errors/auth.exceptions';
```

### `apps/api`: composition and global providers

```ts
// apps/api/src/app/app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    DatabaseModule,
    AuthModule,
    UsersModule,
    OrdersModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },   // every route protected by default
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  ],
})
export class AppModule {}
```

```ts
// apps/api/src/main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

### Using auth from another domain

```ts
// libs/orders/feature-orders/src/lib/controllers/orders.controller.ts
import { CurrentUser, Roles } from '@my-org/auth/util';   // only the small util lib

@Controller('orders')
export class OrdersController {
  @Get()
  list(@CurrentUser('id') userId: string) { /* ... */ }

  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) { /* ... */ }
}
```

`orders` depends on `auth/util` only, never on `auth/feature-auth`.

---

## 11. Request Lifecycle & Cross-Cutting Concerns

Order in which Nest processes a request, and where each piece is placed in the repo:

| Step | Component | Where it lives |
|---|---|---|
| 1 | Middleware | `shared/util` |
| 2 | Guards (global → controller → route) | `auth/util` (reusable), registered globally in `apps/api` |
| 3 | Interceptors (before) | `shared/util` |
| 4 | Pipes (validation, transformation) | global in `main.ts`; custom in `shared/util` |
| 5 | Controller handler → Service → Repository | `feature-*` and `data-access` |
| 6 | Interceptors (after) | `shared/util` |
| 7 | Exception filters (on error) | `shared/util`, registered via `APP_FILTER` |

**Error handling convention:** services throw domain exceptions (`InvalidCredentialsException`); one global filter turns every exception into the same `ErrorResponse` shape (`{ code, message, statusCode, timestamp, path }`) defined in `shared/contracts`. The Angular app can then reuse the same type.

---

## 12. Generator Commands

```bash
# Application
nx g @nx/nest:application --name=api --directory=apps/api

# Libraries
nx g @nx/nest:library --name=feature-auth \
  --directory=libs/auth/feature-auth \
  --importPath=@my-org/auth/feature-auth \
  --tags=scope:auth,type:feature,platform:node

nx g @nx/nest:library --name=data-access \
  --directory=libs/auth/data-access \
  --importPath=@my-org/auth/data-access \
  --tags=scope:auth,type:data-access,platform:node

nx g @nx/nest:library --name=util \
  --directory=libs/auth/util \
  --importPath=@my-org/auth/util \
  --tags=scope:auth,type:util,platform:node

# Contracts: plain TS lib, no Nest dependency
nx g @nx/js:library --name=contracts \
  --directory=libs/auth/contracts \
  --importPath=@my-org/auth/contracts \
  --tags=scope:auth,type:contracts,platform:shared
```

Inside an existing lib:

```bash
nx g @nx/nest:module     --path=libs/auth/feature-auth/src/lib/auth
nx g @nx/nest:controller --path=libs/auth/feature-auth/src/lib/controllers/auth
nx g @nx/nest:service    --path=libs/auth/feature-auth/src/lib/services/token
nx g @nx/nest:guard      --path=libs/auth/util/src/lib/guards/roles
```

> Generator flags differ between Nx versions. Check `nx g @nx/nest:library --help` and verify placement after generating.

---

## 13. Practical Tips

- **Thin controllers:** no business logic, no DB calls. Validate with DTOs, delegate to a service.
- **DTO vs contract:** DTOs (with `class-validator` decorators) stay in the Nest lib. The plain interfaces they implement live in `contracts` so Angular can share them without importing Nest.
- **Secure by default:** register `JwtAuthGuard` globally and opt out with `@Public()`, so a forgotten decorator means a protected route rather than an open one.
- **Config:** use `registerAs` per domain, validate the environment at startup (Joi or Zod), and inject typed config via `ConfigType<typeof authConfig>`. Never read `process.env` outside config files.
- **Repositories hide the ORM:** services depend on `RefreshTokenRepository`, not on `PrismaService`, which makes services easy to unit test with the mocks from `auth/testing`.
- **Cross-domain communication:** prefer exported services (through `exports: []`) or events (`EventEmitter2`) over importing another domain's repositories.
- **Avoid circular module imports:** if `auth` needs `users` and `users` needs `auth`, extract the shared part into a third lib or use events; `forwardRef` should be a last resort.
- **Don't share entities with the frontend:** expose response types via `contracts` and map entities to them.
- **Tests:** unit specs next to the file (`*.spec.ts`); HTTP-level tests in `apps/api-e2e`; reusable mocks and fixtures in `<domain>/testing`.
- **Security basics for auth:** hash passwords with argon2 or bcrypt, store refresh tokens hashed, rotate them on use, keep reset tokens single-use with short expiry, and rate-limit `login`, `forgot-password` and `reset-password` (`@nestjs/throttler`).
- **Keep `shared` small:** split by type (`shared/util`, `shared/data-access`) so `nx affected` and caching stay effective.

---

## 14. Pragmatic Simplification for Small Projects

The full layout is for teams and multi-domain APIs. For a smaller project start with:

```
libs/auth/
  feature-auth/     (module, controllers, services, strategies, DTOs, guards, decorators)
  data-access/      (entities + repositories, optional at first)
```

Split out later when a need appears:

- `util`: when other domains need guards and decorators without depending on the whole auth module.
- `contracts`: when the Angular app starts sharing request/response types.
- `testing`: when mocks and fixtures are reused by several specs or domains.

For a single-app project without Nx libs, the same layering works as feature folders inside `src/`:

```
src/
  auth/
    auth.module.ts
    auth.controller.ts
    auth.service.ts
    dto/
    guards/
    strategies/
  users/
  common/        (filters, interceptors, pipes, decorators)
  config/
  main.ts
```
