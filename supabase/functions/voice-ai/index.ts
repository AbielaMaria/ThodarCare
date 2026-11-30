// Keeps LLM / STT / TTS / Exotel credentials strictly on the server side.
// Configure secrets in Supabase: LLM_API_KEY, EXOTEL_API_KEY, etc.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const { transcript, language, state } = await req.json();
    const apiKey = Deno.env.get('LLM_API_KEY');

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          configured: false,
          message: 'Server-side AI key not configured. Client uses deterministic guided state machine.',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
      );
    }

    return new Response(
      JSON.stringify({ configured: true, state, language, transcript }),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
