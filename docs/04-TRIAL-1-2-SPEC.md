---
document: ALIS OS Trial 1-2 Specification
version: 0.3.0-draft
status: DRAFT_FOR_PRODUCT_OWNER_REVIEW
owner: Huỳnh Trọng Nghĩa
date: 2026-12-05
scope: local-only prototype
supersedes: 0.2.0-draft
---

# ALIS OS - SPEC Trial 1-2: Agent Workspace & Permission Broker

> **Trạng thái: DRAFT v0.3.0 – CHỜ PRODUCT OWNER DUYỆT.** Chưa được bắt đầu code. Bản này tiếp thu phản biện độc lập của Gemini (Strange), đã được Tổng quản chọn lọc và điều chỉnh theo phạm vi MVP và quy trình CMD-OFFICE.

## 1. Mục tiêu

Xây dựng prototype local-only trên Windows để kiểm chứng hai năng lực:

- **M1 – Trial 1: Agent Workspace & Task Runtime:** tạo, phân rã, giao, theo dõi, tạm dừng, tiếp tục và kết thúc task; có state machine, task steps, attempts, checkpoint và audit.
- **M2 – Trial 2: Permission Broker:** mọi action intent phải qua Broker; deny-by-default, fail-closed, approval gắn chính xác nội dung và lần chạy, single-use atomic; executor không thể bị agent gọi trực tiếp.

Mục tiêu là kiểm chứng Control Plane có điều phối và kiểm soát quyền. Không xây trợ lý AI tự động toàn quyền.

## 2. Phạm vi

### 2.1 Bao gồm

- Một Owner, một local workspace, domain duy nhất `DEMO`.
- Ba mock agents: Orchestrator, Researcher, Reviewer.
- Modular monolith trong FastAPI, tách module logic: `orchestrator/`, `agents/`, `broker/`, `executors/`, `audit/`, `auth/`.
- Task Registry, Task Steps, state machine, attempt, checkpoint, idempotency và optimistic locking.
- Permission Broker, policy matrix theo role, approval, revoke và audit.
- Single-owner local authentication cho giao diện và API Owner.
- Sandboxed mock executor chỉ thao tác fixture/output trong demo sandbox.
- Responsive Web mobile-first, không triển khai Service Worker/PWA trong Trial.
- PostgreSQL local, migrations versioned, seed DEMO và scripts vận hành Windows.
- Kiểm thử tự động backend, security, concurrency và frontend smoke/E2E.

### 2.2 Không bao gồm

- Kết nối GPT/Claude/Gemini thật, CLI/API provider hoặc dùng subscription.
- Google Drive, Gmail, Zalo, Telegram, OneDrive, Second Brain hoặc dữ liệu PMH.
- Gửi email/tin nhắn, ký/duyệt hồ sơ thật.
- File write/delete ngoài demo sandbox; arbitrary filesystem path hoặc shell command.
- Browser automation, Computer Use hoặc điều khiển máy tính.
- Cloud, multi-user, multi-tenant, OIDC/OAuth, mobile push.
- PWA installability/Service Worker.
- Git worktree automation, vector DB, GraphRAG, Redis, Kafka, Celery, Kubernetes.
- Hash-chain audit, distributed workflow/DAG, production connectors và production credentials.

## 3. Nguyên tắc bảo mật bắt buộc

1. **Local-only:** Web/API/DB chỉ bind loopback; không mở LAN/public endpoint. Không dùng tunnel.
2. **Owner authentication:** mọi API đọc dữ liệu riêng tư và mọi mutation Owner đều yêu cầu Owner Session hợp lệ. Không coi localhost là xác thực.
3. **Owner/Agent separation:** Owner Session và Internal Agent Context là hai principal riêng. Agent không có endpoint hoặc capability approve/deny/revoke.
4. **CSRF/Origin protection:** session cookie HttpOnly, Secure khi phù hợp môi trường, SameSite=Strict; mutation yêu cầu CSRF token; kiểm tra Host và Origin theo allowlist local chính xác. Từ chối request thiếu/sai Origin hoặc Host ngoài allowlist.
5. **Deny-by-default / fail-closed:** thiếu policy, DB/broker lỗi, timeout, sai scope, approval hết hạn/thu hồi/đã dùng đều DENY; không fallback sang allow.
6. **Broker-only execution:** agent chỉ trả ActionIntent dữ liệu thuần. Chỉ PermissionBroker được quyền gọi ExecutorRegistry/ActionExecutor.
7. **Approval binding:** approval gắn task, attempt, step, actor, role, action, resource, domain, payload hash và resource version; không dùng approval chung.
8. **Single-use atomic:** approval được tiêu thụ bằng thao tác atomic trong PostgreSQL; chỉ một execution được nhận quyền.
9. **Domain isolation:** Trial chỉ chấp nhận `DEMO`; PERSONAL/BUSINESS/SHARED không được khởi tạo hoặc truy cập.
10. **Sandbox:** không nhận path thô từ client/agent; resource_id ánh xạ qua allowlist. Chặn traversal, UNC, drive khác, symlink/junction và đường dẫn ngoài root.
11. **Audit append-only:** PostgreSQL trigger chặn UPDATE/DELETE; runtime DB role không sở hữu bảng và chỉ có SELECT/INSERT.
12. **No secrets:** không commit secret, token, cookie, credential hoặc dữ liệu nhạy cảm; redact log và chạy secret scan.
13. **No production capability:** không có credential, route hoặc executor production.
14. **Owner control:** Owner có thể pause/cancel task và revoke approval. Không tự thực hiện hành động nhạy cảm khi Owner chưa duyệt.

