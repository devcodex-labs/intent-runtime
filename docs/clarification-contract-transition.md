# Clarification contract transition

IR-CLARIFICATION-D7-20261203 will ship one current contract. Ordinary natural language with optional clarification materials and input-free structured replies are two request shapes in that contract. Unbound, schema-free recognition remains available for arbitrary domains.

This decision supersedes the earlier format requirements in D7-R3 §§ 5.1–5.4, 6 and 7 and the compatibility assertions in C15 and C17–C21. The superseded requirements cover old request, result, baseline, candidate and SDK formats, parallel schemas and tool groups, version selection, old SDK readback, and historical conversion or replay. Keep the original requirements as historical evidence. The current contract still requires strict shape and identity checks, real sources for Change, narrow AnswerRef evidence, and the shared validation budget and cancellation behavior.

## B2-R1 cleanup

`src/intent.ts` and `src/core/access.ts` drop `parseClarification`. Its only callers were the B1 fixtures, and it let them inject preverified bindings. The fixtures now exercise real preflight through `parseBound`. `src/contracts/clarification-schema.ts` drops the B1-only candidate and result variants. `VerifiedBinding` now carries the form and any exact known value established by preflight. The current contract round-trip test exercises a local result followed by text recognition with its baseline.

The B1 and B2 test cases retain their diagnostic, binding, validation, evidence and lifecycle assertions. In `tests/clarification.test.ts`, the default-negotiation test now checks the current strict result, field extraction, flags, baseline identity and Change source requirements. The mirrored old-format runs in the two ordinary field-diagnostic tests were removed. In `tests/bound-answers.test.ts`, baseline identity and retained field values are tested through current-contract readback in place of old SDK readback.

## Shared behavior to keep

- Keep the schema compiler, Worker validation, actual identity and ownership checks, source resolution, exact binding, budget and physical cancellation in `src/schema/`, `src/core/` and `src/internal/`. Baseline input remains supported across turns of the current contract.
- Keep Native model execution, the Responses and Chat Completions transport adapters, and MCP executor and host responsibilities. The OpenAI strict schema projection and response checks in `src/adapters/openai-schema.ts` and `src/adapters/api.ts` are transport behavior. Retarget them to the current candidate in B3.
- Keep MCP tool-name collision checks and `toolPrefix` where it namespaces independent modules or instances, along with session and lease ownership, replay safety within a current lease, cancellation, HTTP and stdio behavior. Keep ownership checks in CLI registration and cleanup.

## B3 public cutover

The shipping public entry still runs the existing published contract during this batch. B3 replaces that path and the temporary private entry separation together.

- Replace the request, result, candidate and baseline definitions in `src/contracts/public.ts`, `src/model/candidate.ts` and `scripts/generate-schema.mjs`. Generate one current set and delete the temporary overlays and format branch in `src/intent.ts`. Update `src/index.ts`, strict consumers and the candidate instructions. The public type set can drop `partialResult` and its serialization option, which exist for type compatibility and have no producer.
- Retarget Native, API, MCP and CLI to the current contracts. Replace the candidate-version predicate and wire assumptions in `openai-schema.ts`. Replace the old tool schemas in `src/mcp/index.ts`, add the local completion result to host prepare, and retire obsolete dated MCP envelopes and their client fixtures in `src/mcp/`, `tests/` and the docs checks. Preserve current transport handshake and the lease and session checks. Publish one tool group per configured namespace.
- Replace the old format fixtures and type assertions in `tests/`, `scripts/check-package.mjs`, `scripts/check-doc-examples.mjs`, the documentation scenario generators and website examples. Carry forward business assertions for extraction, diagnostics, sources, lifecycle and cross-entry consistency. Bring `README.md`, the bilingual website and examples into line with the current published contract. Exercise the built package and its current strict consumers without requiring support for an earlier SDK.

B4 will use the current SDK directly. B5 remains the separate semantic acceptance stage.
