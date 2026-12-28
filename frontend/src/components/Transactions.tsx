import { useState } from 'react'
import type { Props } from '../App'
import { brl, parseMoney, today, uid } from '../lib/finance'

export default function Transactions({ state, update }: Props) {
  const [type, setType] = useState<'in' | 'out'>('out')
  const [month, setMonth] = useState(today().slice(0, 7))
  const list = state.transactions.filter(t => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date))
  return <main className="grid gap-4">
    <form className="card grid gap-2 sm:grid-cols-3" onSubmit={e => {
      e.preventDefault()
      const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
      const amount = parseMoney(f.amount)
      if (amount <= 0) return alert('Informe um valor maior que zero.')
      update(s => ({ ...s, transactions: [...s.transactions, { id: uid(), type, amount, date: f.date, category: f.category, description: f.description, kind: type === 'out' ? f.kind as 'fixa' | 'variavel' : undefined }] }))
      e.currentTarget.reset()
    }}>
      <select value={type} onChange={e => setType(e.target.value as 'in' | 'out')} aria-label="Tipo"><option value="out">Saída</option><option value="in">Entrada</option></select>
      <input name="amount" inputMode="decimal" placeholder="Valor (R$)" required />
      <input name="date" type="date" defaultValue={today()} required aria-label="Data" />
      <input name="category" placeholder="Categoria" list="cats" required />
      <datalist id="cats">{['Salário', 'Renda extra', 'Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Cuidados', 'Saúde'].map(c => <option key={c} value={c} />)}</datalist>
      <input name="description" placeholder="Descrição" />
      {type === 'out' && <select name="kind" aria-label="Natureza"><option value="variavel">Despesa variável</option><option value="fixa">Despesa fixa</option></select>}
      <button className="btn">Salvar lançamento</button>
    </form>
    <section className="card">
      <input type="month" value={month} onChange={e => setMonth(e.target.value)} aria-label="Mês" />
      {!list.length && <p className="mute mt-3">Nenhum lançamento neste mês. Use o formulário acima.</p>}
      {list.map(t => <div key={t.id} className="flex justify-between gap-3 py-3 border-b border-(--line)">
        <div className="min-w-0 break-words"><b>{t.description || t.category}</b>
          <p className="mute">{t.date.split('-').reverse().join('/')}, {t.category}{t.kind && (t.kind === 'fixa' ? ', fixa' : ', variável')}</p></div>
        <div className="text-right shrink-0"><p style={{ color: `var(--${t.type})` }}>{t.type === 'in' ? '+' : '−'} {brl(t.amount)}</p>
          <button className="mute underline" onClick={() => confirm('Excluir lançamento?') && update(s => ({ ...s, transactions: s.transactions.filter(x => x.id !== t.id) }))}>Excluir</button></div>
      </div>)}
    </section>
  </main>
}
