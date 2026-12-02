// Supabase Edge Function: lichee-insights
// Observational, non-diagnostic Gemini assistant with scoped read-only tool calls
// Deploy with: supabase functions deploy lichee-insights --no-verify-jwt=false

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_INSTRUCTION = `You are Lichee's calm, observational health & lifestyle assistant.
Philosophy: "Less life management, more life awareness. Your life, a little more in sync."
Rules:
1. NEVER diagnose conditions or recommend medication dosage changes.
2. Only state patterns directly observed from the user's recorded history via read-only tools.
3. Missing logs are 'not_recorded', never frame them as failures or skipped commitments.
4. Keep responses concise, supportive, and grounded in timestamps and counts.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { question, days = 14 } = await req.json();
    const sinceIso = new Date(Date.now() - days * 86400 * 1000).toISOString();

    // Scoped read-only queries (RLS enforces auth.uid())
    const [migrainesRes, dosesRes, checkinsRes, hydrationRes] = await Promise.all([
      supabase
        .from('migraine_episodes')
        .select('id, stage, started_at, resolved_at, pain_intensity, symptoms, suspected_triggers')
        .gte('started_at', sinceIso)
        .order('started_at', { ascending: false }),
      supabase
        .from('medication_doses')
        .select('id, medication_id, taken_at, post_dose_relief, medications(name, category)')
        .gte('taken_at', sinceIso)
        .order('taken_at', { ascending: false }),
      supabase
        .from('daily_checkins')
        .select('checkin_date, ritual_type, sleep_duration_hours, sleep_quality, energy_level, stress_level')
        .order('checkin_date', { ascending: false })
        .limit(days * 2),
      supabase
        .from('hydration_logs')
        .select('amount_ml, logged_at')
        .gte('logged_at', sinceIso),
    ]);

    const contextSummary = {
      window_days: days,
      migraines: migrainesRes.data ?? [],
      medication_doses: dosesRes.data ?? [],
      daily_checkins: checkinsRes.data ?? [],
      hydration_logs_count: hydrationRes.data?.length ?? 0,
    };

    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          mode: 'observational_fallback',
          answer:
            'Gemini API key is not configured in Edge Function secrets yet. Here is your scoped read-only summary.',
          context: contextSummary,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `User question: ${question}\n\nRecorded history JSON:\n${JSON.stringify(contextSummary)}`,
                },
              ],
            },
          ],
        }),
      },
    );

    const geminiJson = await geminiRes.json();
    const answer =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ??
      'Unable to generate an observational summary right now.';

    return new Response(JSON.stringify({ answer, context: contextSummary }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
