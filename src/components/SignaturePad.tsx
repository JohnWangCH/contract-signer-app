import { useRef } from 'react'
import ReactSignatureCanvas from 'react-signature-canvas'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  open: boolean
  onConfirm: (dataUrl: string) => void
  onCancel: () => void
}

export function SignaturePad({ open, onConfirm, onCancel }: Props) {
  const padRef = useRef<ReactSignatureCanvas>(null)

  const handleConfirm = () => {
    if (!padRef.current || padRef.current.isEmpty()) return
    const dataUrl = padRef.current.getCanvas().toDataURL('image/png')
    onConfirm(dataUrl)
  }

  const handleClear = () => {
    padRef.current?.clear()
  }

  return (
    <Dialog open={open} onOpenChange={(v: boolean) => { if (!v) onCancel() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>手寫簽名</DialogTitle>
        </DialogHeader>

        <div className="border border-border rounded-md bg-white touch-none" style={{ height: 200 }}>
          <ReactSignatureCanvas
            ref={padRef}
            penColor="black"
            canvasProps={{ className: 'w-full h-full', style: { touchAction: 'none' } }}
          />
        </div>
        <p className="text-xs text-muted-foreground text-center">請在上方框內手寫簽名</p>

        <DialogFooter className="flex gap-2 sm:justify-between">
          <Button variant="outline" onClick={handleClear}>清除</Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onCancel}>取消</Button>
            <Button onClick={handleConfirm}>確認簽名</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