**Giới hạn threat model:** Local authentication và Host/Origin/CSRF guard bảo vệ khỏi web-origin abuse và truy cập local không có session. Chúng không thể bảo đảm chống lại malware hoặc tiến trình độc hại đã chạy với cùng quyền Windows của Owner. Trial không được quảng bá localhost như một ranh giới bảo mật tuyệt đối.

## 4. Luồng nghiệp vụ

1. Owner đăng nhập local và tạo task DRAFT.
2. Owner submit; hệ thống tạo attempt và chuyển task QUEUED.
3. Orchestrator tạo tối đa 5 task_steps, không tạo subtask đệ quy.
4. Mock AgentAdapter nhận context giới hạn và trả AgentStepResult/ActionIntent; adapter không tự thực thi action.
5. Orchestrator chuyển mọi ActionIntent tới PermissionBroker.
6. Broker kiểm tra principal, policy, role, domain, resource allowlist và payload.
7. Nếu ALLOW, Broker gọi Executor qua registry được bảo vệ và ghi audit.
8. Nếu REQUIRES_APPROVAL, Broker tạo permission_request; task chuyển AWAITING_APPROVAL và checkpoint.
9. Owner xem nội dung/payload thực tế rồi approve/deny. Approval chỉ có hiệu lực cho đúng attempt/step/payload/resource version.
10. Khi tiếp tục, Broker tính lại scope hash và atomic-consume approval trước khi executor chạy.
11. Reviewer trả ACCEPT hoặc REJECT. ACCEPT đưa task DONE; REJECT đưa task BLOCKED.
12. DENY/EXPIRED/REVOKED đưa task BLOCKED với reason_code. Owner quyết định Retry (attempt mới) hoặc Cancel.
13. Owner có thể Pause task đang QUEUED/RUNNING; Resume tiếp tục từ checkpoint hợp lệ.
14. Mọi transition, quyết định quyền và execution đều tạo audit event.

## 5. Task state machine

### 5.1 Trạng thái

- `DRAFT`
- `QUEUED`
- `RUNNING`
- `AWAITING_APPROVAL`
- `PAUSED`
- `REVIEW`
- `BLOCKED`
- `FAILED`
- `DONE`
- `CANCELLED`

### 5.2 Transition table

| Trạng thái hiện tại | Sự kiện/điều kiện | Trạng thái tiếp theo | Actor |
|---|---|---|---|
| DRAFT | submit hợp lệ | QUEUED | Owner |
| QUEUED | worker nhận task | RUNNING | Runtime |
| QUEUED | owner pause | PAUSED | Owner |
| RUNNING | action cần approval | AWAITING_APPROVAL | Broker/Runtime |
| RUNNING | hết steps, gửi review | REVIEW | Runtime |
| RUNNING | owner pause | PAUSED | Owner |
| RUNNING | lỗi không retry được | FAILED | Runtime |
| AWAITING_APPROVAL | Owner approve hợp lệ | QUEUED | Owner/Broker |
| AWAITING_APPROVAL | DENY / EXPIRED / REVOKED | BLOCKED | Owner/Broker |
| AWAITING_APPROVAL | owner cancel | CANCELLED | Owner |
| PAUSED | owner resume | QUEUED | Owner |
| REVIEW | Reviewer ACCEPT | DONE | Reviewer |
| REVIEW | Reviewer REJECT | BLOCKED | Reviewer |
| BLOCKED | owner retry (attempt mới) | QUEUED | Owner |
| FAILED | owner retry (attempt mới) | QUEUED | Owner |
| DRAFT/QUEUED/RUNNING/PAUSED/BLOCKED/FAILED | owner cancel | CANCELLED | Owner |

Quy tắc bổ sung:
- `DONE` và `CANCELLED` là terminal; không retry trực tiếp. Muốn làm lại phải tạo task mới.
- `BLOCKED` chỉ được tiếp tục bằng Owner Retry tạo attempt mới; không tự động rework trong Trial.
- Retry không tái sử dụng approval của attempt cũ.
- `PAUSED` chỉ do Owner yêu cầu. Không pause khi đang ở AWAITING_APPROVAL; Owner có thể deny/cancel hoặc để request hết hạn.
- Resume khởi chạy từ checkpoint hợp lệ và không bỏ qua approval.
- Mỗi transition dùng optimistic locking qua `version`; transition không hợp lệ trả conflict.
- Runtime không được tự gán DONE; chỉ Reviewer ACCEPT mới hoàn tất task.

## 6. Permission Broker

### 6.1 ActionIntent / Permission Request

Mỗi ActionIntent là dữ liệu thuần, tối thiểu gồm:

- `intent_id`, `task_id`, `attempt_id`, `step_id`
- `actor_id`, `actor_role`
- `action`
- `resource_type`, `resource_id`
- `domain`
- `payload` (được canonicalize trước khi hash)
- `resource_version` (nếu resource có version)
- `reason` (chỉ để giải thích, không phải căn cứ cấp quyền)

Permission request bổ sung `request_id`, `created_at`, `expires_at`, `status`, `policy_version`.

### 6.2 Decision

Broker chỉ trả:
- `ALLOW`
- `DENY`
- `REQUIRES_APPROVAL`

Mỗi quyết định ghi actor, task/attempt/step, action, resource, domain, policy_version, outcome, reason_code, timestamp và approval/execution reference nếu có.

