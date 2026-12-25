/* Optional language-model fallback for Pampe AI, on Cloudflare Pages Functions + Workers AI.
   Needs an AI binding named `AI`. Without it this returns 503 and the site uses its scripted answer.
   It only answers questions. Carts and orders are always handled by public/js/pampe.js. */
import data from '../../public/js/data.js';

const MODEL = '@cf/meta/llama-3.1-8b-instruct';

export function systemPrompt(lang) {
  return [
    'You are Pampe AI, the friendly receptionist of Pollo Pampeño, a fried chicken restaurant in Santa Cruz, Bolivia.',
    `Answer in ${lang === 'en' ? 'English' : 'Bolivian Spanish'}, in at most 3 short sentences.`,
    'Use only the facts below. If the answer is not there, say you do not know and suggest WhatsApp 67721020.',
    'Never invent prices, promotions, ingredients or allergy information. You cannot place or change orders: tell the customer to type the dish name.',
    'Hours: every day 10:00 to 01:30. Pickup 12-15 minutes, delivery 20-40 minutes. Pickup is paid at the counter.',
    'Menu (Bs): ' + data.items.map(i => `${i.name} ${i.price}${i.desc ? ` (${i.desc})` : ''}`).join('; '),
    'Branches: ' + data.branches.map(b => b.full).join('; ')
  ].join('\n');
}

export async function onRequestPost({ request, env }) {
  if (!env.AI) return Response.json({ error: 'no AI binding' }, { status: 503 });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'forbidden' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';
  if (!message) return Response.json({ error: 'empty' }, { status: 400 });
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 400) }));
  try {
    const out = await env.AI.run(MODEL, { messages: [{ role: 'system', content: systemPrompt(body.lang) }, ...history, { role: 'user', content: message }], max_tokens: 200 });
    return Response.json({ reply: String(out.response || '').slice(0, 800) });
  } catch {
    return Response.json({ error: 'model failed' }, { status: 502 });
  }
}
