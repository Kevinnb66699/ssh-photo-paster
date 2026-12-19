const { execFile } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { pipeline } = require('node:stream/promises')
const { promisify } = require('node:util')

async function clipboard() {
    const { stdout } = await promisify(execFile)('/usr/bin/osascript',
        ['-l', 'JavaScript', path.join(__dirname, 'clipboard.js')],
        { encoding: 'buffer', maxBuffer: 128 * 1024 * 1024, timeout: 15000 })
    if (stdout[0] === 0x89) return [stdout]
    if (stdout.toString().trim() === 'text') return []
    return JSON.parse(stdout.toString())
}

// Remote SSH uses either an alias or a hex-encoded JSON connection descriptor.
function destination(uri) {
    if (uri?.scheme !== 'vscode-remote' || !uri.authority.startsWith('ssh-remote+')) {
        throw new Error('请在 Remote SSH 窗口打开远端文件夹')
    }
    const id = uri.authority.slice('ssh-remote+'.length)
    const { hostName, user, port } = /^7b[\da-f]+7d$/i.test(id)
        ? JSON.parse(Buffer.from(id, 'hex').toString())
        : { hostName: id }
    if (typeof hostName !== 'string' || !/^[\w:][\w.:-]*$/.test(hostName) ||
        (user !== undefined && !/^[\w][\w.-]*$/.test(user)) ||
        (port !== undefined && !/^\d{1,5}$/.test(port))) {
        throw new Error('无法识别 SSH 主机、用户名或端口')
    }
    return [...(port ? ['-p', String(port)] : []), '--', user ? user + '@' + hostName : hostName]
}

function safeName(file) {
    const name = path.basename(file).normalize('NFC').replace(/[^\p{L}\p{N}._-]/gu, '_')
    return /^\.*$/.test(name) ? 'file' : name
}

async function upload(target, item) {
    const image = Buffer.isBuffer(item)
    const name = image ? 'screenshot.png' : safeName(item)
    const stat = image ? null : await fs.promises.lstat(item)
    if (stat && !stat.isFile()) throw new Error('请复制普通文件，暂不支持文件夹或符号链接')
    const size = image ? item.length : stat.size
    const script = `set -eu; umask 077; d=$(mktemp -d /tmp/ssh-paste.XXXXXXXXXXXX)
f="$d/${name}"
cat > "$f"
test "$(wc -c < "$f")" -eq ${size}
echo "$d"`
    let child
    const finished = new Promise((resolve, reject) => {
        child = execFile('/usr/bin/ssh', ['-T', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
            '-o', 'ConnectTimeout=12', ...target, "sh -c '" + script + "'"], (err, stdout, stderr) => {
            if (err) return reject(new Error(stderr.trim() || 'SSH 上传失败'))
            const dir = stdout.trim().split('\n').pop()
            if (!/^\/tmp\/ssh-paste\.[A-Za-z0-9]{12}$/.test(dir)) return reject(new Error('远端临时目录无效'))
            resolve(dir + '/' + name)
        })
    })
    const input = image ? [item] : fs.createReadStream(item)
    const [remote] = await Promise.all([finished, pipeline(input, child.stdin)])
    return remote
}

module.exports = { clipboard, destination, safeName, upload }
