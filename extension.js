const vscode = require('vscode')
const transfer = require('./transfer')

async function paste() {
    const { window, workspace } = vscode
    const terminal = window.activeTerminal
    if (!terminal) return
    const nativePaste = () => vscode.commands.executeCommand('workbench.action.terminal.paste')
    const cwd = terminal.creationOptions.cwd
    if (vscode.env.remoteName !== 'ssh-remote' || cwd?.scheme === 'file') return nativePaste()

    const items = await transfer.clipboard()
    if (terminal !== window.activeTerminal) return
    if (!items.length) return nativePaste()

    const uri = workspace.workspaceFolders?.[0]?.uri ?? cwd ?? terminal.shellIntegration?.cwd
    const target = transfer.destination(uri)
    await window.withProgress({
        location: vscode.ProgressLocation.Window,
        title: '正在上传至 ' + target.at(-1)
    }, async () => {
        for (const item of items) {
            const file = await transfer.upload(target, item)
            if (terminal !== window.activeTerminal || terminal.exitStatus) {
                throw new Error('终端已切换，未粘贴。已上传至 ' + file)
            }
            terminal.sendText('\x1b[200~' + file + '\x1b[201~ ', false)
        }
    })
}

function activate(context) {
    context.subscriptions.push(vscode.commands.registerCommand('sshPhotoPaster.paste', async () => {
        try {
            await paste()
        } catch (error) {
            vscode.window.showErrorMessage('SSH Photo Paster · ' + error.message)
        }
    }))
}

module.exports = { activate }
