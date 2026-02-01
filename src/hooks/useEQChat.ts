import { useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { logger } from "@/lib/logger";
import { EQFilter, FilterType } from "@/hooks/useEQGenerator";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  preset?: EQPreset;
}

export interface EQPreset {
  name: string;
  filters: EQFilter[];
  preamp: number;
  description: string;
}

interface ToolCall {
  id: string;
  function: {
    name: string;
    arguments: string;
  };
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/eq-chat`;

// Parse and validate raw filter data from AI
function parseFilters(rawFilters: unknown[]): EQFilter[] {
  return rawFilters
    .map((f: unknown, i: number) => {
      const filter = f as Record<string, unknown>;
      const type = filter.type as string;
      if (!["lowShelf", "highShelf", "peaking", "notch"].includes(type)) {
        return null;
      }
      return {
        id: i + 1,
        type: type as FilterType,
        freq: Math.round(Math.max(20, Math.min(20000, Number(filter.freq) || 1000))),
        gain: Math.round((Number(filter.gain) || 0) * 10) / 10,
        q: Math.round(Math.max(0.5, Math.min(10, Number(filter.q) || 1)) * 10) / 10,
      };
    })
    .filter((f): f is EQFilter => f !== null);
}

export function useEQChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPreset, setLastPreset] = useState<EQPreset | null>(null);
  const navigate = useNavigate();
  const toolCallsRef = useRef<Record<string, ToolCall>>({});

  const sendMessage = useCallback(async (content: string, forcePreset = false) => {
    if (!content.trim() || isLoading) return;

    setError(null);
    toolCallsRef.current = {};
    
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const messageHistory = [...messages, userMessage].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    let assistantContent = "";
    let currentToolCall: { id: string; name: string; arguments: string } | null = null;

    const upsertAssistant = (nextChunk: string, preset?: EQPreset) => {
      assistantContent += nextChunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) =>
            i === prev.length - 1 
              ? { ...m, content: assistantContent, preset: preset || m.preset } 
              : m
          );
        }
        return [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant" as const,
            content: assistantContent,
            timestamp: new Date(),
            preset,
          },
        ];
      });
    };

    const processToolCall = (toolCall: ToolCall) => {
      if (toolCall.function.name === "generate_eq_preset") {
        try {
          const args = JSON.parse(toolCall.function.arguments);
          const filters = parseFilters(args.filters || []);
          
          if (filters.length > 0) {
            const preset: EQPreset = {
              name: args.name || "AI Generated Preset",
              filters,
              preamp: Math.round((Number(args.preamp) || 0) * 10) / 10,
              description: args.description || "",
            };
            
            setLastPreset(preset);
            
            // Add description as content if we don't have any yet
            if (!assistantContent.trim()) {
              upsertAssistant(preset.description, preset);
            } else {
              // Just attach the preset to the existing message
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return prev.map((m, i) =>
                    i === prev.length - 1 ? { ...m, preset } : m
                  );
                }
                return prev;
              });
            }
            
            logger.info("EQ preset generated", preset.name);
          }
        } catch (e) {
          logger.error("Failed to parse tool call arguments", e);
        }
      }
    };

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: messageHistory, generatePreset: forcePreset }),
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        throw new Error(errorData.error || `Request failed: ${resp.status}`);
      }

      if (!resp.body) {
        throw new Error("No response body");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta;
            
            // Handle regular content
            const content = delta?.content as string | undefined;
            if (content) upsertAssistant(content);
            
            // Handle tool calls
            if (delta?.tool_calls) {
              for (const tc of delta.tool_calls) {
                const index = tc.index ?? 0;
                const id = tc.id || `tc_${index}`;
                
                if (!currentToolCall || currentToolCall.id !== id) {
                  // Start a new tool call
                  if (currentToolCall && toolCallsRef.current[currentToolCall.id]) {
                    processToolCall(toolCallsRef.current[currentToolCall.id]);
                  }
                  currentToolCall = {
                    id,
                    name: tc.function?.name || "",
                    arguments: tc.function?.arguments || "",
                  };
                  toolCallsRef.current[id] = {
                    id,
                    function: {
                      name: currentToolCall.name,
                      arguments: currentToolCall.arguments,
                    },
                  };
                } else {
                  // Continue existing tool call
                  if (tc.function?.arguments) {
                    currentToolCall.arguments += tc.function.arguments;
                    toolCallsRef.current[id].function.arguments = currentToolCall.arguments;
                  }
                }
              }
            }
            
            // Check for finish reason
            const finishReason = parsed.choices?.[0]?.finish_reason;
            if (finishReason === "tool_calls" && currentToolCall) {
              processToolCall(toolCallsRef.current[currentToolCall.id]);
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Process any remaining tool call
      if (currentToolCall && toolCallsRef.current[currentToolCall.id]) {
        processToolCall(toolCallsRef.current[currentToolCall.id]);
      }

      // Flush remaining buffer
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {
            /* ignore */
          }
        }
      }
    } catch (err) {
      logger.error("EQ Chat error", err);
      const message = err instanceof Error ? err.message : "Failed to send message";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  const applyPresetToViewer = useCallback((preset: EQPreset) => {
    // Encode the preset in the URL to pass to the viewer
    const presetData = encodeURIComponent(JSON.stringify({
      filters: preset.filters,
      preamp: preset.preamp,
      name: preset.name,
    }));
    navigate(`/viewer?eqpreset=${presetData}`);
  }, [navigate]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setError(null);
    setLastPreset(null);
  }, []);

  return {
    messages,
    isLoading,
    error,
    lastPreset,
    sendMessage,
    applyPresetToViewer,
    clearChat,
  };
}
