# 刘永成 · Liu Yongcheng

[中文主页](https://lifeoak0.github.io/zh/) · [English](https://lifeoak0.github.io/en/)

个人简历、工程作品与研究记录。Next.js Pages Router 在构建时生成静态 HTML。React 负责浏览器交互，TypeScript 开启严格检查。字体、PDF、插图与脚本均随站点部署。无数据库、账户、付费 API 或第三方统计。

## 五分钟启动

建议使用 Node.js 24 和 pnpm 11.25.0。可从 [Node.js](https://nodejs.org/) 安装 Node，再执行 `npm install --global pnpm@11.25.0`。Windows 用户可在 PowerShell 中使用 `pnpm.cmd`。若系统已有 pnpm，跳过安装。

将源码解压到较短的路径，进入含 package.json 的目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开 [开发首页](http://localhost:3000/)。中文为默认语言，`/zh/` 和 `/en/` 可独立分享。站点根路径会读取上次语言偏好。按 Ctrl+C 停止开发服务。

```sh
pnpm test
pnpm build
pnpm start
```

访问 [生产预览](http://127.0.0.1:4173/)。另开一个终端执行 `pnpm test:browser` 可用本机 Chrome 检查初始交付内容。此测试含当前项目数量与 PDF 文件名断言，增删项目时同步更新 tests/browser.mjs。可用环境变量 TEST_URL 指定本地服务地址，用 CHROME_PATH 指向浏览器可执行文件。

已有静态包时，无需安装前端依赖。解压静态 ZIP 后，在含 index.html 的目录执行 `python -m http.server 4173 --bind 127.0.0.1`，macOS 可用 python3。不要双击 HTML，资源使用站点根路径。静态文件适用于独立域名根目录，部署到子目录需同时调整资源和路由。

## 首页点云

点云优先用 WebGL 2 绘制，最高目标为 120 FPS。小屏和低核心数设备使用较少的粒子。WebGL 2 不可用或上下文丢失时会切换到 Canvas 2D。页面转入后台、点云离开视口或手动暂停时停止连续绘制。系统开启“减少动态效果”时默认静止，仍可拖动或用方向键调整角度。

在本地生产预览运行时执行 `pnpm test:frames`。测试会模拟常见的刷新间隔，再在 Chrome 的两个窗口宽度下统计 4 秒内的绘制提交并验证交互。设置环境变量 `NO_WEBGL=1` 可测试 Canvas 2D 回退。结果受浏览器、设备和屏幕刷新率影响，绘制次数并不能保证显示器呈现同样多的帧。

## 先修改这些内容

| 文件 | 修改方法 |
| --- | --- |
| content/profile.json | url 填正式站点源地址，含 https:// 且末尾无斜杠。phone 为带国际区号的电话，email 填公开邮箱，github、linkedin、scholar 填完整 HTTPS 网址。空字符串自动隐藏。 |
| locales/zh.json 与 locales/en.json | 分别管理中文与英文的姓名、介绍、职业方向、教育、工作、项目、研究、技能与界面文字。两份文件保持同样的字段、记录顺序和 id。 |
| public/resume/ | 已包含两个 PDF。手动替换时沿用文件名，或更新 profile.resume 的 zh、en 路径。 |
| public/share.png | 1200 × 630 的社交分享图。在本地生产预览运行时，设置环境变量 `SHARE_PREVIEW=public/share.png` 再执行 `pnpm test:browser` 即可从中文首屏重新生成。检查图片后重新构建。 |
| public/images/ | 可新建此目录保存有使用权的 WebP 或 AVIF。把 portrait 设置为 /images/portrait.webp 后会显示在关于页，hero 改为 portrait 可用照片替换首屏点云。保留 surface 可继续使用点云。 |
| styles/folio.css | 管理方格底纹、衬线标题、页边编号和项目展廊。首页姓名下方轮换的词组在两份语言文件的 folio.topics 中修改。 |
| content/blog/ | 每篇文章为本地 Markdown，支持独立语言、草稿和标签。 |
| lib/model.ts | 只在需要调整演示假设时修改。数值测试在 tests/model.test.mjs。 |

复制现有对象添加记录。JSON 不支持注释或末尾多余逗号。公开配置中不要存放隐私信息，隐藏的字段也可能进入前端资源。仅填写本人有意公开的资料。本版网站和两份下载简历含联系邮箱。若需修改联系方式，请编辑 profile.json，执行 pnpm pdf 再执行 pnpm build，并核对生成的 PDF。

- 教育使用 edu，state 写明在读、毕业、已录取或计划中。条件录取尚未入学，不能写成已取得硕士学位。classes 和 related 分别为课程数组和项目 id 数组。logo 仅填写已获授权的图片路径。
- 关于我使用 aboutText。career 中每项包含方向名称 title 和具体内容 description，preferredLocations 填写意向城市。教育栏的 related 设为空数组可隐藏该校的项目链接。
- 工作使用 work。result 填写已确认的主要成果，tasks 列出个人职责。实习时间、城市与成果为空时不显示。北京数维的英文使用拼音转写并保留中文名，可在确认官方英文名后替换。
- 项目使用 projects。id 选小写字母、数字与短横线，两种语言共用同一 id。categories 中 1 至 5 分别为学术研究、工程项目、软件开发、数据分析和个人作品。可填多个。summary 是概述，其后 sections 依次对应项目背景、研究问题、目标、个人贡献、技术架构、实现方法、实验结果、挑战、收获和未来方向。缺项保留空字符串，避免移动位置。支持 date、status、github、demo、cover 与 stack。没有封面时，三个初始项目使用内置工程示意图。
- 学术研究使用 research。summary 是背景，sections 按 researchSections 中的标题排列。当前研究的问题和拟用指标根据研究方向整理，可随正式方案更新。现有论文题录和 BibTeX 位于 content/profile.json 的 publications。EI 标记依据作者提供的信息，project 字段关联同名项目。Bradley III 高度曲线使用原作业仿真日志抽样值，保存在 content/bradley-height-mm.json。
- profile.skillLinks 用英文技能名映射项目 id 数组。两种语言的技能顺序保持一致。未关联的技能只展示文字。
- profile.publications 仅添加真实论文。必填 title、authors、journal、year，可选 doi（只填标识符）、pdf、github、bibtex。resources 的四个数组依次对应会议、海报、数据、科研代码，每条记录含 zh、en、url。空数组自动隐藏。
- 更新配置后执行 `pnpm build`。请在每次公开发布前检查内容与链接。

## 生成或更换简历

简历文案由 `locales/cv.zh.json` 和 `locales/cv.en.json` 管理。学校、公司和项目日期读取对应语言的站点资料。章节与项目顺序见 `scripts/resume.mjs`，排版见 `scripts/resume.css`。更改项目 id 后请同步修改简历的项目键和顺序。

在安装了 Chrome 与中文字体的电脑上运行 `pnpm pdf`，再执行 `pnpm build`。脚本从双语文件和公开联系方式生成两页 A4 简历，覆盖 public/resume 下的默认两份文件。若已有手工定稿版，请直接替换文件并跳过生成。新增经历后需复核分页、字体和联系方式。简历预览位于关于我与联系区，使用浏览器的 PDF 阅读器，部分手机会交给系统阅读器处理。

## 撰写文章

创建 `content/blog/first-note.zh.md`，英文对应文件为 `first-note.en.md`。同名文件互相切换。单语文章切换时回到另一语言首页。删除 draft 行或改为 false 后再构建，即可发布。

````md
---
title: "文章标题"
summary: "用一两句话概括主要问题"
category: 2
tags: ["BESS", "MATLAB"]
draft: true
---

## 方法

行内公式 $P = E / t$，也可以使用独立公式。

$$
E(t) = E(0) - \\int_0^t P(s)\\,ds
$$

```python
print("Hello")
```
````

可加 date 字段，格式为 YYYY-MM-DD。分类编号按 locales 中 categories 的顺序从 1 到 7。文章标题生成目录，标签和同类文章用于推荐，搜索匹配标题、摘要和标签。公式由 KaTeX 渲染，代码用 highlight.js。仅使用可信本地 Markdown。没有文章时首页自动隐藏文章模块。

## 交互式能源实验室

进入 `/zh/#lab`，按“打开实验室”加载计算模块。初始展示完整 30 秒曲线。点击开始后按时间播放，可暂停与继续。保存场景后改变负荷、功率、容量、惯量、增益或初始 SOC，灰色虚线保留原场景，蓝线表示当前场景。试着保存默认场景后关闭 BESS，再观察频率最低点。参数与场景仅存在于当前页面。

模型采用单区域功率平衡和一阶调速器，50 Hz、1000 MW 基准。第 2 秒发生负荷阶跃，正值表示负荷增加。下垂控制的指令为 −KΔf，正功率表示放电。功率同时受额定值与该步可充放能量限制。每步以 P × Δt / 3600 从 MWh 电量中扣除，时间步长 0.01 s。频率变化率使用功率平衡的导数，最低点使用截至当前的全部积分点。曲线为便于显示而抽样。页面的模型说明给出方程。

这是教学演示，未考虑网络空间分布、变流器延迟、损耗和电池老化。参数是示例值。项目封面的曲线来自同一模型。首屏点云是交互图形。两者均不代表已验证的毕业设计结果或实际设备性能。

## GitHub Pages 部署

如需从 GitHub 一键构建并发布，请看 [GitHub Pages 部署指南](DEPLOY-GITHUB.md)。

生产构建会把样式写进每个 HTML 文件，避免发布后缓存页面引用失效的样式表。GitHub Pages 工作流还会在构建产物可用时保留最近两次成功发布的脚本、样式和字体。只保留 `_next/static` 下的资源，不复制旧页面或简历。

本地生产预览运行时执行 `node tests/release.mjs`，检查外部样式加载失败时的布局与交互。如需回放缓存页面，可在命令末尾附上旧版 GitHub Pages 的 `artifact.tar` 路径。测试只替换中文首页的 HTML，所有静态资源均从测试站点请求。

## 免费静态部署

1. 在 Cloudflare 免费账户的 Workers & Pages 中找 Pages 的 Direct Upload。可上传 dist 目录或其内容打成的 ZIP。确认 ZIP 顶层直接包含 index.html、_next、zh、en 等。不要上传源码包。
2. 选项目名，部署后获得项目的 pages.dev 地址。Direct Upload 后续继续手工上传，有自动 Git 部署需求时应从建项开始选 Git 集成。参见 [Cloudflare Pages 上传说明](https://developers.cloudflare.com/pages/get-started/direct-upload/)。
3. 将 content/profile.json 的 url 改为最终 HTTPS 域名，执行 `pnpm build` 并上传新 dist。此步骤会同步更新 canonical、hreflang、社交卡片 URL、结构化数据、robots.txt 与 sitemap.xml。GitHub Actions 构建时会自动采用 Pages 返回的网址。
4. 通过无痕窗口检查中英文首页、深层项目链接、PDF、/robots.txt 及 /sitemap.xml。静态托管需支持目录下的 index.html。仅公开后搜索引擎才可访问。

### 绑定个人域名

先在 Pages 项目内选择 Custom domains，添加已拥有的域名。若用 www 子域名，在 DNS 服务商处配置 www 的 CNAME 指向项目的 pages.dev 主机名。若用根域名，需在同一 Cloudflare 账户接入该域并按指引设置名称服务器。变更前核对现有邮件等 DNS 记录，等待域名验证、证书签发与 HTTPS 可用后再切换。详见 [Cloudflare 自定义域名](https://developers.cloudflare.com/pages/configuration/custom-domains/)。免费托管不包含域名注册费。

### Google Search Console

1. 正式域名可公开访问后，打开 [Search Console](https://search.google.com/search-console)，添加网域资源，输入域名。
2. 按验证向导把指定 TXT 记录添加到域名 DNS，等待解析后确认验证，保留记录。参考 [所有权验证](https://support.google.com/webmasters/answer/9008080?hl=zh-Hans)。
3. 检查 sitemap.xml 中所有地址为正式域名。在“站点地图”提交完整的 HTTPS 站点地图网址。参见 [提交站点地图](https://support.google.com/webmasters/answer/7451001?hl=zh-Hans)。
4. 使用网址检查工具查看 /zh/、/en/ 和重要项目页，按需请求编入索引。提交不保证收录、排名或生效时间。
