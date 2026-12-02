// Read an image file as a data URL, shrunk so projects stay small enough to save and share.
export function readImage(f: File, max = 1024): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onerror = () => rej(r.error)
    r.onload = () => {
      const img = new Image()
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k)
        c.height = Math.round(img.height * k)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        res(c.toDataURL(f.type === 'image/png' || f.type === 'image/svg+xml' ? 'image/png' : 'image/jpeg', 0.85))
      }
      img.onerror = () => rej(new Error('Could not read that image'))
      img.src = String(r.result)
    }
    r.readAsDataURL(f)
  })
}
