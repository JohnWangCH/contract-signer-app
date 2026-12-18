import { useCallback, useRef, useState } from 'react'
import type { SignatureZone } from '@/lib/csign'
import { Button } from '@/components/ui/button'

interface PageInfo {
  canvas: HTMLCanvasElement
  width: number
  height: number
}

interface Props {
  pages: PageInfo[]
  zones: SignatureZone[]
  onChange: (zones: SignatureZone[]) => void
}

interface DrawState {
  pageIndex: number
  startX: number
  startY: number
  currentX: number
  currentY: number
  drawing: boolean
}

export function TemplateEditor({ pages, zones, onChange }: Props) {
  const containerRefs = useRef<(HTMLDivElement | null)[]>([])
  const [drawState, setDrawState] = useState<DrawState | null>(null)

  const getRelative = (el: HTMLDivElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect()
    return {
      x: (clientX - rect.left) / rect.width,
      y: (clientY - rect.top) / rect.height,
    }
  }

  const handlePointerDown = (pageIndex: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRefs.current[pageIndex]
    if (!el) return
    el.setPointerCapture(e.pointerId)
    const { x, y } = getRelative(el, e.clientX, e.clientY)
    setDrawState({ pageIndex, startX: x, startY: y, currentX: x, currentY: y, drawing: true })
  }

  const handlePointerMove = (pageIndex: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawState?.drawing || drawState.pageIndex !== pageIndex) return
    const el = containerRefs.current[pageIndex]
    if (!el) return
    const { x, y } = getRelative(el, e.clientX, e.clientY)
    setDrawState(s => s ? { ...s, currentX: x, currentY: y } : s)
  }

  const handlePointerUp = (pageIndex: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawState?.drawing || drawState.pageIndex !== pageIndex) return
    const el = containerRefs.current[pageIndex]
    if (!el) return
    const { x, y } = getRelative(el, e.clientX, e.clientY)

    const minX = Math.min(drawState.startX, x)
    const minY = Math.min(drawState.startY, y)
    const w = Math.abs(x - drawState.startX)
    const h = Math.abs(y - drawState.startY)

    if (w > 0.02 && h > 0.01) {
      const zone: SignatureZone = {
        id: `zone-${Date.now()}`,
        page: pageIndex,
        x: minX,
        y: minY,
        width: w,
        height: h,
      }
      onChange([...zones, zone])
    }
    setDrawState(null)
  }

  const removeZone = useCallback((id: string) => {
    onChange(zones.filter(z => z.id !== id))
  }, [zones, onChange])

  return (
    <div className="flex flex-col gap-6 items-center">
      {pages.map((page, pageIndex) => (
        <div key={pageIndex} className="relative select-none" style={{ width: page.width, maxWidth: '100%' }}>
          <canvas
            ref={el => {
              if (el) {
                el.width = page.canvas.width
                el.height = page.canvas.height
                el.getContext('2d')!.drawImage(page.canvas, 0, 0)
              }
            }}
            className="block w-full shadow-md rounded"
          />

          {/* overlay for drawing */}
          <div
            ref={el => { containerRefs.current[pageIndex] = el }}
            className="absolute inset-0 cursor-crosshair"
            onPointerDown={handlePointerDown(pageIndex)}
            onPointerMove={handlePointerMove(pageIndex)}
            onPointerUp={handlePointerUp(pageIndex)}
          >
            {/* existing zones */}
            {zones.filter(z => z.page === pageIndex).map(zone => (
              <div
                key={zone.id}
                className="absolute border-2 border-blue-500 bg-blue-100/40 group"
                style={{
                  left: `${zone.x * 100}%`,
                  top: `${zone.y * 100}%`,
                  width: `${zone.width * 100}%`,
                  height: `${zone.height * 100}%`,
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center text-blue-600 text-xs font-medium opacity-70">
                  簽名區
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute -top-3 -right-3 w-6 h-6 p-0 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => removeZone(zone.id)}
                >
                  ✕
                </Button>
              </div>
            ))}

            {/* drawing preview */}
            {drawState?.drawing && drawState.pageIndex === pageIndex && (
              <div
                className="absolute border-2 border-dashed border-blue-400 bg-blue-50/30 pointer-events-none"
                style={{
                  left: `${Math.min(drawState.startX, drawState.currentX) * 100}%`,
                  top: `${Math.min(drawState.startY, drawState.currentY) * 100}%`,
                  width: `${Math.abs(drawState.currentX - drawState.startX) * 100}%`,
                  height: `${Math.abs(drawState.currentY - drawState.startY) * 100}%`,
                }}
              />
            )}
          </div>

          <div className="text-center text-xs text-muted-foreground mt-1">第 {pageIndex + 1} 頁</div>
        </div>
      ))}
    </div>
  )
}
