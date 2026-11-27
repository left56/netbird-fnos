# Local API

All endpoints return `{"status":"ok","data":...}` and are served through the fnOS unified gateway at `/app/netbird-fnos`.

| Endpoint | Data |
| --- | --- |
| `GET /api/health` | API service name |
| `GET /api/version` | embedded version, commit, and build time |
| `GET /api/status` | `state`, `connected`, and optional safe `detail` from the official CLI adapter |
| `GET /api/client` | 当前受控 CLI 的来源、版本、架构、checksum 和能力 |
| `POST /api/connect`, `POST /api/disconnect` | 管理员连接或断开官方 CLI；连接可一次性提交 `managementURL` 与 `setupKey` |
| `GET/POST/PUT/DELETE /api/profiles` | Profiles 查询及管理员管理 |
| `GET /api/networks` | 官方 CLI Networks 列表 |
| `POST /api/networks/select`, `POST /api/networks/deselect` | 管理员选择 Networks / Exit Node 路由 |
| `GET /api/logs/latest` | 最近 100 行经敏感字段脱敏的包装器与 daemon 日志 |

写入端点要求 fnOS 网关的 `X-Trim-Isadmin: true`（或 `1`）Header；读取端点对普通用户可用。客户端由 FPK 内置并随 FPK 升级；独立的版本管理、下载、上传和下载源 API 已移除。`setupKey` 仅作为本次官方 CLI 调用的参数，不会出现在响应、日志或诊断输出中。

When NetBird is not installed or cannot provide structured status, `/api/status` returns `state: "unavailable"` and `connected: false`. It never fabricates a connected state.