### 6.3 Approval binding và single-use

Canonical payload:
- JSON canonicalization xác định encoding UTF-8, thứ tự key ổn định, biểu diễn số/chuỗi ổn định; loại bỏ trường không thuộc payload action.
- `payload_hash = SHA256(canonical_payload)`.
- `scope_hash = SHA256(canonical_json({task_id, attempt_id, step_id, actor_id, actor_role, action, resource_type, resource_id, domain, payload_hash, resource_version, policy_version}))`.

Approval phải lưu tối thiểu:
- `approval_id`, `request_id`, `scope_hash`, `payload_hash`, `attempt_id`, `step_id`
- `decision`, `approver_id`, `expires_at`, `revoked_at`
- `consumed_at`, `consumed_by_execution_id`

Khi thực thi, Broker tính lại hash từ intent hiện tại và thực hiện trong transaction:
1. Lock/atomic update approval chỉ khi ID + scope_hash khớp, decision APPROVED, chưa consumed, chưa revoked và chưa hết hạn.
2. Ghi execution record với unique execution/idempotency key.
3. Chỉ khi đúng một approval được consume mới được chuyển execution sang Executor.
4. Hai request đồng thời chỉ một request được consume thành công; request còn lại DENY.
5. Payload, resource version, attempt, step hoặc policy thay đổi đều làm approval cũ không hợp lệ.

Không tuyên bố exactly-once cho side effect ngoài transaction. Trial chỉ dùng mock executor idempotent trong sandbox; execution_id là khóa chống chạy lặp. Nếu process lỗi sau khi consume nhưng trước khi hoàn tất, execution được đánh dấu cần Owner xử lý/Retry bằng attempt mới; không tự tiêu thụ lại approval.

### 6.4 Role × Action × Resource Policy Matrix

| Role | Action | Resource | Quyết định |
|---|---|---|---|
| Orchestrator | `demo.read` | Task/fixture trong DEMO allowlist | ALLOW theo policy |
| Orchestrator | `demo.draft.create` | Output của task hiện tại | DENY; không tự tạo nội dung |
| Researcher | `demo.read` | Fixture được gán cho task | ALLOW |
| Researcher | `demo.draft.create` | Draft trong sandbox của task | REQUIRES_APPROVAL |
| Reviewer | `demo.read` | Fixture và output thuộc task hiện tại | ALLOW |
| Reviewer | `demo.draft.create` | Mọi resource | DENY |
| Mọi Agent role | `demo.file.write`, `demo.file.delete`, `demo.send`, `demo.execute` | Mọi resource | DENY |
| Mọi Agent role | `external.*`, `production.*` | Mọi resource | DENY |
| Owner | approve/deny/revoke/pause/resume/cancel/retry | Task/request thuộc workspace | Chỉ qua Owner Session + policy |

Action taxonomy chuẩn: `read`, `draft.create`, `write/update`, `delete`, `send`, `execute`. Trial chỉ triển khai read và draft.create có kiểm soát; các action còn lại phải DENY.

### 6.5 Broker-mediated execution

- AgentAdapter chỉ được trả `AgentStepResult` và danh sách `ActionIntent`; không được nhận filesystem handle, DB session quyền cao hoặc Executor reference.
- Orchestrator chỉ được chuyển intent tới PermissionBroker.
- PermissionBroker là điểm vào duy nhất nắm ExecutorRegistry.
- Executor không được expose thành API trực tiếp.
- Architecture test dùng AST/import-linter xác nhận `agents/` và `orchestrator/` không import `executors/`; chỉ `broker/` được phép gọi executor.
- Mọi executor invocation phải có Broker decision + audit + execution_id hợp lệ.

## 7. AgentAdapter và giới hạn runtime

### 7.1 AgentAdapter contract

Input `AgentExecutionContext`:
- `task_id`, `attempt_id`, `step_id`, `domain`
- `instructions`
- `allowed_inputs` (resource IDs, không phải raw filesystem path)
- `cancellation_token`
- `deadline_at`

Output `AgentStepResult`:
- `status`: COMPLETED / NEEDS_APPROVAL / FAILED / CANCELLED
- `summary`
- `artifacts` (metadata/resource IDs)
- `requested_intents: ActionIntent[]`
- `telemetry`: `tokens_in`, `tokens_out`, `latency_ms`, `cost_usd` (nullable placeholder; mock Trial để null)

Adapter không thực thi intent. Adapter không được tự thay đổi task state, approval hoặc audit.

### 7.2 Giới hạn Trial

- Tối đa 5 steps/task.
- Tối đa 30 giây/step.
- Không tạo subtask đệ quy; `max_depth = 1`.
- Tối đa 2 lần Owner Retry cho một task trong Trial; vượt ngưỡng cần tạo task mới/Owner quyết định.
- Hủy step phải truyền cancellation token; timeout chuyển FAILED/BLOCKED theo reason code.
- Agent registry tối thiểu có agent_id, name, role, adapter_type, enabled, capability_version, timeout_sec, allowed_actions.

## 8. Data model tối thiểu

Tất cả bảng nghiệp vụ có `workspace_id` và `domain` khi phù hợp; domain Trial bắt buộc là DEMO. ID UUID; timestamp UTC; UI hiển thị Asia/Ho_Chi_Minh.

