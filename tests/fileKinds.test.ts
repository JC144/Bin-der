import { describe, expect, it } from 'vitest'
import { extOf, kindOf, SERVABLE_KINDS } from '../src/shared/fileKinds'

describe('kindOf', () => {
  it('classifies common types', () => {
    expect(kindOf('photo.JPG', false)).toBe('image')
    expect(kindOf('index.ts', false)).toBe('text')
    expect(kindOf('doc.pdf', false)).toBe('pdf')
    expect(kindOf('clip.mp4', false)).toBe('video')
    expect(kindOf('song.mp3', false)).toBe('audio')
    expect(kindOf('archive.zip', false)).toBe('generic')
    expect(kindOf('anything', true)).toBe('folder')
  })

  it('blocks executables regardless of case', () => {
    for (const name of ['setup.exe', 'SETUP.EXE', 'run.bat', 'script.ps1', 'shortcut.lnk', 'lib.dll']) {
      expect(kindOf(name, false)).toBe('blocked')
    }
  })

  it('never marks blocked kinds servable', () => {
    expect(SERVABLE_KINDS.has(kindOf('evil.exe', false))).toBe(false)
    expect(SERVABLE_KINDS.has(kindOf('note.txt', false))).toBe(false)
    expect(SERVABLE_KINDS.has(kindOf('pic.png', false))).toBe(true)
  })

  it('extOf handles dotfiles and no extension', () => {
    expect(extOf('README')).toBe('')
    expect(extOf('.gitignore')).toBe('')
    expect(extOf('a.b.C')).toBe('c')
  })
})
