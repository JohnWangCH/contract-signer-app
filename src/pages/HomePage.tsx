import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { listTemplates, deleteTemplate, loadTemplate } from '@/lib/storage'
import { readCsignFromFile } from '@/lib/csign'
import type { CsignFile } from '@/lib/csign'
import { toast } from 'sonner'

type View =
  | { type: 'home' }
  | { type: 'create' }
  | { type: 'sign'; csign: CsignFile }

interface Props {
  onNavigate: (view: View) => void
}

export function HomePage({ onNavigate }: Props) {
  const [templates, setTemplates] = useState<string[]>([])

  const refresh = () => listTemplates().then(setTemplates)
  useEffect(() => { refresh() }, [])

  const handleDelete = async (name: string) => {
    await deleteTemplate(name)
    toast.success(`已刪除「${name}」`)
    refresh()
  }

  const handleOpenTemplate = async (name: string) => {
    const data = await loadTemplate(name)
    if (data) onNavigate({ type: 'sign', csign: data })
  }

  const handleOpenCsign = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const data = await readCsignFromFile(file)
      onNavigate({ type: 'sign', csign: data })
    } catch {
      toast.error('無法開啟檔案，請確認為有效的 .csign 檔案')
    }
    e.target.value = ''
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-xl font-semibold">合約簽署工具</h1>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 flex flex-col gap-8">
        {/* actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ActionCard
            title="建立新模板"
            desc="匯入 PDF 並標記簽名區域"
            onClick={() => onNavigate({ type: 'create' })}
          />
          <label className="cursor-pointer">
            <input
              type="file"
              accept=".csign"
              className="hidden"
              onChange={handleOpenCsign}
            />
            <ActionCard
              title="開啟 .csign 簽署"
              desc="直接開啟模板檔案並進行簽署"
              onClick={() => {}}
            />
          </label>
        </div>

        {/* saved templates */}
        {templates.length > 0 && (
          <section>
            <h2 className="text-sm font-medium text-muted-foreground mb-3">已儲存的模板</h2>
            <div className="flex flex-col gap-2">
              {templates.map(name => (
                <div
                  key={name}
                  className="flex items-center justify-between border border-border rounded-lg px-4 py-3"
                >
                  <span className="text-sm font-medium truncate">{name}</span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenTemplate(name)}
                    >
                      開始簽署
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDelete(name)}
                    >
                      刪除
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

function ActionCard({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="border-2 border-dashed border-border rounded-xl p-6 text-left hover:border-primary hover:bg-muted/50 transition-colors w-full"
    >
      <div className="font-semibold mb-1">{title}</div>
      <div className="text-sm text-muted-foreground">{desc}</div>
    </button>
  )
}
