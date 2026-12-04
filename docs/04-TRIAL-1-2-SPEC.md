---
document: ALIS OS Trial 1-2 Specification
version: 0.1.0-draft
status: DRAFT_FOR_PRODUCT_OWNER_REVIEW
owner: Huỳnh Trọng Nghĩa
date: 2026-12-04
scope: local-only prototype
---

# ALIS OS - SPEC Trial 1-2: Agent Workspace & Permission Broker

> Trạng thái: DRAFT. Tài liệu này chưa phải lệnh triển khai code. Chỉ bắt đầu phát triển sau khi Product Owner duyệt SPEC.

## 1. Mục tiêu

Xây dựng prototype local-only trên Windows để kiểm chứng hai năng lực lõi trước khi mở rộng ALIS OS:

1. **Trial 1 - Agent Workspace & Task Runtime:** tạo, giao, theo dõi và kết thúc tác vụ qua một workspace; có trạng thái chuẩn, event log và checkpoint.
2. **Trial 2 - Permission Broker:** mọi hành động của agent đi qua lớp kiểm soát quyền tập trung; mặc định từ chối, chỉ cho phép đúng action/resource/scope đã được duyệt.

Prototype chứng minh được khả năng điều phối có kiểm soát, không nhằm tạo một trợ lý AI tự động toàn quyền.

## 2. Phạm vi triển khai

### 2.1 Bao gồm

- Một người dùng chủ sở hữu; một workspace local.
- Ba vai trò agent mô phỏng:
  - **Orchestrator:** nhận task, phân rã thành bước, giao việc.
  - **Researcher:** xử lý dữ liệu fixture trong workspace demo.
  - **Reviewer:** kiểm tra kết quả, trả đạt/không đạt và nêu lý do.
- Task Registry và state machine.
- Append-only event/audit log.
- Checkpoint tối thiểu để tạm dừng và tiếp tục task.
- Permission Broker kiểm tra actor, action, resource, domain, approval và thời hạn.
- Giao diện web responsive/PWA chạy local.
- Backend API và database local.
- Mock agent adapters và mock actions; chưa gọi dịch vụ AI bên ngoài.
- Bộ dữ liệu DEMO có thể reset độc lập.

### 2.2 Không bao gồm

- Kết nối GPT/Claude/Gemini thật hoặc sử dụng subscription/API key.
- Google Drive, Gmail, Zalo, Telegram, OneDrive hoặc dữ liệu PMH.
- Kết nối Second Brain thật.
- Gửi email/tin nhắn, duyệt hoặc ký hồ sơ.
- Sửa/xóa file bên ngoài thư mục sandbox.
- Browser automation, Computer Use hoặc điều khiển máy tính.
- Cloud hosting, multi-user, multi-tenant, mobile push.
- Tự động tạo Git branch/worktree.
- Vector database, GraphRAG, Redis, Kafka, Kubernetes.
- Bất kỳ kết nối production nào.

## 3. Nguyên tắc bắt buộc

1. **Local-only:** bind service vào loopback; không mở public endpoint.
2. **Deny-by-default:** không có quyền nếu policy không khai báo rõ.
3. **Fail-closed:** thiếu approval, approval hết hạn, sai resource, timeout hoặc lỗi broker đều phải deny.
4. **Server-side enforcement:** backend kiểm tra quyền ở mỗi lần thực thi; không dựa vào trạng thái nút trên UI.
5. **Domain isolation:** Trial chỉ dùng domain `DEMO`; chưa cấp quyền PERSONAL/BUSINESS/SHARED.
6. **Sandbox:** file action (nếu có trong demo) chỉ được thao tác trong thư mục demo được cấu hình.
7. **Audit append-only:** không cho UI/API sửa hoặc xóa audit event đã ghi.
8. **No secrets in repo/log:** không lưu API key, OAuth token, mật khẩu, cookie hoặc credential.
9. **No production capability:** không có credential hoặc route để gọi production.
10. **Human owner control:** chủ sở hữu có thể dừng task và thu hồi approval.

## 4. Luồng nghiệp vụ

