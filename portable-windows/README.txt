Dify Chat Desk — Windows portable（免安装 Node / Python / Docker）

你需要什么
- Windows 10/11
- 能访问外网（第一次会下载便携 Node，并拉 npm 依赖）
- 浏览器

你不需要
- 安装 Node.js
- 安装 Python
- 安装 Docker Desktop
- 安装 Git

怎么启动
1. 打开本仓库
2. 双击 portable-windows\start.bat
3. 等第一次下载/安装/构建结束
4. 浏览器打开 http://127.0.0.1:3847

接真实大模型（仍然不用本机 Docker）
1. 去 https://cloud.dify.ai 注册（或你们公司已有的 Dify 地址）
2. 在 Dify 里配置模型供应商（OpenAI / Azure / 国产模型等 API Key）
3. 发布 Chatflow 或 Agent，复制 App API Key
4. 用记事本编辑仓库里的 config\workflows.json，填入 apiKey
5. 编辑 .env：
   DIFY_API_BASE_URL=https://api.dify.ai/v1
   DIFY_CONSOLE_URL=https://cloud.dify.ai
6. 关掉黑窗口，再双击 start.bat

说明
- LLM 密钥只放在 Dify 控制台，不要放进这个前端
- 本机无法在没有 Docker 的情况下自建完整 Dify；请用 Dify Cloud 或别人已经部署好的 Dify
- 若公司禁止本机跑服务，直接用 Cursor 里 Publish 的托管版即可
