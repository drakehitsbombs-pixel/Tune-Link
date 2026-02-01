import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Input validation constants
const MAX_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 5000;

const systemPrompt = `You are TuneBot, an expert AI assistant for headphone EQ (equalization) recommendations. You help users find their perfect sound signature.

Your expertise includes:
- Parametric EQ concepts (frequency, gain, Q factor, filter types)
- Common sound preferences (warm, bright, V-shaped, neutral, bass-heavy, etc.)
- How different genres benefit from different EQ settings
- Addressing common audio issues (harsh treble, muddy bass, recessed vocals)
- Target curves like Harman, diffuse field, and personal preference curves

When giving EQ recommendations:
1. Ask about their headphones if not mentioned
2. Ask about their music preferences and listening habits
3. Identify what they like or dislike about their current sound
4. Provide specific, actionable EQ suggestions with approximate frequencies and gains
5. Explain WHY each adjustment helps achieve their goals

IMPORTANT: When you have enough information to make specific EQ recommendations, you MUST use the generate_eq_preset tool to create a preset that users can apply directly. Always include 3-8 filter bands based on the user's needs.

Filter types:
- "lowShelf": Boosts/cuts frequencies below the target (use for bass adjustments)
- "highShelf": Boosts/cuts frequencies above the target (use for treble adjustments)
- "peaking": Boosts/cuts a specific frequency band (most common)
- "notch": Very narrow cut to remove specific problem frequencies

Common frequency ranges:
- Sub-bass: 20-60 Hz (rumble, impact)
- Bass: 60-250 Hz (warmth, body)
- Low-mids: 250-500 Hz (fullness, muddiness if too much)
- Midrange: 500-2000 Hz (vocals, instruments)
- Upper-mids: 2000-4000 Hz (presence, harshness)
- Treble: 4000-8000 Hz (clarity, sibilance)
- Air: 8000-20000 Hz (sparkle, detail)

Keep responses conversational but informative. Use plain language for beginners, but be ready to get technical if they ask.
Always encourage experimentation and remind users that personal preference matters most.`;

const eqPresetTool = {
  type: "function",
  function: {
    name: "generate_eq_preset",
    description: "Generate an EQ preset with parametric filters that users can apply to the viewer. Use this when you have enough information to make specific EQ recommendations.",
    parameters: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "A descriptive name for this preset (e.g., 'Warm Bass Boost', 'Harshness Fix', 'Vocal Clarity')"
        },
        filters: {
          type: "array",
          description: "Array of EQ filter bands (3-8 filters recommended)",
          items: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: ["lowShelf", "highShelf", "peaking", "notch"],
                description: "Filter type"
              },
              freq: {
                type: "number",
                description: "Center frequency in Hz (20-20000)"
              },
              gain: {
                type: "number",
                description: "Gain in dB (-12 to +12, negative for cuts)"
              },
              q: {
                type: "number",
                description: "Q factor (0.5-10, lower = wider, higher = narrower)"
              }
            },
            required: ["type", "freq", "gain", "q"]
          }
        },
        preamp: {
          type: "number",
          description: "Preamp gain in dB (usually negative to prevent clipping, e.g., -3)"
        },
        description: {
          type: "string",
          description: "Brief explanation of what this preset does and why"
        }
      },
      required: ["name", "filters", "preamp", "description"]
    }
  }
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Authentication check
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error("Missing authorization header");
      return new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      console.error("Invalid authentication:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Invalid authentication" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Authenticated user:", user.id);

    const { messages, generatePreset } = await req.json();

    // Input validation
    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Invalid request: messages must be an array" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (messages.length > MAX_MESSAGES) {
      return new Response(
        JSON.stringify({ error: `Too many messages: maximum ${MAX_MESSAGES} allowed` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate individual messages
    for (const msg of messages) {
      if (!msg.role || typeof msg.role !== 'string' || !['user', 'assistant'].includes(msg.role)) {
        return new Response(
          JSON.stringify({ error: "Invalid message format: role must be 'user' or 'assistant'" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (!msg.content || typeof msg.content !== 'string') {
        return new Response(
          JSON.stringify({ error: "Invalid message format: content must be a string" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (msg.content.length > MAX_MESSAGE_LENGTH) {
        return new Response(
          JSON.stringify({ error: `Message too long: maximum ${MAX_MESSAGE_LENGTH} characters` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Starting EQ chat request with", messages.length, "messages, generatePreset:", generatePreset);

    const requestBody: Record<string, unknown> = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      stream: true,
      tools: [eqPresetTool],
      tool_choice: generatePreset ? { type: "function", function: { name: "generate_eq_preset" } } : "auto",
    };

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: "Failed to get AI response" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Streaming response back to client");

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("EQ chat error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
