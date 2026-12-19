// Executed by macOS osascript. Do not treat plain text paths as file references.
ObjC.import('AppKit')

function readClipboard(board) {
    const types = ObjC.deepUnwrap(board.types) || []
    if (types.includes('public.file-url')) {
        const files = board.pasteboardItems
        const paths = []
        for (let i = 0; i < files.count; i++) {
            const url = $.NSURL.URLWithString(files.objectAtIndex(i).stringForType('public.file-url'))
            if (url.isFileURL) paths.push(ObjC.unwrap(url.path))
        }
        if (!paths.length) throw new Error('无法读取 Finder 文件')
        return JSON.stringify(paths)
    }

    if (!types.includes('public.png') && !types.includes('public.tiff')) return 'text'
    let png = board.dataForType('public.png')
    if (!png.length) {
        const bitmap = $.NSBitmapImageRep.imageRepWithData(board.dataForType('public.tiff'))
        png = bitmap.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({}))
    }
    if (!png.length) throw new Error('无法读取剪贴板图片')
    $.NSFileHandle.fileHandleWithStandardOutput.writeData(png)
}

function run() {
    return readClipboard($.NSPasteboard.generalPasteboard)
}
