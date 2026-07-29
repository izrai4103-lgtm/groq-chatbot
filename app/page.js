'use client'
import { useState, useRef, useEffect } from 'react'

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(e) {
    e.preventDefault()
    if (!input.trim() || loading) return
    const userMsg = { role: 'user', content: input.trim() }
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
      if (!res.ok) throw new Error('API error')
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let botText = ''
      setMessages([...newMsgs, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') continue
            try {
              const json = JSON.parse(data)
              const delta = json.choices?.[0]?.delta?.content || ''
              botText += delta
              setMessages([...newMsgs, { role: 'assistant', content: botText }])
            } catch {}
          }
        }
      }
      if (!botText) {
        setMessages([...newMsgs, { role: 'assistant', content: 'No response received.' }])
      }
    } catch (err) {
      setMessages([...newMsgs, { role: 'assistant', content: 'Error: ' + err.message }])
    }
    setLoading(false)
  }

  return (
    <div className="chat-wrap">
      <div className="header">
        <h1>Groq AI Chatbot</h1>
        <p>Powered by Llama 3.3 70B via Groq</p>
      </div>
      <div className="msgs">
        {messages.length === 0 && (
          <div className="empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
            <p>Start a conversation!</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'bot'}`}>
            <div className="avatar">{m.role === 'user' ? '\uD83D\uDC64' : '\uD83E\uDD16'}</div>
            <div className="bubble">{m.content || (loading && i === messages.length - 1 ? <div className="typing"><span/><span/><span/></div> : '')}</div>
          </div>
        ))}
        <div ref={bottomRef}/>
      </div>
      <div className="input-area">
        <form className="input-box" onSubmit={send}>
          <input value={input} onChange={e => setInput(e.target.value)} placeholder="Type your message..." disabled={loading}/>
          <button type="submit" disabled={loading || !input.trim()}>{loading ? '...' : 'Send'}</button>
        </form>
      </div>
    </div>
  )
}