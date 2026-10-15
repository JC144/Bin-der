import fsp from 'node:fs/promises'
import type { TextHead } from '../shared/types'
import { TEXT_HEAD_BYTES } from '../shared/fileKinds'

/**
 * Read the first maxBytes of a file as UTF-8 text.
 * Sniffs the first 8 KB for NUL bytes to detect binary content.
 */
export async function readTextHead(p: string, maxBytes = TEXT_HEAD_BYTES): Promise<TextHead> {
  const fh = await fsp.open(p, 'r')
  try {
    const st = await fh.stat()
    const len = Math.min(st.size, maxBytes)
    const buf = Buffer.alloc(len)
    await fh.read(buf, 0, len, 0)

    const sniffLen = Math.min(len, 8192)
    let isBinary = false
    for (let i = 0; i < sniffLen; i++) {
      if (buf[i] === 0) {
        isBinary = true
        break
      }
    }

    return {
      text: isBinary ? '' : buf.toString('utf8'),
      truncated: st.size > len,
      totalBytes: st.size,
      isBinary
    }
  } finally {
    await fh.close()
  }
}
