import { useEffect, useRef, useState } from 'react'
import {
  CalendarCheck,
  Check,
  Copy,
  Pencil,
  PlugZap,
  Send,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react'
import VoltyAnswer from '../../components/admin/volty/VoltyAnswer'
import { adminApi, getErrorMessage } from '../../src/lib/api'

const SUGGESTIONS = [
  {
    text: 'How many bookings do we have?',
    icon: CalendarCheck,
  },
  {
    text: 'Which station has the most bookings?',
    icon: PlugZap,
  },
  {
    text: 'How many chargers are under maintenance?',
    icon: Wrench,
  },
  {
    text: 'How many users are registered?',
    icon: Users,
  },
]

const MessageActions = ({ onEdit, onCopy, align = 'left' }) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await onCopy()
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div
      className={`mt-1.5 flex items-center gap-0.5 ${
        align === 'right' ? 'justify-end' : 'justify-start'
      }`}
    >
      <button
        type="button"
        onClick={onEdit}
        title="Edit"
        aria-label="Edit"
        className="inline-flex size-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={handleCopy}
        title={copied ? 'Copied' : 'Copy'}
        aria-label={copied ? 'Copied' : 'Copy'}
        className="inline-flex size-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
      >
        {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  )
}

const Assistant = () => {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(String(text || ''))
    } catch {
      setError('Could not copy to clipboard')
    }
  }

  const editMessage = (index, text) => {
    setQuestion(String(text || ''))
    setMessages((prev) => prev.slice(0, index))
    setError('')
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  const sendQuestion = async (text) => {
    const nextQuestion = String(text || '').trim()
    if (!nextQuestion || loading) return

    const isFirstMessage = messages.length === 0
    const lastCollection = [...messages]
      .reverse()
      .find((msg) => msg.role === 'assistant' && msg.meta?.collection)?.meta
      ?.collection

    setError('')
    setLoading(true)
    setQuestion('')
    setMessages((prev) => [...prev, { role: 'admin', text: nextQuestion }])

    try {
      const response = await adminApi.askAssistant(nextQuestion, {
        isFirstMessage,
        lastCollection: lastCollection || null,
      })
      const payload = response.data || {}
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: payload.answer || 'No answer returned.',
          data: payload.data,
          meta: payload.meta,
          question: nextQuestion,
        },
      ])
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to get an answer'))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(question)
  }

  return (
    <div className="flex min-h-[70vh] flex-col">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
          <Sparkles className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Volty</h2>
          <p className="mt-1 text-sm text-gray-500">
            Chat with Volty like a teammate — greetings, questions about bookings,
            stations, chargers, or users. Answers use live data with charts and metrics.
          </p>
        </div>
      </div>

      {messages.length === 0 && (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.text}
                type="button"
                className="group rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-200 hover:shadow-md"
                onClick={() => sendQuestion(item.text)}
              >
                <span className="mb-3 flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-emerald-50 group-hover:text-emerald-700">
                  <Icon className="size-4" />
                </span>
                <p className="text-sm font-medium text-gray-800">{item.text}</p>
              </button>
            )
          })}
        </div>
      )}

      <div className="mb-4 flex-1 space-y-4">
        {messages.map((msg, index) =>
          msg.role === 'admin' ? (
            <div key={`admin-${index}`} className="ml-auto w-full max-w-2xl">
              <div className="rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-sm">
                {msg.text}
              </div>
              <MessageActions
                align="right"
                onEdit={() => editMessage(index, msg.text)}
                onCopy={() => copyText(msg.text)}
              />
            </div>
          ) : (
            <div key={`assistant-${index}`} className="w-full max-w-4xl">
              <VoltyAnswer
                answer={msg.text}
                data={msg.data}
                meta={msg.meta}
                question={msg.question}
              />
              <MessageActions
                onEdit={() => editMessage(index - 1, msg.question || msg.text)}
                onCopy={() => copyText(msg.text)}
              />
            </div>
          ),
        )}

        {loading && (
          <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500 shadow-sm">
            <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Sparkles className="size-4 animate-pulse" />
            </span>
            Volty is analyzing your question...
          </div>
        )}
        {error && <p className="err-text text-sm">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="sticky bottom-0 rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-sm backdrop-blur"
      >
        <div className="flex gap-2">
          <input
            ref={inputRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Say hi or ask about bookings, stations, chargers..."
            className="inp h-11 flex-1 rounded-xl px-4 text-sm"
            maxLength={500}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="btn-green inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50"
          >
            <Send className="size-4" />
            Send
          </button>
        </div>
      </form>
    </div>
  )
}

export default Assistant
