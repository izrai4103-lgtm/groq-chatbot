'use client'
import { useState, useRef, useEffect, useCallback } from 'react'

const TIPS = ['Explain quantum computing', 'Write a Python sorting algorithm', 'What makes Groq so fast?', 'Help me debug my code']

function Md({ text }) {
  const parts = text.split(/(```[\s\S]*?```|`[^`]+`|\*\*[^*]+\*\*|\n)/g)
  return parts.map((p, i) => {
    if (p === '\n') return <br key={i} />
    if (p.startsWith('```') && p.endsWith('```')) {
      const code = p.slice(3, -3).replace(/^\w*\n/, '')
      return <pre key={i}><code>{code}</code></pre>
    }
    if (p.startsWith('`') && p.endsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>
    return <span key={i}>{p}</span>
  })
}

export default function Chat() {
  const [msgs, setMsgs] = useState([])
  const [inp, setInp] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const box = useRef(null)

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const copy = useCallback((t) => {
    navigator.clipboard.writeText(t)
  }, [])

  async function go(e, t) {
    if (e) e.preventDefault()
    const val = t || inp.trim()
    if (!val || busy) return
    const um = { role: 'user', content: val }
    const next = [...msgs, um]
    setMsgs(next)
    setInp('')
    setBusy(true)
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
      })
      if (!r.ok) throw new Error(r.status)
      const rd = r.body.getReader()
      const dc = new TextDecoder()
      let out = ''
      setMsgs([...next, { role: 'assistant', content: '' }])
      while (true) {
        const { done, value } = await rd.read()
        if (done) break
        for (const ln of dc.decode(value).split('\n')) {
          if (!ln.startsWith('data: ')) continue
          const d = ln.slice(6)
          if (d === '[DONE]') continue
          try {
            out += JSON.parse(d).choices?.[0]?.delta?.content || ''
            setMsgs(p => { const c = [...p]; c[c.length - 1] = { role: 'assistant', content: out }; return c })
          } catch {}
        }
      }
      if (!out) setMsgs([...next, { role: 'assistant', content: 'No response.' }])
    } catch (err) {
      setMsgs([...next, { role: 'assistant', content: 'Error: ' + err.message }])
    }
    setBusy(false)
    box.current?.focus()
  }

  return (
    <>
      <div className="orbs"><i/><i/><i/></div>
      <div className="app">
        <header>
          <h1>Groq AI</h1>
          <p>Llama 3.3 70B &mdash; millisecond inference</p>
          <div className="status"><i style={{fontStyle:'normal'}}/>Online</div>
        </header>
        {msgs.length > 0 && (
          <div className="toolbar">
            <button onClick={() => setMsgs([])}>Clear chat</button>
          </div>
        )}
        <main>
          {msgs.length === 0 && (
            <div className="empty">
              <b>What can I help with?</b>
              <span>Powered by Groq LPU &mdash; responses arrive before you finish reading.</span>
              <div className="chips">
                {TIPS.map((s, i) => <button key={i} onClick={e => go(e, s)}>{s}</button>)}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`m ${m.role === 'user' ? 'u' : 'b'}`}>
              <div className="a">{m.role === 'user' ? '\uD83D\uDC64' : 'G'}</div>
              <div className="w">
                {m.content && m.role === 'assistant' && <button className="cp" onClick={() => copy(m.content)}>Copy</button>}
                <div className="b_">
                  {m.content
                    ? (m.role === 'assistant' ? <Md text={m.content} /> : m.content)
                    : (busy && i === msgs.length - 1 ? <div className="tp"><i/><i/><i/></div> : '')}
                </div>
              </div>
            </div>
          ))}
          <div ref={end}/>
        </main>
        <footer>
          <form onSubmit={go}>
            <input ref={box} value={inp} onChange={e => setInp(e.target.value)} placeholder="Ask anything..." disabled={busy} autoFocus />
            <button type="submit" disabled={busy || !inp.trim()}>{busy ? '\u23F3' : '\u2191'}</button>
          </form>
        </footer>
      </div>
    </>
  )
}
