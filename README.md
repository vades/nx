# Nx Workspace

This Nx workspace contains an Angular admin application and a NestJS API, with end-to-end test projects for both.

## Quick Start

```bash
# Install dependencies
npm install

# Serve the Angular admin application
npm exec nx -- run ng-admin:serve

# Serve the NestJS API
npm exec nx -- run nest-api:serve

# Build all projects with a build target
npm exec nx -- run-many -t build

# Run Angular unit tests and lint all projects
npm exec nx -- run ng-admin:test
npm exec nx -- run-many -t lint

# Run end-to-end tests
npm exec nx -- run ng-admin-e2e:e2e
npm exec nx -- run nest-api-e2e:e2e

# Visualize the project graph
npm exec nx -- graph
```

## Project Structure

```text
apps/
├── nest-api/       # NestJS API
├── nest-api-e2e/   # API end-to-end tests
├── ng-admin/       # Angular admin application
└── ng-admin-e2e/   # Admin application end-to-end tests
```

Nx discovers project targets from project configuration and installed plugins. Useful commands include:

```bash
npm exec nx -- show projects
npm exec nx -- show project ng-admin
npm exec nx -- affected -t build
npm exec nx -- graph
```

## Generate Projects

Use the installed Nx plugins to generate applications, libraries, and components:

```bash
npm exec nx -- g @nx/angular:app my-app
npm exec nx -- g @nx/angular:lib my-lib
npm exec nx -- g @nx/angular:component my-component --project=my-lib
```

## Nx Cloud

Nx Cloud supports remote caching, distributed task execution, and CI insights. See the [Nx Cloud documentation](https://nx.dev/nx-cloud) to learn more.
