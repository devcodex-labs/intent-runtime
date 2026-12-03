# Clarification contract transition

IR-CLARIFICATION-D7-20261203 uses one current contract. Ordinary natural language with optional clarification materials and input-free structured replies are two request shapes in that contract. Unbound, schema-free recognition remains available for arbitrary domains.

This decision supersedes the earlier format requirements in D7-R3 §§ 5.1–5.4, 6 and 7 and the compatibility assertions in C15 and C17–C21. The superseded requirements cover old request, result, baseline, candidate and SDK formats, parallel schemas and tool groups, version selection, old SDK readback, and historical conversion or replay. Keep the original requirements as historical evidence. The current contract still requires strict shape and identity checks, real sources for Change, narrow AnswerRef evidence, and the shared validation budget and cancellation behavior.

## B2-R1 cleanup

`src/intent.ts` and `src/core/access.ts` drop `parseClarification`. Its only callers were the B1 fixtures, and it let them inject preverified bindings. The fixtures now exercise real preflight through `parseBound`. `src/contracts/clarification-schema.ts` drops the B1-only candidate and result variants. `VerifiedBinding` now carries the form and any exact known value established by preflight. The current contract round-trip test exercises a local result followed by text recognition with its baseline.

The B1 and B2 test cases retain their diagnostic, binding, validation, evidence and lifecycle assertions. In `tests/clarification.test.ts`, the default-negotiation test now checks the current strict result, field extraction, flags, baseline identity and Change source requirements. The mirrored old-format runs in the two ordinary field-diagnostic tests were removed. In `tests/bound-answers.test.ts`, baseline identity and retained field values are tested through current-contract readback in place of old SDK readback.

## Shared behavior to keep

- Keep the schema compiler, Worker validation, actual identity and ownership checks, source resolution, exact binding, budget and physical cancellation in `src/schema/`, `src/core/` and `src/internal/`. Baseline input remains supported across turns of the current contract.
- Keep Native model execution, the Responses and Chat Completions transport adapters, and MCP executor and host responsibilities. The OpenAI strict schema projection and response checks in `src/adapters/openai-schema.ts` and `src/adapters/api.ts` are transport behavior. They encode the current candidate without altering its shared business semantics.
- Keep MCP tool-name collision checks and `toolPrefix` where it namespaces independent modules or instances, along with session and lease ownership, replay safety within a current lease, cancellation, HTTP and stdio behavior. Keep ownership checks in CLI registration and cleanup.

## B3 public cutover

B3 exposes the current contract through Intent.parse, the standalone and embedded MCP tools, and both API protocols. The result and baseline identify schemaVersion 3.0, and model tasks use candidate-3. The contract versions are independent of the npm package version.

- The public types generate the request, candidate, result and baseline schemas. MCP tool schemas project the same request and result branches, including HostPrepareResult. The private parseBound entry, overlay schema files, alternate candidate branches and unproduced partialResult error field were removed.
- The shared preparation path freezes requests, validates bindings, and dispatches either text recognition or local settlement under the same lifetime and validation budget. MCP host local_result arrives without a model lease or submission token. MCP transport date negotiation, current HTTP and stdio envelopes, toolPrefix, name collision checks and lease/session ownership are still used by real clients.
- B1 and B2 assertions run through the public entry. Text fixtures now use the current candidate discriminator and per-question keys. OpenAI wire fixtures explicitly encode omitted optional values and retain actual JSON nulls. Tests cover local and text requests, strict schemas, current baseline readback, physical Worker cancellation and real transports. The SDK does not convert earlier archived records.
- README, both website locales, the installed Codex skill and generated examples describe the current public surface, including local settlement and its consumer boundary.

## Release handoff

A 3.0.0 npm release fits the breaking request, result and candidate cutover. This branch ships no version metadata changes. Before release, verify package and lock versions, corresponding release notes, npm availability, and a successful fixed-SHA CI run on main. The publish workflow listens to v* tags, and its version guard currently accepts only stable V2. The release stage must update the guard and its tests, then verify the npm-release and github-pages environment tag policies before creating a release tag. That review does not change the supported MCP transport dates.

B4 will use the published SDK directly. B5 remains the separate semantic acceptance stage.
