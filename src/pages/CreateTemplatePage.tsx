import { useEffect, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { Button } from '@/components/ui/button'
import { TemplateEditor } from '@/components/TemplateEditor'
import type { SignatureZone, CsignFile } from '@/lib/csign'
import { downloadCsign } from '@/lib/csign'
import { saveTemplate } from '@/lib/storage'
import { toast } from 'sonner'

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
  onBack: () => void
  onDone: () => void
}

export function CreateTemplatePage({ onBack, onDone }: Props) {
  const [pdfBase64, setPdfBase64] = useState<string | null>(null)
  const [pdfName, setPdfName] = useState('')
  const [pages, setPages] = useState<PageInfo[]>([])
  const [zones, setZones] = useState<SignatureZone[]>([])
  const [templateName, setTemplateName] = useState('')

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setPdfBase64(reader.result as string)
      setPdfName(file.name.replace(/\.pdf$/i, ''))
      setTemplateName(file.name.replace(/\.pdf$/i, ''))
      setZones([])
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  useEffect(() => {
    if (!pdfBase64) return
    let cancelled = false
    async function render() {
      const data = atob(pdfBase64!.replace(/^data:application\/pdf;base64,/, ''))
      const bytes = Uint8Array.from(data, c => c.charCodeAt(0))
      const pdf = await pdfjsLib.getDocument({ data: bytes }).promise
      const rendered: PageInfo[] = []
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 1.5 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        await page.render({ canvasContext: canvas.getContext('2d')!, viewport, canvas }).promise
        rendered.push({ canvas, width: viewport.width, height: viewport.height })
      }
      if (!cancelled) setPages(rendered)
    }
    render()
    return () => { cancelled = true }
  }, [pdfBase64])

  const buildCsign = (): CsignFile => ({
    version: 1,
    name: templateName || pdfName,
    pdfBase64: pdfBase64!,
    zones,
  })

  const handleSave = async () => {
    if (zones.length === 0) {
      toast.error('請至少標記一個簽名區域')
      return
    }
    await saveTemplate(buildCsign())
    toast.success('模板已儲存')
    onDone()
  }

  const handleDownload = () => {
    if (zones.length === 0) {
      toast.error('請至少標記一個簽名區域')
      return
    }
    downloadCsign(buildCsign(), templateName || pdfName)
    toast.success('.csign 檔案已下載')
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="sticky top-0 z-10 bg-background border-b border-border px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>← 返回</Button>
          <span className="font-medium text-sm">建立簽名模板</span>
        </div>
        {pdfBase64 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {zones.length} 個簽名區
            </span>
            <Button variant="outline" size="sm" onClick={handleDownload}>下載 .csign</Button>
            <Button size="sm" onClick={handleSave}>儲存模板</Button>
          </div>
        )}
      </div>

      <main className="flex-1 overflow-auto p-4 flex flex-col items-center gap-6">
        {!pdfBase64 ? (
          <div className="max-w-md w-full mt-16 flex flex-col items-center gap-4">
            <label className="w-full border-2 border-dashed border-border rounded-xl p-12 flex flex-col items-center gap-3 cursor-pointer hover:border-primary hover:bg-muted/30 transition-colors">
              <input type="file" accept=".pdf" className="hidden" onChange={handleFileChange} />
              <div className="text-4xl">📄</div>
              <div className="font-medium">點此選擇 PDF 檔案</div>
              <div className="text-sm text-muted-foreground">或拖放到此區域</div>
            </label>
          </div>
        ) : (
          <>
            <div className="w-full max-w-xl flex items-center gap-2">
              <label className="text-sm font-medium shrink-0">模板名稱</label>
              <input
                value={templateName}
                onChange={e => setTemplateName(e.target.value)}
                className="flex-1 border border-border rounded-md px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              在 PDF 上拖拉框選要簽名的區域（可設定多個）
            </p>
            <TemplateEditor pages={pages} zones={zones} onChange={setZones} />
          </>
        )}
      </main>
    </div>
  )
}
