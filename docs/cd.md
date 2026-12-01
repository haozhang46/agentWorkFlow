# CD（公开说明）

本仓库面向公开；**主机、密钥、自建 Dify compose** 只在私有 Git submodule `deploy/`（需授权才能拉）。

## 克隆含私有部署

```bash
git clone --recurse-submodules <this-repo-url>
# 已有克隆：
git submodule update --init --remote deploy
```

无私有仓权限时，`deploy/` 不可用；不影响本地 `pnpm dev` 与通用 Docker 构建。

## 公开仓交付物

| 路径                                | 说明                                                     |
| ----------------------------------- | -------------------------------------------------------- |
| `Dockerfile`                        | 聊天台 FE 多阶段构建                                     |
| `docker-compose.yml`                | 本地/通用运行（环境变量注入 Dify 地址）                  |
| `.github/workflows/deploy-chat.yml` | 可选：构建推送镜像并用 SSH Secrets 发布（**不写死 IP**） |

## Secrets（可选 CD）

在 GitHub → Settings → Secrets 配置：

- `SSH_PRIVATE_KEY`（必填）
- `SSH_HOST` / `SSH_USER`（可选）
- 运行时 Dify 地址用主机 `.env`，不要写进公开 YAML

私有步骤、Dify 拆分与排障见 submodule 内 `deploy/cd.md`、`deploy/dify-split/README.md`。
