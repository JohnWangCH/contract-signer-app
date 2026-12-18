import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import type { CsignFile, SignatureZone } from '@/lib/csign'
import { SignaturePad } from './SignaturePad'
import { Button } from '@/components/ui/button'
import { exportSignedPdf } from '@/lib/exportPdf'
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
  csign: CsignFile
  onBack: () => void
}

export function SignerView({ csign, onBack }: Props) {
  const [pages, setPages] = useState<PageInfo[]>([])
  const [zones, setZones] = useState<SignatureZone[]>(csign.zones)
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    async function render() {
      const pdfBase64 = csign.pdfBase64.replace(/^data:application\/pdf;base64,/, '')
      const data = atob(pdfBase64)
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
      setPages(rendered)
    }
    render()
  }, [csign])

  const handleSignatureConfirm = (dataUrl: string) => {
    if (!activeZoneId) return
    setZones(prev => prev.map(z => z.id === activeZoneId ? { ...z, signature: dataUrl } : z))
    setActiveZoneId(null)
    toast.success('簽名完成')
  }

  const handleExport = async () => {
    const unsigned = zones.filter(z => !z.signature)
    if (unsigned.length > 0) {
      toast.error(`還有 ${unsigned.length} 個簽名區尚未簽署`)
      return
    }
    setExporting(true)
    try {
      await exportSignedPdf({ ...csign, zones })
      toast.success('PDF 匯出成功')
    } catch {
      toast.error('匯出失敗，請重試')
    } finally {
      setExporting(false)
    }
  }

  const signedCount = zones.filter(z => z.signature).length

  return (
    <div className="flex flex-col min-h-screen">
      {/* header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>← 返回</Button>
          <span className="font-medium text-sm truncate">{csign.name}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {signedCount}/{zones.length} 已簽署
          </span>
          <Button onClick={handleExport} disabled={exporting || signedCount === 0}>
            {exporting ? '匯出中…' : '匯出 PDF'}
          </Button>
        </div>
      </div>

      {/* pdf + zones */}
      <div className="flex-1 overflow-auto p-4 flex flex-col items-center gap-6">
        {pages.length === 0 && (
          <div className="text-muted-foreground text-sm py-16">載入中…</div>
        )}
        {pages.map((page, pageIndex) => (
          <div
            key={pageIndex}
            className="relative"
            style={{ width: page.width, maxWidth: '100%' }}
          >
            <CanvasPage page={page} />

            {zones.filter(z => z.page === pageIndex).map(zone => (
              <ZoneButton
                key={zone.id}
                zone={zone}
                onClick={() => setActiveZoneId(zone.id)}
              />
            ))}
            <div className="text-center text-xs text-muted-foreground mt-1">第 {pageIndex + 1} 頁</div>
          </div>
        ))}
      </div>

      <SignaturePad
        open={!!activeZoneId}
        onConfirm={handleSignatureConfirm}
        onCancel={() => setActiveZoneId(null)}
      />
    </div>
  )
}

function CanvasPage({ page }: { page: PageInfo }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.width = page.canvas.width
    el.height = page.canvas.height
    el.getContext('2d')!.drawImage(page.canvas, 0, 0)
  }, [page])
  return <canvas ref={ref} className="block w-full shadow-md rounded" />
}

function ZoneButton({ zone, onClick }: { zone: SignatureZone; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`absolute border-2 transition-colors ${
        zone.signature
          ? 'border-green-500 bg-transparent'
          : 'border-dashed border-orange-400 bg-orange-50/60 hover:bg-orange-100/60'
      }`}
      style={{
        left: `${zone.x * 100}%`,
        top: `${zone.y * 100}%`,
        width: `${zone.width * 100}%`,
        height: `${zone.height * 100}%`,
      }}
    >
      {zone.signature ? (
        <img
          src={zone.signature}
          alt="簽名"
          className="w-full h-full object-contain"
        />
      ) : (
        <span className="text-orange-500 text-xs font-medium">點此簽名</span>
      )}
    </button>
  )
}
