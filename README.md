# 🤖 AI Chatbot Template

Welcome to the AI Chatbot Template! This flexible, full-stack starter kit is designed for students of Halim Madi's course to build and deploy custom AI chatbots. While the included example focuses on poetry, the framework can support a wide range of use cases—from wellness bots and creative assistants to educational tutors and productivity companions.

---

## 🎯 What You'll Build

A full-featured AI chatbot that can:
- Engage in natural or themed conversations (e.g. poetic, informative, supportive)
- Accept voice input via microphone
- Respond with synthesized speech
- Stream responses in real-time
- Deploy seamlessly to production

---

## 🛠️ Technical Features

- **Modern Stack**: Next.js 14, React 18, TypeScript
- **Beautiful UI**: Tailwind CSS with responsive design
- **AI Integration**: OpenAI API (GPT, Whisper, TTS)
- **Security**: Server-side API handling for key protection
- **Production-Ready**: Easy deployment to Vercel

---

## 📚 Course Integration

This template is ideal for students who want to:
1. Learn AI integration in web applications
2. Practice modern web development with React & Next.js
3. Experiment with creative or practical chatbot use cases
4. Build and launch polished, real-world applications

---

## 🔍 Code Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts     # Server-side API for OpenAI chat
│   │   └── speech/
│   │       └── route.ts     # Whisper transcription + TTS
│   ├── page.tsx             # Main chat interface
│   ├── layout.tsx           # App layout
│   └── globals.css          # Global styles
└── lib/
    └── api-guard.ts         # Rate limiting + origin checks for the API routes
```

---

## 🔑 Environment Variables

Create a `.env.local` file in the project root (it is gitignored — never commit your key):

```
OPENAI_API_KEY=sk-...
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Used by both API routes for chat, transcription, and TTS. |
| `ALLOWED_ORIGINS` | No | Comma-separated origins allowed to call the API routes. Defaults to the host serving the request, so localhost and Vercel previews work with no setup. Set it only if you call the API from a different domain. |

When deploying, add these in **Vercel → Project → Settings → Environment Variables**.

---

## 🛡️ Protecting Your API Budget

Your deployed app is public and has no user login, so `/api/chat` and `/api/speech`
would otherwise let anyone spend your OpenAI credits. `src/lib/api-guard.ts` adds
two lightweight defenses, applied at the top of both routes:

- **Origin check** — requests that don't come from your own site are rejected with `403`.
- **Per-IP rate limit** — 20 chat requests and 15 speech requests per minute, then `429`.

Both routes also cap input size (conversation length, TTS characters, upload size)
so a single request can't run up a large bill.

> ⚠️ These are speed bumps, not real security. An `Origin` header can be forged, and
> the rate limiter lives in memory — on serverless it isn't shared across instances and
> resets on cold start. They stop drive-by scripts and accidental loops. If you need
> stronger guarantees, add real authentication and a shared rate-limit store (e.g. Redis).

Regardless, **set a monthly spend limit on your OpenAI account** — that is the only
hard cap on what the app can cost you.

---

## 🚀 Deployment
- Push to GitHub
- Connect to Vercel
- Add environment variables in Vercel
- Deploy and share your bot!

---

## 📜 License
MIT License – Feel free to use and adapt this template for your projects or experiments!

Created with 💙 by Halim Madi (www.halimmadi.com) for students, builders, and creative technologists.
