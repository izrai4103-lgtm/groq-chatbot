const GROQ_API_KEY = process.env.GROQ_API_KEY

export async function POST(req) {
  try {
    const { messages } = await req.json()
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'system', content: 'You are a helpful AI assistant. Be concise, friendly, and helpful.' }, ...messages],
        stream: true,
        max_tokens: 2048,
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