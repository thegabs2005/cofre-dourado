import { useEffect, useRef, useState } from 'react'
import * as api from './lib/api'
import { initial, type State } from './lib/finance'
import Dashboard from './components/Dashboard'
import Transactions from './components/Transactions'
import Fixed from './components/Fixed'
import Goals from './components/Goals'

export type Props = { state: State; update: (fn: (s: State) => State) => void }
const tabs = { Início: Dashboard, Lançamentos: Transactions, Fixas: Fixed, Metas: Goals }

export default function App() {
  const [state, setState] = useState<State>()
  const [tab, setTab] = useState<keyof typeof tabs>('Início')
  const [error, setError] = useState('')
  const latest = useRef<State>(undefined), version = useRef(0), queue = useRef(Promise.resolve())

  async function reload() {
    const r = await api.load()
    let data = r.data
    if (!data) {
      // Primeiro acesso: aproveita dados do app antigo, se estiverem neste mesmo endereço.
      const old = localStorage.getItem('finance-organizer-v1')
      data = { ...initial(), ...(old ? JSON.parse(old) : {}) } as State
    }
    version.current = r.version; latest.current = data; setState(data)
  }
  useEffect(() => { if (api.hasToken()) reload().catch(e => setError(e.message)) }, [])

  const update: Props['update'] = fn => {
    const next = fn(latest.current!)
    latest.current = next; setState(next)
    // Fila: um salvamento por vez, sempre com o estado mais recente.
    queue.current = queue.current.then(async () => {
      try { version.current = (await api.save(latest.current!, version.current)).version; setError('') }
      catch (e) {
        if ((e as Error).message === 'conflito') { await reload(); setError('Outro aparelho salvou antes. Recarreguei os dados; refaça a última ação.') }
        else setError('Não foi salvo. Confira a conexão e repita a ação.')
      }
    }).catch(() => setError('Sem conexão com o servidor.'))
  }

  if (!api.hasToken()) return (
    <form className="card max-w-sm mx-4 sm:mx-auto mt-24 grid gap-3" onSubmit={async e => {
      e.preventDefault()
      try { await api.login(new FormData(e.currentTarget).get('p') as string); location.reload() }
      catch (err) { setError((err as Error).message) }
    }}>
      <h1 className="text-2xl font-bold">Cofre Dourado</h1>
      <input name="p" type="password" placeholder="Sua senha" autoComplete="current-password" required />
      <button className="btn">Entrar</button>
      {error && <p role="alert" className="text-(--out)">{error}</p>}
    </form>
  )
  if (!state) return <p className="p-8">{error || 'Abrindo o cofre…'}</p>
  const Page = tabs[tab]
  return (
    <div className="max-w-5xl mx-auto p-4 pb-24 grid gap-4">
      <header className="flex justify-between items-center gap-2">
        <h1 className="text-lg font-bold">Cofre Dourado</h1>
        <div className="flex gap-2">
          <button className="ghost" onClick={() => {
            const el = document.documentElement, t = el.dataset.theme === 'dark' ? 'light' : 'dark'
            el.dataset.theme = t; localStorage.setItem('tema', t)
          }}>Trocar tema</button>
          <button className="ghost" onClick={api.logout}>Sair</button>
        </div>
      </header>
      <nav className="fixed bottom-0 inset-x-0 z-10 flex justify-around p-2 bg-(--card) border-t border-(--line) sm:static sm:justify-start sm:gap-2 sm:rounded-xl sm:border">
        {(Object.keys(tabs) as (keyof typeof tabs)[]).map(t =>
          <button key={t} className={t === tab ? 'btn text-sm' : 'px-2 py-2 text-sm'} onClick={() => setTab(t)}>{t}</button>)}
      </nav>
      {error && <p role="alert" className="card text-(--out)">{error}</p>}
      <Page state={state} update={update} />
    </div>
  )
}
