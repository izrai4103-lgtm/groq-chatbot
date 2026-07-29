import './globals.css'

export const metadata = {
  title: 'Groq AI Chatbot',
  description: 'AI Chatbot powered by Groq - Lightning Fast AI',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}