import { NextResponse } from 'next/server'

export type JsonParseResult =
  | { ok: true; data: unknown }
  | { ok: false; errorResponse: NextResponse }

/**
 * Safely parses a JSON request body, returning HTTP 400 on malformed JSON
 * instead of allowing an unhandled SyntaxError to bubble up as HTTP 500.
 */
export async function readJsonBody(request: Request): Promise<JsonParseResult> {
  try {
    const data: unknown = await request.json()
    return { ok: true, data }
  } catch {
    return {
      ok: false,
      errorResponse: NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 }),
    }
  }
}