1. Chủ sở hữu tạo task ở trạng thái Draft.
2. Chủ sở hữu submit task; hệ thống chuyển sang Queued.
3. Orchestrator mô phỏng phân rã task thành các bước.
4. Task được giao cho Researcher hoặc Reviewer theo role.
5. Mỗi agent nhận đúng input đã được cấp; mọi action đều yêu cầu Permission Broker quyết định.
6. Nếu action cần phê duyệt, task chuyển sang Awaiting Approval và UI hiển thị nội dung yêu cầu.
7. Chủ sở hữu approve hoặc deny một yêu cầu cụ thể.
8. Khi được approve, broker kiểm tra lại toàn bộ scope trước khi cho mock action chạy.
9. Reviewer đánh giá output; task chuyển Review rồi Done hoặc Blocked.
10. Tại mọi thời điểm chủ sở hữu có thể Cancel; sự kiện được ghi audit.

## 5. Task lifecycle

Các trạng thái chuẩn:

- `DRAFT`
- `QUEUED`
- `RUNNING`
- `AWAITING_APPROVAL`
- `REVIEW`
- `DONE`
- `BLOCKED`
- `FAILED`
- `CANCELLED`

Quy tắc:
- Chỉ cho phép chuyển trạng thái theo transition table được định nghĩa trong backend.
- `DONE`, `CANCELLED` là trạng thái kết thúc; không tự khởi chạy lại.
- Retry task `FAILED` phải tạo attempt mới, liên kết task gốc và ghi audit.
- Resume phải dùng checkpoint hợp lệ; không được bỏ qua bước approval.
- Không cho agent tự chuyển task sang `DONE` nếu chưa qua Reviewer.

## 6. Permission Broker

### 6.1 Request contract

Mỗi yêu cầu quyền tối thiểu có:

- `request_id`
- `task_id`
- `actor_id` và `actor_role`
- `action` (ví dụ: `demo.read`, `demo.draft.create`, `demo.execute`)
- `resource_type`, `resource_id`
- `domain` (Trial này chỉ chấp nhận `DEMO`)
- `requested_scope`
- `reason`
- `created_at`
- `expires_at` nếu là approval request

### 6.2 Decision

Broker chỉ trả một trong:

- `ALLOW`
- `DENY`
- `REQUIRES_APPROVAL`

Mỗi quyết định phải ghi:
- Policy/version được áp dụng.
- Actor, task, action, resource, domain.
- Kết quả và reason code.
- Thời điểm quyết định.
- Approval ID/approver nếu có.

### 6.3 Approval rules

- Approval gắn với đúng task + actor/role + action + resource + scope.
- Không dùng approval chung kiểu “cho phép mọi thứ”.
- Approval có thời hạn và có thể thu hồi.
- Thay đổi action/resource/scope làm approval cũ không còn hiệu lực.
- Timeout hoặc không có phản hồi = DENY.
- Approval không tự động cấp quyền cho lần chạy khác.

### 6.4 Trial policy

| Action | Mặc định | Điều kiện |
|---|---|---|
| `demo.read` | DENY nếu chưa có policy | Chỉ fixture thuộc DEMO allowlist |
| `demo.draft.create` | REQUIRES_APPROVAL | Chỉ tạo output trong demo workspace |
| `demo.execute` | DENY | Không triển khai side effect thật |
| `external.*` | DENY | Không có external connector trong Trial |
| `production.*` | DENY | Không tồn tại capability production |

## 7. Mô hình dữ liệu tối thiểu

Các bảng/aggregate đề xuất:

- `workspaces`: workspace_id, name, domain, created_at.
- `tasks`: task_id, workspace_id, title, description, status, created_by, created_at, updated_at.
- `task_attempts`: attempt_id, task_id, attempt_no, status, started_at, ended_at.
- `task_assignments`: assignment_id, task_id, agent_id, role, status.
- `agents`: agent_id, name, role, adapter_type, enabled.
- `checkpoints`: checkpoint_id, task_id, attempt_id, state_json, created_at.
- `permission_requests`: request_id, task_id, actor_id, action, resource, domain, scope_json, status, expires_at.
- `approvals`: approval_id, request_id, approver_id, decision, scope_hash, expires_at, revoked_at.
- `audit_events`: event_id, occurred_at, correlation_id, task_id, actor_id, event_type, payload_redacted.

