import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { rateLimit, sameOrigin } from '../../../lib/api-guard';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Roughly 6k tokens of conversation, well inside the model's context window.
const MAX_CHAT_CHARS = 24_000;
const MAX_MESSAGES = 100;

export async function POST(request: Request) {
  const blocked = sameOrigin(request) ?? rateLimit(request, 'chat', 20);
  if (blocked) return blocked;

  try {
    const { messages } = await request.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'messages must be a non-empty array' },
        { status: 400 }
      );
    }

    if (messages.length > MAX_MESSAGES) {
      return NextResponse.json(
        { error: 'Too many messages in conversation' },
        { status: 413 }
      );
    }

    const totalChars = messages.reduce(
      (total: number, message: any) =>
        total + (typeof message?.content === 'string' ? message.content.length : 0),
      0
    );

    if (totalChars > MAX_CHAT_CHARS) {
      return NextResponse.json(
        { error: 'Conversation is too long' },
        { status: 413 }
      );
    }

    const completion = await openai.chat.completions.create({
      model: 'ft:gpt-3.5-turbo-0613:personal:ai-poet:88GTGA7b',
      messages,
      stream: false,
    });

    return NextResponse.json(completion.choices[0].message);
  } catch (error) {
    console.error('OpenAI API error:', error);
    return NextResponse.json(
      { error: 'Failed to process your request' },
      { status: 500 }
    );
  }
}
