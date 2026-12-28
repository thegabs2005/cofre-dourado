import type { Props } from '../App'
import { brl, nextDate, parseMoney, summary, today, uid, type Fixed as F } from '../lib/finance'

export default function Fixed({ state, update }: Props) {
  const pay = (f: F) => confirm(`Registrar pagamento de ${brl(f.amount)} hoje?`) && update(s => ({
    ...s,
    transactions: [...s.transactions, { id: uid(), date: today(), type: 'out', amount: f.amount, category: f.category, description: f.name, kind: 'fixa' }],
    fixed: s.fixed.map(x => x.id === f.id ? { ...x, next: nextDate(x.next, x.every) } : x),
  }))
  return <main className="grid gap-4">
    <form className="card grid gap-2 sm:grid-cols-3" onSubmit={e => {
      e.preventDefault()
      const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
      const amount = parseMoney(f.amount)
      if (amount <= 0) return alert('Informe um valor maior que zero.')
      update(s => ({ ...s, fixed: [...s.fixed, { id: uid(), name: f.name, amount, every: Number(f.every), next: f.next, category: f.category }] }))
      e.currentTarget.reset()
    }}>
      <input name="name" placeholder="Nome (ex.: Cortar cabelo)" required />
      <input name="amount" inputMode="decimal" placeholder="Valor (R$)" required />
      <input name="category" placeholder="Categoria" required />
      <select name="every" aria-label="Frequência"><option value="0">Todo mês</option><option value="15">A cada 15 dias</option><option value="7">Toda semana</option></select>
      <input name="next" type="date" defaultValue={today()} required aria-label="Próximo vencimento" />
      <button className="btn">Adicionar despesa fixa</button>
    </form>
    <p className="mute">Estimativa mensal das fixas: {brl(summary(state).fixedMonthly)}</p>
    {[...state.fixed].sort((a, b) => a.next.localeCompare(b.next)).map(f => <div key={f.id} className="card flex flex-wrap justify-between gap-3">
      <div><b>{f.name}</b> {brl(f.amount)}<p className="mute" style={f.next < today() ? { color: 'var(--out)' } : undefined}>{f.next < today() ? 'Atrasada desde' : 'Vence em'} {f.next.split('-').reverse().join('/')}</p></div>
      <div className="flex gap-2"><button className="btn" onClick={() => pay(f)}>Paguei</button>
        <button className="ghost" onClick={() => confirm('Excluir despesa fixa?') && update(s => ({ ...s, fixed: s.fixed.filter(x => x.id !== f.id) }))}>Excluir</button></div>
    </div>)}
  </main>
}
