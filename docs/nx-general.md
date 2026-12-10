# Nx: General Instructions and Most Used Commands

Nx is a build system and monorepo tool. It runs tasks (build, test, lint, serve) across many projects, caches results, and only reruns what changed.

> Tip: inside a workspace always use `npx nx ...`. It runs the **local** Nx version pinned in `package.json`. A global install is optional.

---

## 1. Workspace basics

### Create a workspace

```bash
npx create-nx-workspace@latest my-workspace
```

Common presets:

| Preset | Use for |
|---|---|
| `angular-monorepo` | Angular apps (+ optional Nest backend) |
| `nest` | NestJS backend |
| `react-monorepo` | React apps |
| `apps` / `ts` | Empty or TypeScript workspace |

> Angular does **not** support the TypeScript "project references" setup. Use the `angular-monorepo` preset, or `nx add @nx/angular` will fail.

### Add Nx to an existing project

```bash
npx nx@latest init
```

### Typical structure

```
my-workspace/
  apps/          # deployable applications
  libs/          # shared libraries
  nx.json        # Nx configuration (caching, plugins, defaults)
  package.json   # dependencies and Nx version
  tsconfig.base.json
```

---

## 2. Plugins

Plugins add support for a framework or tool.

```bash
npx nx add @nx/angular      # install + initialize a plugin
npx nx add @nx/nest
npx nx list                 # list installed plugins
npx nx list @nx/angular     # list generators/executors of a plugin
```

---

## 3. Inspecting projects

```bash
npx nx show projects                 # list all projects
npx nx show project <name>           # show a project's targets and config
npx nx show project <name> --web     # same, in the browser
npx nx graph                         # interactive dependency graph
```

---

## 4. Running tasks

Syntax: `nx <target> <project>` or `nx run <project>:<target>`

```bash
npx nx serve <project>
npx nx build <project>
npx nx test <project>
npx nx lint <project>
npx nx e2e <project-e2e>
```

Pass options and configurations:

```bash
npx nx build <project> --configuration=production
npx nx build <project> -c production
npx nx serve <project> --port=4300
```

### Run a target on many projects

```bash
npx nx run-many -t build                    # all projects
npx nx run-many -t lint test build          # several targets
npx nx run-many -t test -p app1 lib1        # specific projects
npx nx run-many -t build --parallel=3
```

### Run only what is affected by your changes

```bash
npx nx affected -t test
npx nx affected -t lint test build
npx nx affected -t build --base=main --head=HEAD
```

Great for CI: unchanged projects are skipped.

---

## 5. Generators (scaffolding)

```bash
npx nx g <plugin>:<generator> <name> [options]
npx nx g @nx/angular:app apps/frontend
npx nx g @nx/js:lib libs/shared/utils
```

Useful flags:

| Flag | Meaning |
|---|---|
| `--dry-run` | Preview files without writing anything |
| `--help` | Show all options for that generator |
| `--no-interactive` | Skip prompts, use flags/defaults |

Always try `--dry-run` first.

### Move, rename, remove

```bash
npx nx g @nx/workspace:move --project old-name --destination libs/new/path
npx nx g @nx/workspace:remove <project> --dry-run
npx nx g @nx/workspace:remove <project>
npx nx g @nx/workspace:remove <project> --forceRemove
```

---

## 6. Caching

Nx caches task outputs. If inputs did not change, the result is replayed instantly.

```bash
npx nx build <project> --skip-nx-cache     # bypass cache once
npx nx reset                               # clear cache and daemon state
```

Run `nx reset` when you see strange, stale or inconsistent behavior.

Cache folders (should be in `.gitignore`): `.nx/cache`, `.nx/workspace-data`.

---

## 7. Dependencies and migrations

```bash
npx nx report                       # versions of Nx and plugins (good for bug reports)
npx nx migrate latest               # update package.json and create migrations.json
npm install                         # install the updated versions
npx nx migrate --run-migrations     # apply code migrations
```

After migrating, commit the result, then delete `migrations.json`.

---

## 8. Project organization tips

- **apps/** contain little code. Put shared logic into **libs/**.
- Use tags in `project.json` plus the `@nx/enforce-module-boundaries` ESLint rule to control which projects may import each other.
- Import libraries through path aliases in `tsconfig.base.json`, for example `@myorg/shared-utils`.
- Nx cloud / remote cache is optional. Skip `nx connect` unless you want it.

---

## 9. Windows and Git tips

- If PowerShell blocks scripts:
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
  ```
- Check that a file is ignored: `git check-ignore -v <path>`
- Stop tracking an already committed folder (keeps local files):
  ```bash
  git rm -r --cached .vscode
  ```
- Recommended `.gitignore` entries:
  ```
  dist
  tmp
  node_modules
  .nx/cache
  .nx/workspace-data
  .vscode/
  .history/
  ```

---

## 10. Cheat sheet

| Goal | Command |
|---|---|
| List projects | `npx nx show projects` |
| See dependency graph | `npx nx graph` |
| Serve an app | `npx nx serve <app>` |
| Build for production | `npx nx build <app> -c production` |
| Test everything | `npx nx run-many -t test` |
| Test only changed | `npx nx affected -t test` |
| Generate something | `npx nx g <plugin>:<generator> --dry-run` |
| Clear cache | `npx nx reset` |
| Upgrade Nx | `npx nx migrate latest` |
| Nx version info | `npx nx report` |