- `workspaces`: workspace_id, name, domain, created_at.
- `tasks`: task_id, workspace_id, domain, title, description, status, created_by, version, created_at, updated_at.
- `task_attempts`: attempt_id, task_id, workspace_id, domain, attempt_no, status, started_at, ended_at.
- `task_steps`: step_id, task_id, attempt_id, workspace_id, domain, step_order, assigned_agent_id/role, status, input_json, output_json, version, idempotency_key, started_at, ended_at.
- `task_assignments`: assignment_id, task_id, attempt_id, step_id, agent_id, role, status.
- `agents`: agent_id, name, role, adapter_type, capability_version, timeout_sec, allowed_actions, enabled.
- `checkpoints`: checkpoint_id, task_id, attempt_id, step_id, state_json, created_at.
- `permission_requests`: request_id, task_id, attempt_id, step_id, workspace_id, domain, actor_id, actor_role, action, resource_type, resource_id, payload_hash, resource_version, scope_hash, policy_version, status, created_at, expires_at.
- `approvals`: approval_id, request_id, attempt_id, step_id, approver_id, decision, scope_hash, payload_hash, expires_at, revoked_at, consumed_at, consumed_by_execution_id.
- `executions`: execution_id, request_id, approval_id nullable, idempotency_key, status, started_at, ended_at, result_redacted; unique constraints prevent duplicate execution.
- `idempotency_records`: principal_id, route, idempotency_key, request_hash, response_status, response_body_redacted, created_at; unique(principal_id, route, idempotency_key).
- `audit_events`: event_id, occurred_at, correlation_id, workspace_id, domain, task_id, attempt_id, step_id, actor_id, actor_role, action, resource_type, resource_id, outcome, reason_code, policy_version, approval_id, execution_id, event_type, payload_redacted.

Schema consistency:
- Không gộp resource_type/resource_id thành một cột resource.
- Domain trên task phải khớp workspace domain; Broker kiểm tra domain ở mọi query/action.
- Audit Explorer filter phải được hỗ trợ bởi các trường audit nêu trên.
- JSON chỉ lưu dữ liệu đã redact; không chứa secret hoặc raw credential.
- Có Alembic migrations và seed DEMO riêng.

### 8.1 Audit append-only ở PostgreSQL

- Tạo trigger BEFORE UPDATE OR DELETE trên `audit_events` để raise exception.
- Runtime role `alis_app` chỉ có SELECT/INSERT trên audit_events, không sở hữu bảng và không có quyền UPDATE/DELETE/TRUNCATE/ALTER.
- Role migration/admin riêng sở hữu schema và chạy Alembic.
- Reset DEMO dùng script quản trị riêng, không mở endpoint reset và không sửa/xóa audit lịch sử; reset chỉ làm sạch dữ liệu DEMO nghiệp vụ/sandbox, ghi audit event reset.
- Hash-chain/tamper-evident signing chưa thuộc Trial.

## 9. API contract

Mọi mutation yêu cầu Owner Session hoặc internal principal phù hợp, `Idempotency-Key`, input validation và optimistic locking. Agent context không được gọi API Owner.

| Method | Path | Mục đích |
|---|---|---|
| GET | `/health` | Health check, không lộ thông tin nhạy cảm |
| POST | `/api/auth/session` | Tạo Owner Session từ bootstrap secret |
| POST | `/api/auth/logout` | Hủy session |
| GET | `/api/workspaces` | Danh sách workspace |
| POST | `/api/tasks` | Tạo task DRAFT |
| GET | `/api/tasks` | Lọc task |
| GET | `/api/tasks/{id}` | Chi tiết task/timeline |
| POST | `/api/tasks/{id}/submit` | Submit task |
| POST | `/api/tasks/{id}/pause` | Pause task |
| POST | `/api/tasks/{id}/resume` | Resume task |
| POST | `/api/tasks/{id}/cancel` | Cancel task |
| POST | `/api/tasks/{id}/retry` | Tạo attempt mới từ BLOCKED/FAILED |
| GET | `/api/permissions/requests` | Danh sách approval requests |
| POST | `/api/permissions/requests/{id}/approve` | Owner approve đúng request |
| POST | `/api/permissions/requests/{id}/deny` | Owner deny request |
| POST | `/api/permissions/requests/{id}/revoke` | Owner revoke approval chưa consume |
| GET | `/api/audit` | Truy vấn audit |

API security:
- Owner session cookie: HttpOnly, SameSite=Strict; Secure khi dùng HTTPS. CSRF token bắt buộc với mutation.
- Bootstrap secret sinh ngẫu nhiên tại local setup, lưu ngoài repo trong vị trí user-only ACL/Windows Credential Manager; không hardcode hoặc commit.
- Kiểm tra Host/Origin theo allowlist localhost chính xác; không wildcard subdomain/host.
- Không cho Agent principal gọi auth/session, approve, deny, revoke, pause, resume, retry hoặc cancel.
- Idempotency-Key bắt buộc với mọi POST mutation. Cùng key + cùng request hash trả lại kết quả trước; cùng key + payload khác trả conflict.
- Optimistic locking yêu cầu version hiện tại; stale version trả HTTP 409.
- Không nhận arbitrary path, shell command, URL hoặc tool name từ client/agent.

## 10. UI/UX

Trial dùng **Responsive Web mobile-first**, không triển khai PWA/Service Worker.

Bốn màn hình chính:
1. **Task Board & Overview:** KPI trạng thái + task list/filter.
2. **Task Detail:** steps, assignments, checkpoint, output, timeline và inline approval.
3. **Approval Inbox:** actor, action, resource, payload/diff, hash/version, thời hạn; Approve/Deny/Revoke.
4. **Audit & Policy:** Audit Explorer và Policy read-only trong hai tab.

