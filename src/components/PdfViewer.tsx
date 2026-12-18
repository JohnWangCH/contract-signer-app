import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString()

interface PageInfo {
  canvas: HTMLCanvasElement
  width: number
  height: number
}

interface Props {
  pdfBase64: string
  scale?: number
  onPagesReady?: (pages: PageInfo[]) => void
  children?: (pages: PageInfo[]) => React.ReactNode
}

export function PdfViewer({ pdfBase64, scale = 1.5, onPagesReady, children }: Props) {
  const [pages, setPages] = useState<PageInfo[]>([])
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    async function render() {
      const data = atob(pdfBase64.replace(/^data:application\/pdf;base64,/, ''))
      const bytes = Uint8Array.from(data, c => c.charCodeAt(0))
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise
      const rendered: PageInfo[] = []

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport, canvas }).promise
        rendered.push({ canvas, width: viewport.width, height: viewport.height })
      }

      if (!cancelled) {
        setPages(rendered)
        onPagesReady?.(rendered)
      }
    }
    render()
    return () => { cancelled = true }
  }, [pdfBase64, scale])

  return (
    <div ref={containerRef} className="flex flex-col gap-4 items-center">
      {pages.length === 0 && (
        <div className="text-muted-foreground text-sm py-8">載入 PDF 中…</div>
      )}
      {children ? children(pages) : pages.map((p, i) => (
        <canvas
          key={i}
          ref={el => { if (el && p.canvas) { el.width = p.canvas.width; el.height = p.canvas.height; el.getContext('2d')!.drawImage(p.canvas, 0, 0) } }}
          className="shadow-md rounded"
          style={{ maxWidth: '100%' }}
        />
      ))}
    </div>
  )
}
