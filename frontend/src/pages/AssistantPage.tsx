import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Bot,
  ExternalLink,
  History,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NoticeBanner } from "@/components/ui/StateBlocks";
import { useRole } from "@/hooks/useRole";
import { apiClient } from "@/services/api";
import type { ConversationSummary, SourceReference } from "@/types";

interface MessageItem {
  id: string;
  sender: "user" | "assistant";
  content: string;
  intent?: string;
  aiMode?: string;
  modelUsed?: string | null;
  guidanceClassification?: string;
  sources?: SourceReference[];
  disclaimer?: string;
}

const SUGGESTED_QUESTIONS: Record<string, string[]> = {
  industry: [
    "What is the general BIS product certification workflow for MSME manufacturers?",
    "How do compulsory registration schemes differ from voluntary product certification?",
    "What should a manufacturer prepare before submitting samples to a BIS-recognized lab?",
    "How can I verify whether my product falls under a Quality Control Order (QCO)?",
  ],
  consumer: [
    "How can a consumer verify an ISI mark or CM/L number officially?",
    "How does gold hallmarking and HUID verification protect consumers?",
    "What details should I collect before filing a BIS consumer complaint?",
    "What is the difference between general BIS guidance and official verification?",
  ],
  administrator: [
    "How should official BIS standard documents be verified before RAG ingestion?",
    "What metadata fields are important for tracking standard editions and amendments?",
    "How should AI Demo Knowledge Mode distinguish unverified answers from official BIS sources?",
    "What are the primary official BIS portals for standards and laboratory verification?",
  ],
};

