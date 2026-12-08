# ADR 0006: The API Is Native ESM, Tested With Vitest

## Status

Accepted, 2026-12-08

## Context

NestJS 12 and Prisma 7 ship as ES modules. The API compiled to CommonJS and loaded them through `require(esm)`. Jest could only do that with `--experimental-vm-modules`, and Jest's own ESM mode needs the same flag. New NestJS 12 projects default to ESM with Vitest.

## Decision

- `apps/api` is `"type": "module"`, compiled with `module`/`moduleResolution: nodenext`.
- Relative imports include the `.js` extension. Use `import.meta.dirname` instead of `__dirname`.
- The Prisma client is generated as ESM (`moduleFormat = "esm"`).
- Tests run with Vitest. Vite 8's transformer emits decorator metadata, so NestJS dependency injection works in tests without an SWC plugin.

## Consequences

- No experimental Node flags anywhere.
- The toolchain matches the NestJS 12 defaults for new projects.
- If a Vitest/Vite upgrade stops emitting decorator metadata, `Test.createTestingModule` tests fail with unresolved dependencies. The fix then is `unplugin-swc`.
