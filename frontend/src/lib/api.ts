import type { State } from './finance'
const KEY = 'cofre-token'
export const hasToken = () => !!localStorage.getItem(KEY)
export const logout = () => { localStorage.removeItem(KEY); location.reload() }
async function call(path: string, init: RequestInit = {}) {
  const res = await fetch('/api/' + path, { ...init, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem(KEY) } })
  if (res.status === 401 && path !== 'login') logout()
  const body = await res.json()
  if (!res.ok) throw new Error(body.error)
  return body
}
export async function login(password: string) {
  const { token } = await call('login', { method: 'POST', body: JSON.stringify({ password }) })
  localStorage.setItem(KEY, token)
}
export const load = (): Promise<{ data: State | null; version: number }> => call('state')
export const save = (data: State, version: number): Promise<{ version: number }> => call('state', { method: 'PUT', body: JSON.stringify({ data, version }) })