export function AssistantPage() {
  const { role } = useRole();
  const [searchParams, setSearchParams] = useSearchParams();
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [threadLoading, setThreadLoading] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);
  const initialQuerySentRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = () => {
    setHistoryLoading(true);
    apiClient
      .listConversations(role)
      .then((items) => setConversations(items))
      .catch(() => {
        // Keep existing list if history fetch fails
      })
      .finally(() => setHistoryLoading(false));
  };

  useEffect(() => {
    loadConversations();
  }, [role]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    setLastFailedQuery(null);

    const tempUserId = `user-${Date.now()}`;
    const userMsg: MessageItem = {
      id: tempUserId,
      sender: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await apiClient.sendChat({
        query: trimmed,
        conversation_id: conversationId,
        role_context: role,
      });
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          id: res.message_id,
          sender: "assistant",
          content: res.answer,
          intent: res.detected_intent,
          aiMode: res.ai_mode,
          modelUsed: res.model_used,
          guidanceClassification: res.guidance_classification,
          sources: res.sources,
          disclaimer: res.disclaimer,
        },
      ]);
      loadConversations();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to reach AI assistant endpoint.";
      setError(msg);
      setLastFailedQuery(trimmed);
      // Remove optimistic user message on failure so user can retry cleanly
      setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialQ = searchParams.get("q");
    if (initialQ && initialQuerySentRef.current !== initialQ) {
      initialQuerySentRef.current = initialQ;
      setSearchParams({}, { replace: true });
      void sendQuestion(initialQ);
    }
  }, [searchParams]);

  const handleSelectConversation = async (id: string) => {
    if (loading || threadLoading) return;
    setThreadLoading(true);
    setError(null);
    setLastFailedQuery(null);
    try {
      const detail = await apiClient.getConversation(id, role);
      setConversationId(detail.id);
      setMessages(
        detail.messages
          .filter((m): m is typeof m & { sender: "user" | "assistant" } => m.sender !== "system")
          .map((m) => ({
            id: m.id,
            sender: m.sender,
            content: m.content,
            sources: m.sources,
            aiMode: m.grounding_status,
            guidanceClassification:
              m.sender === "assistant" ? "general_guidance_demo_knowledge" : undefined,
          }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load conversation history.");
    } finally {
      setThreadLoading(false);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await apiClient.deleteConversation(id, role);
      if (conversationId === id) {
        setConversationId(null);
        setMessages([]);
      }
      loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete conversation.");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleNewConversation = () => {
    setMessages([]);
    setConversationId(null);
    setError(null);
    setLastFailedQuery(null);
  };

  const suggestedList = SUGGESTED_QUESTIONS[role] ?? SUGGESTED_QUESTIONS.consumer;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-navy-900">AI BIS Assistant</h1>
            <Badge variant="amber">AI Demo Knowledge Mode</Badge>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            Powered by Groq LLM for general BIS guidance. Official BIS verification portals are
            always separated from AI-generated explanations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleNewConversation}>
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New chat
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNewConversation}
            disabled={messages.length === 0}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>

      <NoticeBanner
        tone="amber"
        title="AI Demo Knowledge Mode (RAG Not Yet Connected)"
        description="Responses provide general AI guidance only and do NOT query verified BIS standard PDFs yet. Never rely on unverified standard numbers or procedures without checking official BIS portals (bis.gov.in, standardsbis.bsbedge.com, manakonline.in)."
      />

      <div className="grid gap-5 lg:grid-cols-4">
        {/* Conversation History Sidebar */}
        <Card className="lg:col-span-1">
          <CardHeader className="border-b border-slate-100 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <History className="h-4 w-4 text-navy-700" />
                History
              </CardTitle>
              <button
                type="button"
                aria-label="Refresh conversation history"
                onClick={loadConversations}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${historyLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
            <CardDescription className="text-xs">Saved {role} conversations</CardDescription>
          </CardHeader>
          <CardContent className="p-3">
            {historyLoading && conversations.length === 0 ? (
              <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading history...
              </div>
            ) : conversations.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                No saved conversations yet for this role.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {conversations.map((conv) => (
                  <li
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                      conversationId === conv.id
                        ? "border-navy-700 bg-navy-50/70 text-navy-900"
                        : "border-transparent hover:border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleSelectConversation(conv.id)}
                      className="flex-1 truncate text-left font-medium"
                      title={conv.title}
                    >
                      {conv.title}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${conv.title}`}
                      onClick={() => void handleDeleteConversation(conv.id)}
                      className="rounded p-1 text-slate-400 opacity-70 hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Main Chat Workspace */}
        <Card className="flex min-h-[540px] flex-col lg:col-span-3">
          <CardHeader className="border-b border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Conversation Workspace</CardTitle>
                <CardDescription>
                  Role context: {role.toUpperCase()} • General AI guidance + official BIS portal links
                </CardDescription>
              </div>
              {conversationId && <Badge variant="emerald">Conversation Saved</Badge>}
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
            <div className="max-h-[480px] flex-1 space-y-4 overflow-y-auto pr-1">
              {threadLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-navy-700" />
                  Loading conversation messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-navy-900">
                    <Sparkles className="h-4 w-4 text-emerald-600" />
                    <span>Suggested BIS Questions</span>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {suggestedList.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        disabled={loading}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-left text-xs font-medium text-navy-900 transition-colors hover:border-navy-700/40 hover:bg-white disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.sender === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-2xl rounded-xl border px-4 py-3 text-sm ${
                      msg.sender === "user"
                        ? "border-navy-800 bg-navy-800 text-white"
                        : "border-slate-200 bg-slate-50/60 text-navy-900"
                    }`}
                  >
                    {msg.sender === "assistant" && (
                      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                        <Badge variant="amber">General Guidance (AI Demo Knowledge)</Badge>
                        {msg.modelUsed && <Badge variant="slate">{msg.modelUsed}</Badge>}
                        {msg.intent && <Badge variant="default">Intent: {msg.intent}</Badge>}
                      </div>
                    )}

                    <div className="whitespace-pre-line leading-relaxed">{msg.content}</div>

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 border-t border-slate-200 pt-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                          Official BIS Verification Portals
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {msg.sources.map((src) => (
                            <li
                              key={src.url}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                              >
                                {src.standard_number ? `[${src.standard_number}] ` : ""}
                                {src.title}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                              <Badge variant="emerald">Official Portal</Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.disclaimer && (
                      <p className="mt-2.5 rounded-md bg-amber-50/80 px-2.5 py-1.5 text-[11px] text-amber-900">
                        {msg.disclaimer}
                      </p>
                    )}
                  </div>

                  {msg.sender === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-navy-700" />
                  <span>Generating AI Demo Knowledge response via Groq...</span>
                </div>
              )}

              {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div>
                      <p className="font-semibold">AI Assistant Unavailable</p>
                      <p className="mt-0.5">{error}</p>
                    </div>
                  </div>
                  {lastFailedQuery && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void sendQuestion(lastFailedQuery)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </Button>
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-100 pt-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a BIS question (standards, certification workflow, labs, ISI, hallmarking)..."
                disabled={loading}
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
