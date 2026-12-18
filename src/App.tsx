import { useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { HomePage } from '@/pages/HomePage'
import { CreateTemplatePage } from '@/pages/CreateTemplatePage'
import { SignerView } from '@/components/SignerView'
import type { CsignFile } from '@/lib/csign'

type View =
  | { type: 'home' }
  | { type: 'create' }
  | { type: 'sign'; csign: CsignFile }

export default function App() {
  const [view, setView] = useState<View>({ type: 'home' })

  return (
    <>
      {view.type === 'home' && (
        <HomePage onNavigate={setView} />
      )}
      {view.type === 'create' && (
        <CreateTemplatePage
          onBack={() => setView({ type: 'home' })}
          onDone={() => setView({ type: 'home' })}
        />
      )}
      {view.type === 'sign' && (
        <SignerView
          csign={view.csign}
          onBack={() => setView({ type: 'home' })}
        />
      )}
      <Toaster richColors position="top-center" />
    </>
  )
}