UX:
- Nền sáng, ưu tiên điện thoại và desktop.
- Nhãn chữ luôn đi cùng màu trạng thái.
- Owner session status hiển thị rõ; logout dễ truy cập.
- Approval phải hiển thị nội dung chính xác sẽ được thực thi, không chỉ hiển thị reason do AI cung cấp.
- Không có nút external/production action.
- iPhone được kiểm tra responsive qua browser/devtools; truy cập từ điện thoại thật qua LAN không nằm trong Trial.

## 11. Windows runtime và vận hành

### 11.1 Runtime baseline

- Python 3.12.x, khóa dependency bằng `uv.lock`.
- Node.js 22 LTS, khóa dependency bằng `pnpm-lock.yaml`.
- PostgreSQL 16.x.
- Next.js và FastAPI chạy trực tiếp trên Windows để dev/reload.
- PostgreSQL có thể chạy native hoặc container. Docker Desktop không phải prerequisite; nếu chọn Docker phải xác minh license phù hợp với điều kiện doanh nghiệp. Không yêu cầu Docker nếu chưa được Owner xác nhận.
- Thêm `.gitattributes` để chuẩn hóa text line endings, tối thiểu `* text=auto eol=lf`; thống nhất Git settings để TREE hash reproducible.

### 11.2 Ports và sandbox

- Web: `127.0.0.1:3010`
- API: `127.0.0.1:8010`
- PostgreSQL: `127.0.0.1:5439`
- Sandbox/data: `%LOCALAPPDATA%\ALIS-OS\demo-sandbox` hoặc thư mục local bị Git ignore, tách khỏi source và user documents.
- Kiểm tra port trước khi start; nếu bận thì dừng với hướng dẫn rõ, không tự đổi port âm thầm.

### 11.3 Windows path safety

- Client/agent chỉ truyền resource_id; server map qua allowlist đã cấu hình.
- Không chấp nhận UNC path, drive khác, device path, raw path, traversal segments.
- Resolve canonical path và xác nhận nằm dưới sandbox root; từ chối symlink/junction/reparse point và kiểm tra lại ngay trước thao tác.
- Dùng thao tác file an toàn, hạn chế TOCTOU; output ghi qua temporary file trong sandbox rồi atomic replace.
- Không cho phép shell execution trong Trial.

### 11.4 Scripts vận hành

Dự kiến có:
- `scripts/dev-start.ps1`: kiểm tra runtime/port, start PostgreSQL, chạy migrations, start API/Web.
- `scripts/dev-stop.ps1`: dừng sạch API/Web và database service phù hợp.
- `scripts/demo-reset.ps1`: chỉ chạy khi môi trường DEMO; xác thực sandbox path và chỉ reset dữ liệu demo; không xóa audit.
- `scripts/demo-backup.ps1`: backup PostgreSQL DEMO và sandbox fixtures.

Scripts phải kiểm tra environment/path trước thao tác phá hủy; không chạy trên production.

## 12. Kiểm thử và nghiệm thu

### 12.1 M1 – Trial 1: Workspace & Runtime

- Transition table: mọi transition hợp lệ chạy được; mọi transition không hợp lệ trả conflict.
- Task tạo/submit, tối đa 5 steps, assign mock agents, review ACCEPT/REJECT.
- Pause/resume từ checkpoint, cancel, retry tạo attempt mới.
- Idempotency: request lặp không tạo task/step/attempt trùng.
- Concurrency: hai worker cùng claim task chỉ một worker thành công.
- AgentAdapter schema validation; adapter không gọi executor.
- Backend restart không mất task/step/audit đã commit.

### 12.2 M2 – Trial 2: Broker & Security

- Local Auth: thiếu session hoặc secret sai → 401; thiếu/sai CSRF hoặc Host/Origin → 403.
- Agent principal gọi endpoint Owner → 403.
- Policy role/resource/domain sai → DENY.
- Payload đổi sau approval → DENY.
- Attempt/step/resource_version/policy_version mismatch → DENY.
- Approval expired/revoked/consumed → DENY.
- Hai request consume approval đồng thời: chỉ một execution được tạo.
- Broker unavailable hoặc DB unavailable → không action nào được chạy.
- Architecture test xác nhận agents/orchestrator không import executors.
- Path tests: traversal, UNC, drive khác, symlink/junction/reparse point → DENY.
- DB role app UPDATE/DELETE audit_events → PostgreSQL raise exception.
- Secret scan không phát hiện credential trong repo.
- E2E: Owner tạo task → Researcher đọc DEMO → yêu cầu draft → Owner approve → sandbox draft tạo một lần → Reviewer ACCEPT → DONE; audit đầy đủ.

### 12.3 Tiêu chí pass/fail

- 100% test case bắt buộc trong M1/M2 PASS; không chấp nhận skip test bảo mật.
- 0 Critical/High security finding còn mở.
- Mọi negative security test phải chứng minh action không xảy ra và audit outcome phù hợp.
- Không có secret hoặc production connector.
- Tester và Reviewer độc lập xác nhận cùng commit/TREE.
- CMD-OFFICE tối đa 2 vòng sửa cho mỗi milestone; sau mỗi vòng phải chạy lại toàn bộ test/review liên quan.
- M1 PASS là điều kiện vào M2; M2 PASS mới hoàn thành Trial 1–2.
- Chưa phải release; phát hành cần lệnh riêng của Owner.