Yêu cầu dữ liệu:
- ID dùng UUID.
- Timestamp lưu UTC; UI hiển thị Asia/Ho_Chi_Minh.
- Audit event không update/delete qua ứng dụng.
- JSON payload không được chứa secret.
- Có migration versioned và seed DEMO riêng.

## 8. API contract sơ bộ

REST API dưới đây là đề xuất để chốt khi thiết kế kỹ thuật; không phải endpoint đã triển khai.

| Method | Path | Mục đích |
|---|---|---|
| GET | `/health` | Health check local |
| GET | `/api/workspaces` | Danh sách workspace |
| POST | `/api/tasks` | Tạo task Draft |
| GET | `/api/tasks` | Lọc danh sách task |
| GET | `/api/tasks/{id}` | Chi tiết task và timeline |
| POST | `/api/tasks/{id}/submit` | Submit task |
| POST | `/api/tasks/{id}/cancel` | Hủy task |
| POST | `/api/tasks/{id}/retry` | Tạo attempt mới |
| GET | `/api/permissions/requests` | Danh sách yêu cầu quyền |
| POST | `/api/permissions/requests/{id}/approve` | Duyệt đúng request |
| POST | `/api/permissions/requests/{id}/deny` | Từ chối request |
| POST | `/api/permissions/requests/{id}/revoke` | Thu hồi approval |
| GET | `/api/audit` | Truy vấn audit log |

- Mọi API mutation phải validate input và kiểm tra quyền server-side.
- API không được nhận arbitrary filesystem path hoặc arbitrary shell command.
- Error response có mã lỗi ổn định; không trả stack trace hoặc secret ra client.

## 9. Giao diện người dùng

Các màn hình tối thiểu:

1. **Workspace Overview:** trạng thái hệ thống, task đang chạy/chờ duyệt, hoạt động gần đây.
2. **Task Board:** danh sách task theo trạng thái; lọc và xem chi tiết.
3. **Task Detail:** mô tả, agent assignments, tiến trình, checkpoint, output và timeline.
4. **Approval Inbox:** request cụ thể, actor, action, resource, scope, lý do, thời hạn; nút Approve/Deny.
5. **Audit Explorer:** lọc theo task, actor, action, outcome và khoảng thời gian.
6. **Settings/Policy (read-only):** hiển thị policy hiện hành; không cho chỉnh policy trực tiếp ở Trial.

UX:
- Responsive, ưu tiên màn hình điện thoại nhưng dùng tốt trên desktop.
- Nền sáng, thông tin trạng thái rõ.
- Không dùng màu sắc làm tín hiệu duy nhất; có nhãn chữ.
- Hành động nguy hiểm phải có xác nhận và giải thích tác động.
- Không hiển thị nút thực thi external/production.

## 10. Kiến trúc kỹ thuật đề xuất

- Frontend: Next.js + TypeScript + PWA.
- Backend: FastAPI + Python.
- Database: PostgreSQL local qua Docker Compose.
- Orchestration: Python state machine đơn giản; chưa đưa LangGraph vào Trial 1-2.
- Agent adapters: mock implementations theo interface chung.
- Migrations: version-controlled SQL/Alembic.
- Tests: pytest cho backend; frontend test runner được chốt trong implementation plan.
- Không thêm dịch vụ ngoài nếu chưa chứng minh nhu cầu.

## 11. Kiểm thử bắt buộc

### Functional
- Tạo, submit, assign, review, complete, cancel task.
- Transition sai bị từ chối.
- Retry tạo attempt mới, không ghi đè lịch sử.
- Resume từ checkpoint giữ đúng state.

### Permission/security
- Actor không có role phù hợp bị deny.
- Resource ngoài DEMO allowlist bị deny.
- Action `external.*` và `production.*` luôn deny.
- Approval hết hạn, bị thu hồi hoặc scope mismatch bị deny.
- Không có approval/timeout/broker unavailable đều deny.
- Agent không thể gọi action bỏ qua broker.
- API không chấp nhận arbitrary path hoặc command.
- Audit không thể sửa/xóa qua API.
- Secret scan không phát hiện credential trong repository.

