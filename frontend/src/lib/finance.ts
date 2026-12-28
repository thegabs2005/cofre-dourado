export type Goal = { id: string; name: string; target: number; saved: number; deadlineMonths: number; emoji: string; createdAt?: string }
export type Tx = { id: string; date: string; type: 'in' | 'out'; amount: number; category: string; description: string; kind?: 'fixa' | 'variavel' }
/** every: intervalo em dias; 0 significa mensal */
export type Fixed = { id: string; name: string; amount: number; every: number; next: string; category: string }
export type History = { id: string; goalId: string; amount: number; date: string }
export type State = { salary: number; monthlySave: number; startedAt: string; goals: Goal[]; history: History[]; transactions: Tx[]; fixed: Fixed[]; yearTarget: number; openingBalance: number }

export const uid = () => crypto.randomUUID()
export const today = () => new Date().toLocaleDateString('sv') // AAAA-MM-DD no fuso local
export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const parseMoney = (s: string | null) => Number((s ?? '').includes(',') ? s!.replace(/\./g, '').replace(',', '.') : s) || 0
const sum = (list: { amount: number }[]) => list.reduce((a, t) => a + t.amount, 0)

export const initial = (): State => ({
  salary: 1518, monthlySave: 450, startedAt: today(), history: [], transactions: [], fixed: [], yearTarget: 5000, openingBalance: 0,
  goals: ([['📱', 'iPhone 17', 9000, 10], ['🏍️', 'Moto boa', 28000, 30], ['🏢', 'AP na planta', 60000, 48], ['🚗', 'Honda Civic', 130000, 84]] as const)
    .map(([emoji, name, target, deadlineMonths]) => ({ id: uid(), emoji, name, target, deadlineMonths, saved: 0 })),
})

export function nextDate(date: string, every: number) {
  const d = new Date(date + 'T12:00')
  if (every) d.setDate(d.getDate() + every)
  else {
    const day = d.getDate()
    d.setDate(1); d.setMonth(d.getMonth() + 1)
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  }
  return d.toLocaleDateString('sv')
}

export function summary(s: State) {
  const now = new Date(), month = today().slice(0, 7)
  const signed = (t: Tx) => (t.type === 'in' ? t.amount : -t.amount)
  const balanceAt = (m: string) => s.openingBalance + s.transactions.filter(t => t.date.slice(0, 7) <= m).reduce((a, t) => a + signed(t), 0)
  const balance = s.openingBalance + s.transactions.reduce((a, t) => a + signed(t), 0)
  const current = s.transactions.filter(t => t.date.startsWith(month))
  const income = sum(current.filter(t => t.type === 'in')), expense = sum(current.filter(t => t.type === 'out'))
  const variable = sum(current.filter(t => t.type === 'out' && t.kind !== 'fixa'))
  const saved = s.goals.reduce((a, g) => a + g.saved, 0)
  const fixedMonthly = s.fixed.reduce((a, f) => a + f.amount * (f.every ? 30 / f.every : 1), 0)
  const series = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
    return { label: d.toLocaleDateString('pt-BR', { month: 'short' }), value: balanceAt(d.toLocaleDateString('sv').slice(0, 7)) }
  })
  return { balance, free: balance - saved, saved, income, expense, variable, fixedMonthly, series }
}

export function goalPlan(s: State, g: Goal) {
  const raw: string | number = g.createdAt ?? s.startedAt // o app antigo pode ter outro formato de data
  const start = new Date(typeof raw === 'string' && raw.length === 10 ? raw + 'T12:00' : raw), now = new Date()
  const elapsed = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth()
  const months = g.deadlineMonths - elapsed
  const missing = Math.max(0, g.target - g.saved)
  return { missing, months, perMonth: missing / Math.max(1, months) }
}

export function tips(s: State) {
  const m = summary(s), now = new Date(), out: string[] = []
  const room = s.salary - m.fixedMonthly - s.monthlySave
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const pace = Math.max(0, room) * now.getDate() / days
  if (room < 0) out.push(`⚠️ Fixas mais a meta de guardar passam do salário em ${brl(-room)}. Reduza a meta ou uma despesa.`)
  else if (m.variable > pace) out.push(`⚠️ Gastos variáveis acima do ritmo: ${brl(m.variable)} até hoje, o esperado era até ${brl(pace)}.`)
  else out.push(`✅ Variáveis dentro do ritmo. Ainda cabem ${brl(room - m.variable)} neste mês.`)
  const surplus = (m.income || s.salary) - Math.max(m.expense, m.fixedMonthly)
  if (surplus > 0) out.push(`💡 Sugestão: guarde cerca de ${brl(Math.min(surplus, (m.income || s.salary) * 0.2))} neste mês (até 20% da renda, limitado à sobra estimada).`)
  else out.push('💡 Não há sobra neste mês. Priorize cortar variáveis antes de investir.')
  const need = s.goals.reduce((a, g) => a + goalPlan(s, g).perMonth, 0)
  if (need > s.monthlySave) out.push(`🎯 Para cumprir todos os prazos seriam ${brl(need)} por mês, e sua meta é ${brl(s.monthlySave)}. Escolha uma prioridade ou alongue prazos.`)
  if (m.balance < s.salary * 3) out.push('🛟 Antes de arriscar, monte uma reserva de 3 a 6 meses de gastos em algo com liquidez diária (Tesouro Selic ou CDB). Isto é informação geral, não consultoria financeira.')
  if (m.free < 0) out.push(`⚠️ Há ${brl(-m.free)} a mais reservado em metas do que existe no saldo.`)
  return out
}
