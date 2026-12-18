import { PDFDocument } from 'pdf-lib'
import type { CsignFile } from './csign'

export async function exportSignedPdf(data: CsignFile): Promise<void> {
  const pdfBase64 = data.pdfBase64.replace(/^data:application\/pdf;base64,/, '')
  const pdfBytes = Uint8Array.from(atob(pdfBase64), c => c.charCodeAt(0))
  const pdfDoc = await PDFDocument.load(pdfBytes)
  const pages = pdfDoc.getPages()

  for (const zone of data.zones) {
    if (!zone.signature) continue
    const page = pages[zone.page]
    if (!page) continue

    const { width: pageW, height: pageH } = page.getSize()

    // embed signature image
    const imgData = zone.signature.replace(/^data:image\/png;base64,/, '')
    const imgBytes = Uint8Array.from(atob(imgData), c => c.charCodeAt(0))
    const img = await pdfDoc.embedPng(imgBytes)

    const x = zone.x * pageW
    const pdfY = pageH - (zone.y + zone.height) * pageH // PDF origin is bottom-left
    const w = zone.width * pageW
    const h = zone.height * pageH

    page.drawImage(img, { x, y: pdfY, width: w, height: h })
  }

  const signedBytes = await pdfDoc.save()
  const blob = new Blob([signedBytes as unknown as BlobPart], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${data.name}_已簽署.pdf`
  a.click()
  URL.revokeObjectURL(url)
}