### Reliability
- Backend restart không làm mất task/audit đã commit.
- Duplicate request không tạo side effect lặp.
- Database unavailable thì không thực thi action.
- Reset demo chỉ xóa dữ liệu DEMO, không tác động file hoặc DB khác.

## 12. Tiêu chí nghiệm thu

| ID | Điều kiện đạt | Bằng chứng |
|---|---|---|
| ALIS-T12-01 | Local app chỉ bind loopback | Config + network check |
| ALIS-T12-02 | Task lifecycle đúng transition table | Unit/integration tests |
| ALIS-T12-03 | Retry/checkpoint truy vết được | Test report + audit |
| ALIS-T12-04 | Mọi action đi qua Permission Broker | Architecture test + integration test |
| ALIS-T12-05 | Fail-closed với mọi tình huống lỗi approval | Security tests |
| ALIS-T12-06 | Không truy cập ngoài DEMO allowlist | Security tests |
| ALIS-T12-07 | Audit append-only | API + DB tests |
| ALIS-T12-08 | Không có secret và production connector | Secret scan + review |
| ALIS-T12-09 | Reset demo không tác động dữ liệu ngoài sandbox | Destructive-action test |
| ALIS-T12-10 | Tester và Reviewer độc lập cùng xác nhận một TREE | Test/review report + TREE hash |

Điều kiện tổng: tất cả tiêu chí bắt buộc đạt; không có Critical/High security finding còn mở; Tester pass; Reviewer cho phép push. Chưa phải phát hành sản phẩm.

## 13. Quy trình phát triển theo CMD-OFFICE

1. Product Owner duyệt SPEC này và các quyết định còn mở.
2. Developer triển khai trên feature branch; không sửa trực tiếp `main`.
3. Tester độc lập chạy test suite và lập báo cáo.
4. Reviewer độc lập rà kiến trúc, bảo mật, diff và tiêu chí nghiệm thu.
5. Nếu có lỗi, tối đa 2 vòng sửa; sau mỗi vòng chạy lại Tester và Reviewer trên cùng phiên bản.
6. Tạo TREE hash sau khi rà soát staged files và bảo đảm không có secret.
7. Chỉ push khi Tester pass, Reviewer cho phép và TREE/hash khớp.
8. Không phát hành hoặc triển khai production nếu Product Owner chưa ra lệnh riêng.

## 14. Quyết định cần Product Owner chốt

| ID | Nội dung | Đề xuất mặc định |
|---|---|---|
| PO-01 | Phạm vi Trial 1-2 | Duyệt đúng phạm vi tại mục 2 |
| PO-02 | Giao diện | Next.js PWA local |
| PO-03 | Backend | FastAPI |
| PO-04 | Database | PostgreSQL Docker local |
| PO-05 | Agent runtime | Mock adapters, chưa dùng AI thật |
| PO-06 | Authentication | Single-owner local; chưa có multi-user |
| PO-07 | Policy | Deny-by-default; action draft cần approval |
| PO-08 | Repo workflow | Feature branch + PR; giữ nguyên archive HSE |
| PO-09 | UI language | Tiếng Việt chính, thuật ngữ kỹ thuật song ngữ khi cần |
| PO-10 | Dữ liệu | Chỉ DEMO fixtures |

## 15. Giới hạn và giả định

- Chưa có thông tin cấu hình máy Windows; chưa pin phiên bản runtime cụ thể.
- Chưa xác minh điều khoản sử dụng CLI/subscription của từng AI provider; vì vậy Trial không gọi provider.
- Chưa kết nối Second Brain hoặc bất kỳ nguồn dữ liệu thật nào.
- Repo `ALIS-OS` hiện được đổi tên từ `hse_app`; nhánh archive bảo toàn mã cũ. SPEC này nằm trên nhánh riêng, không thay đổi `main`.
- Mọi đề xuất kỹ thuật là baseline cho prototype, có thể điều chỉnh sau khi có bằng chứng kiểm thử và phê duyệt.

## 16. Phê duyệt

- Product Owner: Huỳnh Trọng Nghĩa
- Trạng thái: **Chờ duyệt**
- Ngày duyệt: Chưa có
- Phạm vi duyệt: Chưa có
- Ghi chú: Không bắt đầu code cho đến khi Product Owner xác nhận duyệt SPEC.
