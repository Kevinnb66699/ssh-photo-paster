# SSH Photo Paster

在 Mac 上复制截图或 Finder 文件，在 Cursor 或 VS Code 的 Remote SSH 终端按 **⌘V**，扩展会自动上传文件并在光标处粘贴远端路径。你可以继续输入问题，扩展不会替你按回车。

## 安装

1. 从 [GitHub Releases](https://github.com/Kevinnb66699/ssh-photo-paster/releases/latest) 下载 `.vsix` 安装包。
2. 在 Mac 上打开 Cursor 或 VS Code，按 **⇧⌘P**，运行 **Extensions: Install from VSIX…**，选择安装包。只需在本机安装。
3. 通过 Remote SSH 打开 Linux 或 macOS 远端文件夹，在集成终端中启动 `claude` 或 `codex`。

## 使用

- 按 ⌃⇧⌘4 截图到剪贴板，或在 Finder 选中一个或多个普通文件按 ⌘C。
- 在 CLI 输入框按 ⌘V。等附件标记或远端路径出现后，继续输入问题，自己按回车发送。
- 文字仍由终端原生粘贴。复制路径文字只会粘贴文字。图片文件保留原格式，剪贴板位图以 PNG 上传。

在 Cursor 连接 Linux 的测试中，Claude Code 2.1.353 将截图和 PNG 文件显示为 `[Image #1]`、`[Image #2]`，Codex CLI 0.178.0 在输入框显示远端路径。具体显示方式取决于 CLI。暂不支持文件夹或符号链接。

## 文字能粘贴，截图没反应

先按 **⇧⌘P**，运行 **SSH Photo Paster: 粘贴图片、文件或文字**。如果这样能上传，检查终端里的 ⌘V 是否被其他快捷键占用。

从 v1.0.1 开始，扩展默认让编辑器优先处理粘贴快捷键，不会改写你的设置。如果你自定义过 `terminal.integrated.commandsToSkipShell`，请在已有数组中追加 `"sshPhotoPaster.paste"`，保留其他条目。已添加过的用户无需重复操作。

如果开启了 `terminal.integrated.sendKeybindingsToShell`，它可能会覆盖上述规则。详见 [VS Code 终端快捷键说明](https://code.visualstudio.com/docs/terminal/advanced#_keyboard-shortcuts-and-the-shell)。

## 范围与存储

快捷键在 Remote SSH 窗口的集成终端中生效，包括普通 shell。上传目标取自该窗口连接的主机。请勿在该窗口的本地终端、二次 SSH、容器或其他与远端不共享 /tmp 的环境里用它传文件。

扩展在 Mac 本机运行，通过 /usr/bin/ssh 单独连接，使用系统 SSH 配置。需已验证的主机密钥及无需交互的登录方式，例如密钥或 ssh-agent。只需在本机安装，不需要远端插件。若 SSH 使用自定义配置文件，请确保系统 ssh 也能用同一主机名连接正确的目标。

每个文件保存在独立的远端 `/tmp/ssh-paste.随机字符串/` 目录中。目录权限为 700，文件权限为 600。文件名中的空格和特殊字符会变成下划线。插件不会自动删除文件，系统可能清理 /tmp。请在使用后自行清理敏感文件。CLI 可能要求确认读取工作区外的文件。

## 测试与打包

在 macOS 上安装 Node.js 20+ 后，在项目根目录运行以下命令。测试使用独立的 macOS 剪贴板，不会覆盖通用剪贴板。

```sh
npm test
npx @vscode/vsce@3.6.2 package --no-dependencies --no-gitHubIssueLinking
```

## 许可证

[MIT](LICENSE)
