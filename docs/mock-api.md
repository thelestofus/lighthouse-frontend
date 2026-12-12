# Mock API

A local HTTP API that serves the snapshot data while the backends are not ready. The frontend calls it through the same Vite proxy and the same client (`src/services/api.ts`) it will use with the real services, so switching to the backends changes only the proxy targets and, where the real endpoints differ, the services in `src/services`. Pages do not change.

## Run

```sh
npm run dev:mock     # mock API on 127.0.0.1:8090 and the app on 127.0.0.1:5273, reading data through /api
npm run dev:real     # Compliance on 8081 and Learning on 8082 from the real services, login through Keycloak
npm run mock         # only the mock API
```

`scripts/dev-stack.mjs` takes `--compliance=mock|real`, `--learning=mock|real` and `--auth=demo|keycloak`; `dev:mock` and `dev:real` are two presets. The mock always runs beside Vite: paths listed in `src/services/data-routes.json`, which the real services do not serve, go to the mock, so screens not yet wired to a real endpoint keep their snapshot data.

`npm run dev` keeps reading the fixtures in-process, without HTTP. Only one of the two dev servers can use port 5273.

| Variable | Default | Effect |
| --- | --- | --- |
| `VITE_DATA_SOURCE` | `fixtures` | `api` makes every service call `/api/...` instead of importing its fixture. `dev:mock` sets it. |
| `LIGHTHOUSE_COMPLIANCE_URL`, `LIGHTHOUSE_LEARNING_URL` | `http://localhost:8081`, `http://localhost:8082` | Proxy targets of `/api/compliance` and `/api/learning`. `dev:mock` points both to the mock; for the real services, leave them unset. |
| `MOCK_PORT` | `8090` | Mock port. |
| `MOCK_LATENCY_MS` | `0` | Delay on every response (at most 10000), to see the skeletons. |
| `MOCK_FAIL` | empty | Comma-separated path fragments that answer `503` with `Retry-After`, to see the error state, for example `MOCK_FAIL=manager/team`. |
| `MOCK_REQUIRE_TOKEN` | `0` | `1` answers `401` without a bearer token. |

## Behavior

It follows section 2 of `../docs/lighthouse-contratos.md`:

- `X-Correlation-Id` is echoed, or generated when the request has none.
- Errors are `application/problem+json` with `type`, `title`, `status`, `detail`, `instance` and `correlationId`: `404` for an unknown path, `405` for any write (the mock is read-only), `401` for a malformed token or a missing one with `MOCK_REQUIRE_TOKEN=1`, `403` when the token's role does not match the endpoint, `503` for `MOCK_FAIL`.
- A bearer token is decoded without checking the signature: its `realm_access.roles` must hold exactly one Lighthouse role, and that role must be allowed on the endpoint. In demo mode the app sends no token and the mock does not check roles.
- `GET /health` on the mock port answers `{ "status": "ok", "routes": N }`.

The mock does not implement writes. Actions in the screens (approve, reject, remind, save) still change only the screen state.

## Endpoints

Each endpoint returns the view model of one screen, exactly the fixture file. Detail screens receive the whole snapshot and pick the record by id in the service, as they do with fixtures. This is a draft to align with the backend contract: real endpoints may take the id in the path, and only the matching service changes. The table is generated from `src/services/data-routes.json`, the single list both the app and the mock read.

| Path | Role | Data |
| --- | --- | --- |
| `/api/compliance/acceptance` | training | `src/services/fixtures/training/acceptance.json` |
| `/api/compliance/acceptance-records` | training | `src/services/fixtures/training/acceptance-detail.json` |
| `/api/compliance/ai-quality-overview` | admin | `src/services/fixtures/admin/quality.json` |
| `/api/compliance/audit` | training | `src/services/fixtures/training/audit.json` |
| `/api/compliance/ifcam-sync` | training | `src/services/fixtures/training/sync.json` |
| `/api/compliance/import-overview` | training | `src/services/fixtures/training/imports.json` |
| `/api/compliance/rules` | training | `src/services/fixtures/training/rules.json` |
| `/api/learning/catalogue` | employee | `src/services/fixtures/employee/catalogue.json` |
| `/api/learning/finance/approvals` | finance | `src/services/fixtures/finance/finance-approvals.json` |
| `/api/learning/finance/request-records` | finance | `src/services/fixtures/finance/finance-request-detail.json` |
| `/api/learning/manager/actions` | manager | `src/services/fixtures/manager/actions.json` |
| `/api/learning/manager/approval-records` | manager | `src/services/fixtures/manager/approval-detail.json` |
| `/api/learning/manager/approvals` | manager | `src/services/fixtures/manager/approvals.json` |
| `/api/learning/manager/outside-team` | manager | `src/services/fixtures/manager/outside-team.json` |
| `/api/learning/manager/person-records` | manager | `src/services/fixtures/manager/person-detail.json` |
| `/api/learning/manager/team` | manager | `src/services/fixtures/manager/team.json` |
| `/api/learning/me/assistant` | employee | `src/services/fixtures/employee/assistant.json` |
| `/api/learning/me/certification-records` | employee | `src/services/fixtures/employee/certification-detail.json` |
| `/api/learning/me/certifications` | employee | `src/services/fixtures/employee/certifications.json` |
| `/api/learning/me/course-records` | employee | `src/services/fixtures/employee/course-detail.json` |
| `/api/learning/me/home` | employee | `src/services/fixtures/employee/home.json` |
| `/api/learning/me/notifications` | employee | `src/services/fixtures/employee/notifications.json` |
| `/api/learning/me/request-records` | employee | `src/services/fixtures/employee/request-detail.json` |
| `/api/learning/me/requests` | employee | `src/services/fixtures/employee/requests.json` |
| `/api/learning/me/training` | employee | `src/services/fixtures/employee/my-training.json` |
| `/api/learning/training/approvals` | training | `src/services/fixtures/training/training-approvals.json` |
| `/api/learning/training/catalogue` | training | `src/services/fixtures/training/catalogue-admin.json` |
| `/api/learning/training/certification-records` | training | `src/services/fixtures/training/certification-review.json` |
| `/api/learning/training/certifications` | training | `src/services/fixtures/training/certification-queue.json` |
| `/api/learning/training/course-form` | training | `src/services/fixtures/training/course-form.json` |
| `/api/learning/training/course-records` | training | `src/services/fixtures/training/course-admin-detail.json` |
| `/api/learning/training/request-records` | training | `src/services/fixtures/training/training-request-detail.json` |

The real import endpoints (`POST /api/compliance/imports`, `GET /api/compliance/imports/{batchId}` and its diagnostics, section 3 of the contract) are ready in the Compliance service; the Imports screen does not call them yet, so the mock keeps its snapshot at `/api/compliance/import-overview` to avoid the real paths.

To add an endpoint, add the fixture and its entry in `src/services/data-routes.json`, then load it in a service with `loadData('<area>/<name>')`.

Endpoints of the real contract (section 4 of `../docs/lighthouse-contratos.md`), with path parameters, writes or dynamic answers, live in `mock/handlers/<area>.ts` as `MockRoute` objects (`method`, `pattern` such as `/api/compliance/team/:personId`, `roles`, `handle`) registered in `mock/handlers/index.ts`. A handler that returns `{ status, body: 'text' }` with a status of 400 or more becomes a problem+json response.
