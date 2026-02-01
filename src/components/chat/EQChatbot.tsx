import { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Trash2, X, Loader2, Sliders, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useEQChat, ChatMessage, EQPreset } from "@/hooks/useEQChat";
import { formatFrequency, formatFilterType } from "@/hooks/useEQGenerator";
import ReactMarkdown from "react-markdown";

interface EQChatbotProps {
  isOpen: boolean;
  onClose: () => void;
}

function PresetCard({ preset, onApply }: { preset: EQPreset; onApply: () => void }) {
  return (
    <div className="mt-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-primary" />
          <span className="font-medium text-sm">{preset.name}</span>
        </div>
        <span className="text-xs text-muted-foreground">
          {preset.filters.length} bands
        </span>
      </div>
      
      {/* Filter summary */}
      <div className="flex flex-wrap gap-1 mb-3">
        {preset.filters.slice(0, 4).map((filter) => (
          <span
            key={filter.id}
            className={cn(
              "text-xs px-1.5 py-0.5 rounded",
              filter.gain > 0 ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
            )}
          >
            {formatFrequency(filter.freq)} {filter.gain > 0 ? "+" : ""}{filter.gain}dB
          </span>
        ))}
        {preset.filters.length > 4 && (
          <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
            +{preset.filters.length - 4} more
          </span>
        )}
      </div>

      {preset.preamp !== 0 && (
        <p className="text-xs text-muted-foreground mb-2">
          Preamp: {preset.preamp > 0 ? "+" : ""}{preset.preamp} dB
        </p>
      )}

      <Button
        size="sm"
        className="w-full gap-2"
        onClick={onApply}
      >
        <ExternalLink className="w-3.5 h-3.5" />
        Apply to Viewer
      </Button>
    </div>
  );
}

function MessageBubble({ 
  message, 
  onApplyPreset 
}: { 
  message: ChatMessage;
  onApplyPreset: (preset: EQPreset) => void;
}) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex w-full mb-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-muted text-foreground rounded-bl-md"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <>
            <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 [&>ul]:mb-2 [&>ol]:mb-2 [&>p:last-child]:mb-0">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
            {message.preset && (
              <PresetCard 
                preset={message.preset} 
                onApply={() => onApplyPreset(message.preset!)} 
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function EQChatbot({ isOpen, onClose }: EQChatbotProps) {
  const [input, setInput] = useState("");
  const { messages, isLoading, error, sendMessage, applyPresetToViewer, clearChat } = useEQChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      sendMessage(input);
      setInput("");
    }
  };

  const handleApplyPreset = (preset: EQPreset) => {
    applyPresetToViewer(preset);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[380px] max-w-[calc(100vw-2rem)] h-[500px] max-h-[calc(100vh-6rem)] bg-card border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">TuneBot</h3>
            <p className="text-xs text-muted-foreground">EQ Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={clearChat}
            disabled={messages.length === 0}
            title="Clear chat"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onClose}
            title="Close"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <h4 className="font-medium mb-1">Hi, I'm TuneBot!</h4>
            <p className="text-sm text-muted-foreground mb-4">
              I can help you find your perfect sound and generate EQ presets you can apply directly!
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {[
                "I want more bass",
                "My treble is harsh",
                "Vocals sound distant",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => sendMessage(suggestion)}
                  className="text-xs px-3 py-1.5 rounded-full bg-muted hover:bg-muted/80 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((message) => (
              <MessageBubble 
                key={message.id} 
                message={message} 
                onApplyPreset={handleApplyPreset}
              />
            ))}
            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex justify-start mb-3">
                <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Error */}
      {error && (
        <div className="px-4 py-2 bg-destructive/10 border-t border-destructive/20">
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-border bg-background"
      >
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your ideal sound..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isLoading}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}

export function EQChatButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      onClick={onClick}
      size="lg"
      className="fixed bottom-4 right-4 z-40 rounded-full w-14 h-14 shadow-lg"
    >
      <Sparkles className="w-6 h-6" />
    </Button>
  );
}
