import { getSession } from '@/lib/auth'
import { streamChat, CHAT_MODELS } from '@/lib/openai-chat'
import type { ChatMessage, ChatModelId } from '@/lib/openai-chat'

const VALID_MODEL_IDS = new Set(CHAT_MODELS.map(m => m.id))

export async function POST(req: Request) {
  const userId = await getSession()
  if (!userId) return new Response('Unauthorized', { status: 401 })

  const { messages, query, model }: { messages: ChatMessage[]; query: string; model?: string } = await req.json()
  if (!query?.trim()) return new Response('query required', { status: 400 })

  const safeModel: ChatModelId = VALID_MODEL_IDS.has(model as ChatModelId)
    ? (model as ChatModelId)
    : 'gpt-4o-mini'

  if (!process.env.OPENAI_API_KEY) {
    return new Response(
      'data: ' + JSON.stringify({ text: 'OpenAI API key не настроен. Добавьте OPENAI_API_KEY в .env.local' }) + '\n\ndata: [DONE]\n\n',
      { headers: { 'Content-Type': 'text/event-stream' } },
    )
  }

  const stream = await streamChat(userId, messages ?? [], query, safeModel)
  return new Response(stream, {
    headers: {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection':    'keep-alive',
    },
  })
}
