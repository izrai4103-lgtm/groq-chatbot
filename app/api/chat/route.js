const GROQ_API_KEY = process.env.GROQ_API_KEY

export async function POST(req) {
  try {
    if (!GROQ_API_KEY) {
      return Response.json({ error: 'GROQ_API_KEY not set' }, { status: 500 })
    }
    const { messages } = await req.json()
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'system', content: 'You are a helpful AI assistant. Be concise and use markdown formatting: **bold** for emphasis, `code` for inline code, ```lang for code blocks, and - for lists.' }, ...messages],
        stream: true,
        max_tokens: 2048,
        temperature: 0.7,
      }),
    })
    if (!res.ok) {
      const err = await res.text()
      return Response.json({ error: err }, { status: res.status })
    }
    return new Response(res.body, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    })
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 })
  }
}
