import type { Props } from '../App'
import { brl, initial, parseMoney, summary, tips, today } from '../lib/finance'

export default function Dashboard({ state: s, update }: Props) {
  const m = summary(s)
  const values = m.series.map(p => p.value), min = Math.min(0, ...values), range = Math.max(1, ...values) - min
  const points = values.map((v, i) => `${10 + i * 56},${90 - ((v - min) / range) * 80}`).join(' ')
  const monthsLeft = 12 - new Date().getMonth()
  const top = Math.max(1, m.income, m.expense)
  const field = (label: string, key: 'salary' | 'monthlySave' | 'yearTarget' | 'openingBalance') =>
    <label className="mute">{label}<input inputMode="decimal" key={s[key]} defaultValue={String(s[key]).replace('.', ',')}
      onBlur={e => { const v = parseMoney(e.target.value); if (v !== s[key]) update(x => ({ ...x, [key]: v })) }} /></label>

  return <main className="grid gap-4 md:grid-cols-2">
    <section className="card md:col-span-2" style={{ background: 'linear-gradient(120deg,#0b1f66,#1d56e8)', color: '#fff' }}>
      <p>Saldo atual</p>
      <p className="text-4xl sm:text-6xl font-bold break-words">{brl(m.balance)}</p>
      <p className="mt-2 text-sm">{brl(m.saved)} reservado em metas, {brl(m.free)} livre</p>
    </section>
    <section className="card"><h2 className="font-semibold mb-3">Este mês</h2>
      {([['Entradas', m.income, 'var(--in)'], ['Saídas', m.expense, 'var(--out)']] as const).map(([name, v, color]) =>
        <div key={name} className="mb-3"><div className="flex justify-between"><span>{name}</span><b>{brl(v)}</b></div>
          <div className="h-3 rounded-full bg-(--line)"><div className="h-3 rounded-full" style={{ width: `${v / top * 100}%`, background: color }} /></div></div>)}
      <button className="ghost" onClick={() => confirm(`Lançar salário de ${brl(s.salary)} hoje?`) && update(x => ({ ...x, transactions: [...x.transactions, { id: crypto.randomUUID(), date: today(), type: 'in', amount: x.salary, category: 'Salário', description: 'Salário' }] }))}>Lançar salário</button>
    </section>
    <section className="card"><h2 className="font-semibold mb-2">Evolução do saldo</h2>
      <svg viewBox="0 0 300 100" role="img" aria-label={m.series.map(p => `${p.label} ${brl(p.value)}`).join(', ')}>
        <polyline points={points} fill="none" stroke="var(--blue)" strokeWidth="3" />
      </svg>
      <div className="flex justify-between mute">{m.series.map(p => <span key={p.label}>{p.label}</span>)}</div>
    </section>
    <section className="card grid gap-2"><h2 className="font-semibold">Meta do ano</h2>
      <progress className="w-full" value={Math.max(0, m.balance)} max={s.yearTarget || 1} />
      <p>{m.balance >= s.yearTarget ? 'Meta alcançada!' : `Faltam ${brl(s.yearTarget - m.balance)}: ${brl((s.yearTarget - m.balance) / monthsLeft)} por mês até dezembro.`}</p>
      <p className="mute">Sobra deste mês: {brl(m.income - m.expense)} de {brl(s.monthlySave)} desejados.</p>
      <div className="grid grid-cols-2 gap-2">{field('Salário', 'salary')}{field('Juntar por mês', 'monthlySave')}{field('Ter no fim do ano', 'yearTarget')}{field('Saldo inicial', 'openingBalance')}</div>
    </section>
    <section className="card"><h2 className="font-semibold mb-2">Dicas</h2><ul className="grid gap-2 text-sm">{tips(s).map(t => <li key={t}>{t}</li>)}</ul></section>
    <section className="card md:col-span-2 flex flex-wrap gap-2 items-center"><span className="mute">Seus dados</span>
      <button className="ghost" onClick={() => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' })); a.download = `cofre-${today()}.json`; a.click()
      }}>Baixar backup</button>
      <label className="ghost cursor-pointer">Importar backup<input type="file" accept=".json" className="sr-only" onChange={async e => {
        try {
          const data = JSON.parse(await e.target.files![0].text())
          if (!Array.isArray(data.goals)) throw 0
          if (confirm('Substituir todos os dados atuais?')) update(() => ({ ...initial(), ...data }))
        } catch { alert('Arquivo inválido.') }
      }} /></label>
    </section>
  </main>
}