## 13. Milestone và quy trình CMD-OFFICE

**M1 – Workspace & Task Runtime**
- Modular monolith, DB schema/migrations, task_steps, AgentAdapter mock, state machine, checkpoint, idempotency, responsive Task Board/Detail cơ bản.
- Broker ở chế độ stub deny-all cho write/draft; chỉ cho phép demo.read theo allowlist.
- M1 nghiệm thu độc lập trước.

**M2 – Permission Broker & Security**
- Owner local auth/CSRF/Host guard.
- Policy matrix, payload-bound approval, atomic single-use, revoke/expiry.
- Broker-mediated Executor, sandbox, audit DB trigger/roles.
- Approval Inbox, Audit/Policy UI và security suite.
- M2 nghiệm thu độc lập sau M1.

Quy trình:
1. Product Owner duyệt SPEC v0.3.0.
2. Developer triển khai trên feature branch; không sửa main.
3. Tester độc lập kiểm thử milestone.
4. Reviewer độc lập rà kiến trúc, bảo mật, diff và acceptance.
5. Tối đa 2 vòng sửa/milestone; mỗi vòng phải test/review lại cùng phiên bản.
6. Tạo TREE hash sau khi kiểm tra staged files, secret scan và line endings.
7. Chỉ push khi Tester PASS, Reviewer cho phép và TREE/hash khớp.
8. Không phát hành/production nếu Owner chưa ra lệnh riêng.

## 14. PO decisions – đề xuất mặc định của Tổng quản

| ID | Nội dung | Quyết định đề xuất |
|---|---|---|
| PO-01 | Milestone | Tách M1 Runtime và M2 Broker/Security; nghiệm thu nối tiếp |
| PO-02 | UI | Responsive Web mobile-first; hoãn PWA |
| PO-03 | Backend | FastAPI modular monolith |
| PO-04 | Database | PostgreSQL 16 local; Docker optional, không bắt buộc |
| PO-05 | Runtime | Mock AgentAdapters theo contract; chưa gọi AI thật |
| PO-06 | Authentication | Single-owner local session + CSRF/Host/Origin; không multi-user |
| PO-07 | Policy | Deny-by-default, role matrix; draft cần approval |
| PO-08 | Reviewer Reject | BLOCKED; Owner quyết định Retry tạo attempt mới; không auto-rework |
| PO-09 | Repo | Feature branch; bảo toàn main/archive HSE |
| PO-10 | Data | DEMO fixtures only |
| PO-11 | Orca workflow patterns | Chỉ ghi nhận cho roadmap; không tích hợp coding-agent orchestration vào Trial 1-2 |
| PO-12 | Javis token/context patterns | Đưa telemetry contract và context-budget principles vào thiết kế; chưa gọi model thật |
| PO-13 | Tool result shaping / deterministic actions | Định hướng sau M2; Trial chỉ mock và fixture |
| PO-14 | Plugin/CLI execution | Không chạy plugin Python, shell hoặc coding CLI trong Trial |
| PO-15 | Knowledge connector | Second Brain chỉ read-only ở giai đoạn tích hợp sau; Trial không kết nối dữ liệu thật |

## 15. Giới hạn và giả định

- Chưa xác minh cấu hình thực tế máy Windows; phiên bản runtime ở trên là baseline cần kiểm tra khi chuẩn bị môi trường.
- Chưa xác minh điều khoản sử dụng CLI/subscription của AI provider; Trial không gọi provider.
- Docker Desktop licensing phải được xác minh nếu lựa chọn Docker; PostgreSQL native là phương án thay thế.
- Local Auth không chống được malware chạy cùng quyền Windows Owner.
- Chưa kết nối Second Brain hoặc nguồn dữ liệu thật.
- Repo ALIS-OS được đổi tên từ hse_app; nhánh archive bảo toàn mã cũ. SPEC ở nhánh riêng, không thay đổi main.
- Mọi đề xuất là baseline prototype, chỉ điều chỉnh qua review có bằng chứng và phê duyệt.

## 16. Phê duyệt

- Product Owner: Huỳnh Trọng Nghĩa
- Trạng thái: **Chờ duyệt**
- Ngày duyệt: Chưa có
- Phạm vi duyệt: Chưa có
- Ghi chú: **Không bắt đầu code cho đến khi Product Owner xác nhận duyệt SPEC v0.3.0.**

## 17. Học hỏi từ Orca và Javis OS

Phần này ghi nhận các pattern kiến trúc đã được Tổng quản chọn lọc từ nghiên cứu hai dự án. Đây là **định hướng kiến trúc và roadmap**, không tự động mở rộng phạm vi triển khai Trial 1-2. Mọi năng lực chưa nằm trong M1/M2 vẫn phải chờ SPEC/milestone riêng và phê duyệt của Product Owner.

### 17.1 Orca - Deterministic Development Workflow Engine

Nguồn tham khảo: `VirtusLab/orca` (Apache-2.0), tập trung vào workflow phát triển phần mềm có các stage xác định, có thể tiếp tục sau gián đoạn.

