/// <reference types="@cloudflare/workers-types" />
interface Env { DB: D1Database; APP_PASSWORD: string; TOKEN_SECRET: string }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

async function sign(text: string, secret: string) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('')
}

export default {
  async fetch(req: Request, env: Env) {
    const path = new URL(req.url).pathname
    if (!env.APP_PASSWORD || !env.TOKEN_SECRET) return json({ error: 'Configure os segredos' }, 500)
    // O token muda se a senha mudar, então trocar a senha desconecta todos os aparelhos.
    const secret = env.TOKEN_SECRET + env.APP_PASSWORD

    if (path === '/api/login' && req.method === 'POST') {
      const ip = req.headers.get('CF-Connecting-IP') ?? 'local', now = Date.now()
      const row = await env.DB.prepare('SELECT COUNT(*) n FROM attempts WHERE ip=? AND ts>?').bind(ip, now - 900_000).first<{ n: number }>()
      if (row && row.n >= 8) return json({ error: 'Muitas tentativas. Aguarde 15 minutos.' }, 429)
      const { password } = await req.json<{ password?: string }>()
      if (password !== env.APP_PASSWORD) {
        await env.DB.prepare('INSERT INTO attempts VALUES (?,?)').bind(ip, now).run()
        return json({ error: 'Senha incorreta' }, 401)
      }
      const exp = now + 30 * 86_400_000
      return json({ token: `${exp}.${await sign(String(exp), secret)}` })
    }

    const [exp, sig] = (req.headers.get('Authorization') ?? '').replace('Bearer ', '').split('.')
    if (!(Number(exp) > Date.now()) || sig !== await sign(exp, secret)) return json({ error: 'Entre novamente' }, 401)
    if (path !== '/api/state') return json({ error: 'Não encontrado' }, 404)

    if (req.method === 'GET') {
      const row = await env.DB.prepare('SELECT data, version FROM state WHERE id=1').first<{ data: string; version: number }>()
      return json(row ? { data: JSON.parse(row.data), version: row.version } : { data: null, version: 0 })
    }
    if (req.method === 'PUT') {
      const { data, version } = await req.json<{ data: unknown; version: number }>()
      if (!data) return json({ error: 'Dados vazios' }, 400)
      // Controle de versão: um aparelho desatualizado não sobrescreve o outro.
      const result = version === 0
        ? await env.DB.prepare('INSERT OR IGNORE INTO state VALUES (1,?,1)').bind(JSON.stringify(data)).run()
        : await env.DB.prepare('UPDATE state SET data=?, version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(data), version).run()
      return result.meta.changes ? json({ version: version + 1 }) : json({ error: 'conflito' }, 409)
    }
    return json({ error: 'Método não permitido' }, 405)
  },
}
