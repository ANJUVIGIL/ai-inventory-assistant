# AI Inventory Intelligence Assistant

A compact portfolio project demonstrating a retrieval-augmented generation (RAG) workflow and multi-agent orchestration in a retail inventory scenario.

**Live demo:** https://ai-inventory-assistant.vigilwilson88.chatgpt.site

## What it demonstrates

- Retrieves and ranks relevant inventory, promotion, and policy records for each question.
- Sends grounded context to an Inventory Agent and a Promotion Agent.
- Uses a Coordinator Agent to synthesize a cited final recommendation.
- Shows the agent trace and retrieved evidence in the UI.
- Falls back to a transparent deterministic demo when a Gemini API key is not configured.

## Architecture

`Question → Retrieval → Inventory Agent + Promotion Agent → Coordinator → Cited answer`

The hosted API reads `GEMINI_API_KEY` only on the server. The key is never included in browser code.

## My role and contribution

I designed the RAG flow, prepared the sample retail knowledge base, implemented retrieval and source scoring, created the specialist-agent prompts and orchestration logic, integrated the Gemini API, and built the responsive user interface.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Add a Gemini API key from Google AI Studio.
3. Run `npm install` and `npm run dev`.

## Technology

TypeScript, React, Vinext/Next-compatible routing, Gemini API, Cloudflare Workers deployment.

## Privacy

The project uses fictional sample records only. It contains no data or source code from previous employers.
