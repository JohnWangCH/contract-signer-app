export interface SignatureZone {
  id: string
  page: number // 0-indexed
  x: number    // relative to page width (0-1)
  y: number    // relative to page height (0-1)
  width: number
  height: number
  signature?: string // base64 PNG data URL after signing
}

export interface CsignFile {
  version: 1
  name: string
  pdfBase64: string
  zones: SignatureZone[]
}

export function encodeCsign(data: CsignFile): string {
  return JSON.stringify(data)
}

export function decodeCsign(raw: string): CsignFile {
  const parsed = JSON.parse(raw) as CsignFile
  if (parsed.version !== 1) throw new Error('不支援的 .csign 版本')
  return parsed
}

export async function readCsignFromFile(file: File): Promise<CsignFile> {
  const text = await file.text()
  return decodeCsign(text)
}

export function downloadCsign(data: CsignFile, filename: string) {
  const blob = new Blob([encodeCsign(data)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.csign') ? filename : `${filename}.csign`
  a.click()
  URL.revokeObjectURL(url)
}