**Chấp nhận học hỏi:**
- Workflow có stage rõ ràng: Plan -> Implement -> Review -> Fix -> Final Review.
- Mỗi stage có input, output, trạng thái, điều kiện hoàn tất và artifact/checkpoint riêng.
- Lưu tiến độ bền vững; khi tiến trình dừng, có thể resume từ stage/commit đã hoàn tất thay vì chạy lại toàn bộ.
- Tách vai trò thực hiện và review; kết quả review phải có finding cụ thể, không chỉ trả lời đạt/không đạt.
- Giới hạn số vòng fix, số lần gọi agent, thời gian và độ sâu delegation.
- Mỗi task/workstream làm trong feature branch hoặc Git worktree riêng để tránh ghi đè lẫn nhau.
- Ghi commit/checkpoint theo stage khi workflow thực sự cần; Owner kiểm soát merge và release.
- Dùng fake/stub adapters và temporary Git repositories để kiểm thử workflow không cần gọi model hay mạng.

**Điều chỉnh bắt buộc cho ALIS:**
- Orca chỉ là mẫu tham khảo cho Development Workflow Engine, không phải ALIS Core, Agent Runtime hoặc Permission Broker.
- Mọi file write, shell, Git mutation, GitHub mutation, merge và release phải tạo ActionIntent và đi qua ALIS Permission Broker khi tích hợp.
- Không kế thừa chế độ auto-approve hoặc mặc định cho coding agent quyền ghi/chạy lệnh.
- Không tin rằng prompt hoặc CLI flags là ranh giới bảo mật. Enforcement phải nằm ở broker, OS sandbox và quyền hệ điều hành.
- Không chạy nhiều workflow đồng thời trên cùng working tree. Dùng worktree/branch cô lập hoặc khóa độc quyền; từ chối khi không chứng minh được isolation.
- Owner duyệt merge/release; reviewer độc lập không được tự cấp quyền phát hành.

**Chưa triển khai trong Trial 1-2:** coding agent thật, CLI backend, Git worktree automation, commit tự động, PR creation, shell execution, multi-stage code workflow.

### 17.2 Javis OS - Multi-engine, MCP Hub và Agent Runtime

Nguồn tham khảo: `blogminhquy/javis-os`. Chỉ học pattern và bài học vận hành; không fork hoặc phụ thuộc runtime Javis.

**Chấp nhận học hỏi:**
- Provider/Engine Adapter: chuẩn hóa request/response, model/provider identity, capability, timeout, error và usage telemetry; business logic không phụ thuộc một model.
- MCP/Tool Hub tập trung: công cụ được registry, mô tả schema, phân loại risk/capability và kiểm tra quyền tập trung.
- Tool Result Shaping: lọc, khử trùng lặp, phân trang, tóm tắt hoặc tính toán kết quả ở tầng tool/service trước khi đưa phần cần thiết vào context model.
- Deterministic no-LLM path: tác vụ có input/schema và logic xác định như webhook parse, format, chuyển trạng thái, kiểm tra điều kiện phải có đường chạy trực tiếp không gọi LLM.
- Agent/Skill Registry: mỗi agent khai báo role, nhiệm vụ, capability, skill allowlist và giới hạn runtime; không tự nạp toàn bộ skill/tool của máy.
- Memory/Knowledge tách khỏi prompt: truy xuất theo liên quan và domain; không nạp toàn bộ Second Brain hoặc toàn bộ lịch sử vào mọi lượt.
- Usage Dashboard: đo input/output tokens, cache-read/cache-write nếu provider cung cấp, số lần gọi model/tool, latency, retry, model/provider và cost; phân biệt số đo thực tế với chi phí quy đổi.
- Background task phải có budget, timeout, concurrency limit, cancellation, retry policy và audit; không được chạy loop vô hạn hoặc âm thầm tiêu thụ quota.
- Provider fallback phải kiểm tra capability tương thích (tool calling, structured output, context window) trước khi chuyển model; nếu không tương thích thì fail rõ ràng, không trả lời giả như đã thực thi tool.
- Secrets phải mã hóa bắt buộc; thiếu khả năng mã hóa thì từ chối lưu secret, không fallback plaintext.
- Kết nối knowledge ban đầu read-only; có provenance gồm source path/ID, version/commit và thời điểm truy xuất.

**Điều chỉnh bắt buộc cho ALIS:**
- MCP Hub không được tự quyết định quyền thay Permission Broker. Tool call nào có side effect phải đi qua Broker.
- Agent chỉ được thấy tool/skill nằm trong allowlist của role, task và domain hiện tại.
- Mọi context được truy xuất phải áp dụng domain isolation PERSONAL/BUSINESS/SHARED; Trial hiện chỉ có DEMO.
- Kết quả tool lớn không được trả nguyên trạng vào model; giới hạn bytes/records, redact, truncate có chỉ dẫn và cung cấp reference/pagination khi cần.
- Không tự động ghi memory/Second Brain. Knowledge write-back phải là draft + Owner approval + provenance + audit.
- Subscription CLI và API billing là hai phương thức khác nhau; không giả định gói subscription bao gồm API credits hoặc API entitlement.
- Không lưu API key, OAuth token hoặc session credential trong prompt, log, task output hay Git.

**Chưa triển khai trong Trial 1-2:** kết nối AI thật, MCP server thật, plugin Python, chatbot đa kênh, self-learning, vector search, knowledge sync, cloud provider và background AI loops.

### 17.3 Chuẩn quản trị context và token cho ALIS

Các số liệu benchmark của Javis là số đo trên môi trường/người dùng cụ thể, không phải định mức mặc định cho ALIS. ALIS phải đo trên cùng task, cùng model/provider, cùng input và cùng tiêu chí chất lượng trước khi kết luận tiết kiệm.

