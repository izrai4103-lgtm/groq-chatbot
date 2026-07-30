'use client'
import { useState, useRef, useEffect } from 'react'

const SUGGESTIONS = ['Explain quantum computing simply', 'Write a haiku about coding', 'What is machine learning?', 'Tell me a fun fact']

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])
  useEffect(() => { inputRef.current?.focus() }, [])

  async function send(e, text) {
    if (e) e.preventDefault()
    const msg = text || input.trim()
    if (!msg || loading) return
    const userMsg = { role: 'user', content: msg }
    const newMsgs = [...messages, userMsg]
    setMessages(newMsgs)
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMsgs }),
      })
      if (!res.ok) throw new Error('API error ' + res.status)
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let botText = ''
      setMessages([...newMsgs, { role: 'assistant', content: '' }])
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        for (const line of chunk.split('\n')) {
          if (!line.startsWith('data: ')) continue
          const d = line.slice(6)
          if (d === '[DONE]') continue
          try {
            const j = JSON.parse(d)
            const c = j.choices?.[0]?.delta?.content || ''
            botText += c
            setMessages(prev => {
              const copy = [...prev]
              copy[copy.length - 1] = { role: 'assistant', content: botText }
              return copy
            })
          } catch {}
        }
      }
      if (!botText) setMessages([...newMsgs, { role: 'assistant', content: 'No response received.' }])
    } catch (err) {
      setMessages([...newMsgs, { role: 'assistant', content: 'Error: ' + err.message }])
    }
    setLoading(false)
    inputRef.current?.focus()
  }

  return (
    <>
      <div className="orbs"><div className="o"/><div className="o"/><div className="o"/></div>
      <div className="app">
        <div className="hdr">
          <h1>Groq AI Chatbot</h1>
          <p>Powered by Llama 3.3 70B &mdash; ultra-fast inference</p>
          <div className="badge"><span className="dot"/>Online</div>
        </div>
        <div className="msgs">
          {messages.length === 0 && (
            <div className="empty">
              <div className="icon">{'\u2728'}</div>
              <h2>How can I help you?</h2>
              <p>Ask me anything — I respond in milliseconds thanks to Groq.</p>
              <div className="chips">
                {SUGGESTIONS.map((s, i) => (
                  <button key={i} className="chip" onClick={e => send(e, s)}>{s}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role === 'user' ? 'u' : 'b'}`}>
              <div className="av">{m.role === 'user' ? '\uD83D\uDC64' : 'AI'}</div>
              <div className="bbl">{m.content || (loading && i === messages.length - 1 ? <div className="typing"><span/><span/><span/></div> : '')}</div>
            </div>
          ))}
          <div ref={bottomRef}/>
        </div>
        <div className="inp">
          <form onSubmit={send}>
            <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)} placeholder="Ask anything..." disabled={loading}/>
            <button type="submit" disabled={loading || !input.trim()}>{loading ? '\u23F3' : '\u2191'}</button>
          </form>
        </div>
      </div>
    </>
  )
}
