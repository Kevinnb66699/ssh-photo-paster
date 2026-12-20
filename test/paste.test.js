const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
const { destination, safeName } = require('../transfer')

const remote = id => ({ scheme: 'vscode-remote', authority: 'ssh-remote+' + id })

test('Cmd+V in Remote SSH terminals skips the shell by default', () => {
    const { keybindings, configurationDefaults } = require('../package.json').contributes
    const binding = keybindings.find(b => b.command === 'sshPhotoPaster.paste')
    assert.equal(binding.key, 'cmd+v')
    assert.equal(binding.when, 'isMac && remoteName == ssh-remote && terminalFocus')
    assert.deepEqual(configurationDefaults?.['terminal.integrated.commandsToSkipShell'], [binding.command])
})

test('SSH alias and encoded host descriptor', () => {
    assert.deepEqual(destination(remote('dev-box')), ['--', 'dev-box'])
    const id = Buffer.from(JSON.stringify({ hostName: 'example.org', user: 'dev', port: 2200 })).toString('hex')
    assert.deepEqual(destination(remote(id)), ['-p', '2200', '--', 'dev@example.org'])
    for (const invalid of ['-oProxyCommand=bad', 'x; echo oops', '']) {
        assert.throws(() => destination(remote(invalid)))
    }
    assert.throws(() => destination({ scheme: 'file' }))
})

test('file names are safe to insert into a terminal', () => {
    assert.equal(safeName('/a/示例 1.png'), '示例_1.png')
    assert.equal(safeName("/a/ab'$(x)\n\x1b.md"), 'ab___x___.md')
})

// Pass the production reader a private AppKit pasteboard, never the user's clipboard.
const reader = readFileSync(require.resolve('../clipboard.js'), 'utf8')
function sample(setup) {
    const input = reader.replace('return readClipboard($.NSPasteboard.generalPasteboard)', `
        const p = $.NSPasteboard.pasteboardWithUniqueName
        try {
            ${setup}
            return readClipboard(p)
        } finally { p.releaseGlobally }`)
    return execFileSync('/usr/bin/osascript', ['-l', 'JavaScript', '-'], { input })
}

test('text resembling a path stays text', () => {
    assert.equal(sample('p.setStringForType("/tmp/photo.png", $.NSPasteboardTypeString)').toString().trim(), 'text')
})

test('Finder URLs preserve file order and spaces', () => {
    const result = sample('const list = $.NSMutableArray.alloc.init; list.addObject($.NSURL.fileURLWithPath("/tmp/a 1.pdf")); list.addObject($.NSURL.fileURLWithPath("/tmp/图.jpg")); p.writeObjects(list)')
    assert.deepEqual(JSON.parse(result), ['/tmp/a 1.pdf', '/tmp/图.jpg'])
})

test('TIFF and PNG clipboard images return PNG data', () => {
    const png = sample(`
        const pic = $.NSImage.alloc.initWithSize($.NSMakeSize(8,8))
        pic.lockFocus
        $.NSColor.redColor.setFill
        $.NSRectFill($.NSMakeRect(0,0,8,8))
        pic.unlockFocus
        p.setDataForType(pic.TIFFRepresentation, 'public.tiff')`)
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
    const copy = sample(`p.setDataForType($.NSData.alloc.initWithBase64EncodedStringOptions('${png.toString('base64')}',0), 'public.png')`)
    assert.deepEqual(copy, png)
})
