/** Human byte formatting, ported from the mockup. */
export function fmt(b: number): string {
  b = Math.max(0, b)
  if (b >= 1e9) return (b / 1e9).toFixed(2) + ' GB'
  if (b >= 1e6) return (b / 1e6).toFixed(1) + ' MB'
  if (b >= 1e3) return Math.round(b / 1e3) + ' KB'
  return Math.round(b) + ' B'
}

export const KIND_LABEL: Record<string, string> = {
  image: 'Image',
  text: 'Text',
  pdf: 'Document',
  video: 'Video',
  audio: 'Audio',
  folder: 'Folder',
  blocked: 'Executable',
  generic: 'File'
}
