# 配置小助手 / Config Helper

配置格式转换工具站，打开就能用。全部工具在浏览器本地运行，粘贴的内容不会上传到任何服务器。
中英双语（中文 `/`，英文 `/en/`），首页 15 张卡片全部铺开。

> 项目代号 node-toolbox，站名已定为「配置小助手 / Config Helper」。

## 功能清单

站内工具（9 个，纯前端本地处理）：

- **节点转 Clash**：粘贴 vmess / vless（含 Reality）/ trojan / ss 节点链接或 base64 订阅文本，一键生成 Clash 配置
- **Clash 转节点**：粘贴 Clash 配置，反向提取节点分享链接
- **节点工具**：批量去重、统一改名、按地区/协议筛选、排序
- **订阅合并**：多份订阅文本合并去重，生成新的订阅文本/文件（不托管在线链接）
- **订阅文件管理**：多份订阅保存在本机浏览器，可编辑、删除、导出/导入备份
- **二维码工具**：节点链接或订阅文本生成二维码，手机扫码导入
- **Clash 工具**：换模板、批量改名、关键词/地区过滤、常用设置一键添加
- **自定义 Clash 模板**：用自己的模板（占位符）生成配置，模板保存在本机
- **客户端下载**：主流客户端官方下载入口，按平台分组（只链官方地址）

通用工具卡片（Base64 / Unicode / URL / JSON / Yaml / 更多工具）直接跳到
[996 IT 工具站](https://99688988.xyz/) 对应工具页，本站不重复造轮子。

顶栏带 GitHub 与导航站入口（链接在 `config/site.config.js` 的 `githubUrl` / `navUrl` 修改）。

不做后端功能：无免费节点聚合、无直播测速、无短链接、无节点投稿、无 GitHub 加速。

## 使用说明

1. 打开首页，点要用的工具卡片。
2. 把节点链接 / 订阅文本 / Clash 配置粘贴进输入框。
3. 点生成按钮，复制结果或下载文件，导入你的客户端即可。

订阅与模板只保存在你自己的浏览器里，换设备请用「导出备份」带走。

## 部署方法

两种方法任选其一，**推荐方法二（手动部署）**，步骤最可控，部署完立刻能看效果。

### 方法二（推荐）：手动部署（上传压缩包）

1. 拿到部署包 `deploy.zip`：
   - 如果仓库 Release 里提供了 `deploy.zip`，直接下载；或
   - 本地构建生成：装好 Node.js 后在本目录运行 `node scripts/build.js`，
     再把生成的 `dist/` 文件夹**里面的全部文件**压缩成 zip
     （zip 打开第一层就是 `index.html`，不要多套一层文件夹）。
2. 登录 Cloudflare 控制台 → **Workers 和 Pages** → **创建** → **Pages** → **上传资产**。
3. 项目名**自己随便敲一串随机字母数字**（别照抄任何示例，也别带 node / clash / free / proxy 等词）。
4. 上传 `deploy.zip`，点**部署站点**。
5. 部署完成会给一个 `*.pages.dev` 地址，打开就能看实际效果。
6. 以后更新：重新构建打包，再到该 Pages 项目里**创建新部署**上传新 zip 即可。

### 方法一：连接 GitHub 自动部署（Fork）

1. 先 Fork 本仓库到你自己的 GitHub 账号。
2. 登录 Cloudflare 控制台 → **Workers 和 Pages** → **创建** → **Pages** → **连接到 Git**。
3. 授权并选择你 Fork 的仓库。
4. 项目名**自己随便敲一串随机字母数字**（别照抄任何示例，也别带 node / clash / free / proxy 等词）。
5. 构建设置：框架预设选**无**，构建命令填 `node scripts/build.js`，构建输出目录填 `dist`。
6. 点**保存并部署**，等构建完成，打开给出的 `*.pages.dev` 地址。
7. 以后你 Fork 的仓库有新提交，Cloudflare 会自动重新部署。

### 绑定自己的域名（可选）

在 Pages 项目 → **自定义域** 里添加你的域名并按提示完成 DNS。
绑好后改 `config/site.config.js` 里的 `baseUrl` 为正式域名（不要带结尾斜杠），
重新构建并重新部署，canonical / OG / sitemap 才会指向正式域名。

## 部署后要改的配置（config/site.config.js）

仓库里没有任何真实地址、ID 或密钥，以下都是占位，按需修改后重新构建部署：

| 配置 | 说明 |
| --- | --- |
| `baseUrl` | 正式域名，如 `https://example.com`（占位，绑域名后改） |
| `githubUrl` | 顶栏 GitHub 入口，仓库建好后改成仓库地址 |
| `navUrl` | 顶栏导航站入口 |
| `sponsor.usdtTrc20` | USDT TRC20 赞赏地址，留空则赞赏页不显示 |
| `sponsor.supporters` | 支持者名单，手动维护，只上站长确认的 |
| `selfAds` | 自营广告位数组，留空则广告位隐藏 |
| `adsense.publisherId` | AdSense 过审后填发布商 ID，留空不输出广告代码 |

## 本地开发

```bash
node scripts/build.js    # 生成 dist/（中英双语共 28 页）+ preview.html 单文件预览
node tests/run-tests.js  # 自动化测试
```

直接打开 `preview.html` 也能试用全部工具（单文件，hash 路由）。

说明：`dist/`、`preview.html`、`deploy.zip`、截图都是构建产物，**不提交进仓库**
（已在 `.gitignore` 排除），克隆后运行构建命令即可生成。

源码按主题拆分，没有一整页长文件：

- `config/` 站点配置（域名、赞赏、广告、顶栏链接）
- `src/js/parsers/` 节点链接解析、Clash YAML 生成/解析、base64
- `src/js/tools/` 去重/改名/筛选/订阅合并、Clash 工具、自定义模板、订阅管理逻辑
- `src/js/ui/` 图标、Clash 工具/模板、订阅管理、客户端下载页面 UI
- `src/js/data/` 客户端官方下载链接目录
- `src/js/vendor/` 二维码库（qrcode-generator，MIT，保留版权头；第三方库文件较长，未拆分）
- `src/i18n/` 中英文案与工具目录
- `src/css/` 样式（明亮天蓝/白 + 深色模式）
- `scripts/build.js` 构建 dist + preview.html
- `tests/` Node 自动化测试（样本均为虚构 example.com 服务器）

## 开源说明

本项目以 MIT 许可证开源，见 [LICENSE](LICENSE)。
欢迎 Fork 自行部署；部署实例名请用随机无意义字符串，不要照抄示例。

## 使用条款

本工具仅供学习交流使用，下载后请在 24 小时内删除，不得用于任何违法用途，使用后果由使用者自行承担。
