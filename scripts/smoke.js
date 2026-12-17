// Injected only in a hidden debug window running against generated dry-run samples.
window.addEventListener('DOMContentLoaded', async () => {
  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms))
  const until = async (label, condition) => {
    const end = Date.now() + 10000
    while (!condition()) {
      if (Date.now() > end) throw new Error(label + ' / ' + document.body.innerText.slice(0, 320))
      await wait(100)
    }
  }
  const button = text => Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes(text))
  const key = (key, ctrlKey = false) => window.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey }))
  const pdfReady = () => Array.from(document.querySelectorAll('canvas')).filter(canvas =>
    canvas.width > 300 && canvas.getContext('2d').getImageData(1, 1, 1, 1).data[3] > 0
  ).length
  try {
    await until('intro', () => button('Choose a folder'))
    button('Choose a folder').click()
    await until('image preview', () => document.querySelector('img')?.naturalWidth > 0)
    await until('text preview', () => document.querySelector('pre')?.textContent.includes('Review this text'))
    await until('PDF preview', pdfReady)
    const pointer = (type, clientX) => document.querySelector('img').dispatchEvent(
      new PointerEvent(type, { bubbles: true, clientX, clientY: 400, pointerId: 1 })
    )
    pointer('pointerdown', 620)
    await wait(100)
    pointer('pointermove', 360)
    await wait(100)
    pointer('pointerup', 360)
    await until('drag left', () => !document.querySelector('img'))
    key('z', true)
    await until('undo', () => document.querySelector('img'))
    key('ArrowLeft')
    await until('second swipe', () => !document.querySelector('img'))
    key('ArrowDown')
    await until('expanded PDF', () => pdfReady() === 2)
    key('Escape')
    await until('close', () => !button('Close'))
    key('ArrowRight')
    await until('keep', () => !document.querySelector('canvas'))
    key('ArrowLeft')
    await until('last card', () => !document.querySelector('pre'))
    key('Enter')
    await until('audio metadata', () => document.querySelector('audio')?.duration === 1)
    key('Escape')
    await until('close audio', () => !document.querySelector('audio'))
    key('k')
    await until('review', () => button('Move 2 items'))
    button('↩ Keep').click()
    await until('restore', () => button('Move 1 item'))
    button('Move 1 item').click()
    await until('done', () => button('Sweep another folder'))
    document.title = 'SWEEP:ok'
  } catch (error) {
    document.title = 'SWEEP:' + String(error)
  }
})