Nguyên tắc thiết kế:
1. **Stable prefix first:** system instructions, policy và tool schema ổn định phải đứng trước; thông tin biến động theo session/turn đặt ở phần riêng để tránh phá cache prefix không cần thiết.
2. **Context tiers:** tách system/policy, task context, retrieved knowledge, recent conversation và tool results. Chỉ nạp tầng cần thiết cho bước hiện tại.
3. **Least-context:** chỉ đưa skills/tools liên quan role và task; không nạp toàn bộ skills hoặc toàn bộ tool catalog cho mọi agent.
4. **Bounded history:** giữ nguyên một cửa sổ hội thoại gần nhất; phần cũ được summary có giới hạn, có nguồn tham chiếu và có thể truy xuất lại khi cần. Không coi summary là nguồn sự thật duy nhất.
5. **Tool result budget:** giới hạn số record, bytes và token ước lượng; ưu tiên aggregate/filter ở service layer, không đẩy dữ liệu thô lớn qua nhiều vòng model.
6. **No-LLM when deterministic:** không gọi model chỉ để chuyển đổi dữ liệu có cấu trúc hoặc thực hiện logic xác định.
7. **Per-step budgets:** mỗi task/step có max input, output, tool rounds, wall-clock time, retry và cost budget; chạm trần thì PAUSE/BLOCKED và báo Owner, không âm thầm nâng trần.
8. **Measure cache honestly:** ghi cache read/write riêng khi provider trả số liệu; không cộng cache-read với fresh input rồi diễn giải toàn bộ là token mới tính phí.
9. **Quality guard:** mọi tối ưu context phải có regression set để kiểm tra không mất phủ định, số liệu, đơn vị, tên riêng, điều kiện, nguồn và yêu cầu quan trọng.
10. **Cost transparency:** hiển thị token usage đo được, estimated cost và actual billed cost thành các trường riêng; giá API quy đổi không được gọi là chi phí thực tế của subscription.

Telemetry contract định hướng cho AI adapter:
- `provider`, `model`, `engine_type`, `task_id`, `attempt_id`, `step_id`, `timestamp`.
- `input_tokens`, `output_tokens`, `cache_read_tokens`, `cache_write_tokens` (nullable nếu provider không cung cấp).
- `tool_calls`, `tool_result_bytes`, `latency_ms`, `retry_count`.
- `estimated_cost_usd`, `actual_cost_usd` (nullable; không tự suy ra actual cost).
- `context_profile`, `skills_loaded`, `tools_exposed`, `truncation_applied`, `quality_check_result`.

Trong Trial 1-2, mock adapter chỉ giữ telemetry schema và test serialization; token/cost fields là null. Không tạo số liệu giả để minh họa hiệu quả.

### 17.4 Roadmap tích hợp sau Trial 1-2

| Giai đoạn | Năng lực xem xét | Điều kiện vào |
|---|---|---|
| R1 - Agent Adapter | Provider adapters, capability negotiation, normalized usage telemetry | M1/M2 PASS; SPEC tích hợp AI được duyệt |
| R2 - Context & Cost | Context tiers, skill/tool allowlist, token dashboard, result shaping | Có benchmark baseline và regression tests |
| R3 - Workflow Engine | Plan/Implement/Review/Fix, checkpoint/resume, bounded fix loop | Broker + sandbox đã được kiểm chứng; worktree isolation |
| R4 - Knowledge Connector | Second Brain read-only, provenance, domain filter | Read-only connector + access test + audit |
| R5 - Deterministic Automation | Direct tool execution cho tác vụ schema cố định, không gọi LLM | Broker action policy, webhook authentication, idempotency và replay protection |
| R6 - Real Agents | Agent teams, background workers, provider fallback | Budget, concurrency, cancellation, observability và human approval |

Không giai đoạn nào tự động được xem là đã duyệt chỉ vì được ghi trong roadmap.

### 17.5 Benchmark và nghiệm thu cho các tích hợp tương lai

Mỗi năng lực tích hợp phải có benchmark trước/sau:
- Cùng task set, input, model/provider/version và tiêu chí chất lượng.
- Ghi median và p95 latency; input/output/cache tokens; tool calls; retries; estimated/actual cost nếu có.
- Đo riêng cold start, warm/cache-hit, background và multi-agent.
- So sánh output completeness/correctness bằng regression cases; không chấp nhận tiết kiệm token nếu làm mất thông tin hoặc tăng lỗi.
- Test prompt injection qua retrieved documents/tool outputs; nội dung bên ngoài luôn là untrusted data, không được phép thay đổi policy.
- Test timeout, provider outage, cancellation, duplicate delivery, process restart và resume.
- Ghi rõ benchmark date, commit, config, source data và giới hạn đo.

Ngưỡng chấp nhận cụ thể phải được xác lập từ baseline thực nghiệm; không tự đặt phần trăm tiết kiệm token khi chưa đo.

## 18. Lịch sử cập nhật SPEC

- **v0.3.0-draft (2026-12-05):** bổ sung các pattern được chọn lọc từ Orca và Javis OS: deterministic development workflow, checkpoint/resume, isolated worktree, broker-gated coding actions, provider/MCP adapters, skill/tool allowlist, tool result shaping, deterministic no-LLM path, token/context budgets, usage telemetry, knowledge read-only và roadmap tích hợp sau Trial. Không mở rộng phạm vi code M1/M2; vẫn chờ Product Owner phê duyệt.
- **v0.2.0-draft (2026-12-04):** bổ sung phản biện bảo mật/runtime, tách M1/M2, approval binding, broker-only execution, audit append-only và Windows path safety.

