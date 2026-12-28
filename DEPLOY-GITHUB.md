# 将刘永成的个人网站部署到 GitHub Pages

本包面向 GitHub 个人站点。将新仓库命名为 `你的用户名.github.io`，部署成功后可直接访问 `https://你的用户名.github.io/`。例如用户名为 `yongcheng-example`，仓库名为 `yongcheng-example.github.io`，首页为 `https://yongcheng-example.github.io/`。请用自己 GitHub 个人主页网址中的用户名替换示例。

## 创建仓库

1. 打开 [GitHub 新建仓库](https://github.com/new)，登录自己的 GitHub 账号。
2. 填写全小写的仓库名 `你的用户名.github.io`。GitHub Free 使用公开仓库。
3. 创建空仓库，省略初始 README、.gitignore 和许可文件，便于直接推送现有代码。

## 上传项目

解压本 ZIP，打开直接包含 `package.json` 和 `.github` 的目录。在地址栏输入 `powershell` 并回车，然后逐行运行以下命令。先把 `YOUR_USERNAME` 改成自己的用户名。如果 GitHub 提示登录，请完成登录。

```powershell
git init -b main
git add .
git commit -m "Publish portfolio site"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_USERNAME.github.io.git
git push -u origin main
```

确认 GitHub 仓库里能看到 `.github/workflows/pages.yml` 和 `package.json`。没有 Git 时可安装 [Git for Windows](https://git-scm.com/install/windows)。如果首次提交要求填写作者信息，按 Git 提示配置姓名与邮箱。公开提交可使用 GitHub 提供的 noreply 邮箱。

## 开启 Pages

1. 在仓库选择 **Settings → Pages**。
2. 在 **Build and deployment → Source** 选择 **GitHub Actions**。
3. 进入仓库的 **Actions → Deploy portfolio to GitHub Pages → Run workflow**，选择 **main**，点击运行。首次推送如果发生在开启 Pages 之前，相应部署可能失败。开启 Pages 后手动运行一次即可。
4. 等待流程成功，再回到 **Settings → Pages → Visit site**。把网址放到 GitHub 个人主页的 **Edit profile → Website**，也可以放进简历。

后续每次向 `main` 推送提交，GitHub Actions 会重新部署。工作流用 Pages 提供的站点地址生成首页和各详情页的 canonical、站点地图与社交分享信息。现有资源链接使用站点根路径，所以本包使用以 `.github.io` 结尾的用户站点仓库名。普通项目仓库的子目录地址需要额外做路径适配。

公开版保留原网站配置中的联系邮箱，并已从网站及两份下载简历中移除手机号。课程内容按项目摘要、数据与图表展示。上传公开仓库前可检查 `content/profile.json` 与两份简历，确认页面内容可以公开。
