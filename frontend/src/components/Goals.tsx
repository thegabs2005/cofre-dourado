import type { Props } from '../App'
import { brl, goalPlan, parseMoney, summary, today, uid, type Goal } from '../lib/finance'

export default function Goals({ state, update }: Props) {
  const { free, saved } = summary(state)
  const total = state.goals.reduce((a, g) => a + g.target, 0)
  function move(g: Goal, sign: 1 | -1) {
    let v = parseMoney(prompt(sign > 0 ? 'Quanto depositar?' : 'Quanto sacar?'))
    if (v <= 0) return
    if (sign < 0) v = Math.min(v, g.saved)
    update(s => ({ ...s,
      goals: s.goals.map(x => x.id === g.id ? { ...x, saved: x.saved + sign * v } : x),
      history: [...s.history, { id: uid(), goalId: g.id, amount: sign * v, date: today() }] }))
  }
  return <main className="grid gap-4 md:grid-cols-2">
    <section className="md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
      {([['Total guardado', brl(saved)], ['Meta total', brl(total)], ['Progresso', `${total ? Math.round(saved / total * 100) : 0}%`], ['Aportes', state.history.filter(h => h.amount > 0).length]] as const)
        .map(([k, v]) => <div key={k} className="card"><p className="mute">{k}</p><b className="break-words">{v}</b></div>)}
    </section>
    {state.goals.map(g => { const p = goalPlan(state, g); return <article key={g.id} className="card grid gap-2">
      <h3 className="font-semibold">{g.emoji} {g.name}</h3>
      <progress className="w-full" value={g.saved} max={g.target} />
      <p>{brl(g.saved)} de {brl(g.target)}</p>
      <p>Falta <b>{brl(p.missing)}</b>{free > 0 && p.missing > 0 && <span className="mute"> (usando o saldo livre: {brl(Math.max(0, p.missing - free))})</span>}</p>
      <p className="mute">{!p.missing ? 'Concluída!' : p.months > 0 ? `${brl(p.perMonth)} por mês, ${p.months} meses restantes` : 'Prazo encerrado'}</p>
      <div className="flex gap-2"><button className="btn" onClick={() => move(g, 1)}>Depositar</button><button className="ghost" onClick={() => move(g, -1)}>Sacar</button>
        <button className="ghost" onClick={() => confirm(`Excluir ${g.name}?`) && update(s => ({ ...s, goals: s.goals.filter(x => x.id !== g.id) }))}>Excluir</button></div>
    </article> })}
    <details className="card"><summary className="btn inline-block cursor-pointer">Nova meta</summary>
      <form className="grid gap-2 mt-3" onSubmit={e => {
        e.preventDefault()
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
        const target = parseMoney(f.target)
        if (target <= 0) return alert('Informe um valor maior que zero.')
        update(s => ({ ...s, goals: [...s.goals, { id: uid(), name: f.name, emoji: f.emoji || '🎯', target, saved: 0, deadlineMonths: Number(f.months), createdAt: today() }] }))
        e.currentTarget.reset()
      }}>
        <input name="emoji" placeholder="Emoji" /><input name="name" placeholder="O que quer comprar" required />
        <input name="target" inputMode="decimal" placeholder="Valor (R$)" required /><input name="months" type="number" min="1" placeholder="Prazo em meses" required />
        <button className="btn">Adicionar meta</button>
      </form>
    </details>
  </main>
}
