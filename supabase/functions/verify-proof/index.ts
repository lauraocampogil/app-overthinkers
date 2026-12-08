// Okio's proof checker. Deploy: supabase functions deploy verify-proof
// Secrets: supabase secrets set ANTHROPIC_API_KEY=... (optional: OKIO_VERIFY_MODEL, default claude-haiku-5-5)
//
// Body: { kind: 'read', pages, summary, images[] } | { kind: 'meal', diet, images[] } | { kind: 'photo', label, images[] }
// images are base64 JPEGs taken with the in-app camera. Answer: { ok: boolean, reason: string }.

const MODEL = Deno.env.get('OKIO_VERIFY_MODEL') ?? 'claude-haiku-5-5';
const KEY = Deno.env.get('ANTHROPIC_API_KEY');

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
};

type Body =
  | { kind: 'read'; pages: number; summary: string; images: string[] }
  | { kind: 'meal'; diet: string; images: string[] }
  | { kind: 'photo'; label: string; images: string[] };

const RULES = `You check proof photos for Okio, a habit challenge app. Be fair, not paranoid: people take quick photos.
Reject only when the proof clearly does not show what it claims, is a photo of a screen showing something else, is blank or unrelated, or the text is obviously generic or copied.
Answer with JSON only: {"ok": true|false, "reason": "one short, friendly sentence for the user"}.`;

function task(b: Body): string {
  switch (b.kind) {
    case 'read':
      return `Claim: the user read ${b.pages} pages today. The photo shows one of the pages. Their summary of what they read:
"""${b.summary.slice(0, 4000)}"""
OK if the photo shows a real page of a book or e-reader (not social media or a random website) AND the summary is specific and plausibly about this book (same topic, names or ideas you can see). Reject if the summary is vague filler that could fit any book, or clearly unrelated to the page.`;
    case 'meal':
      return `Claim: this is a meal the user ate today while following this diet: "${b.diet}".
OK if it is food and does not clearly break the diet. Reject if it is not food, or clearly breaks the rules (for example alcohol when alcohol is not allowed, or an obvious cheat meal when cheat meals are not allowed).`;
    case 'photo':
      return `Claim: the photo shows ${b.label}. OK if it plausibly does. Reject if blank, unrelated, or a photo of a screen showing something else.`;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!KEY) return Response.json({ ok: false, reason: 'Checker not configured.' }, { status: 500, headers: cors });
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, reason: 'Bad request.' }, { status: 400, headers: cors });
  }
  const images = (body.images ?? []).slice(0, 4).filter((s) => typeof s === 'string' && s.length < 3_000_000);
  if (!images.length) return Response.json({ ok: false, reason: 'No photo.' }, { headers: cors });

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 200,
      system: RULES,
      messages: [
        {
          role: 'user',
          content: [
            ...images.map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })),
            { type: 'text', text: task(body) },
          ],
        },
      ],
    }),
  });
  if (!res.ok) return Response.json({ ok: false, reason: 'Okio could not check this right now.' }, { status: 502, headers: cors });
  const out = await res.json();
  const text: string = out?.content?.find((c: { type: string }) => c.type === 'text')?.text ?? '';
  try {
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return Response.json({ ok: !!json.ok, reason: String(json.reason ?? '').slice(0, 200) }, { headers: cors });
  } catch {
    return Response.json({ ok: false, reason: 'Okio could not read the result. Try again.' }, { headers: cors });
  }
});
