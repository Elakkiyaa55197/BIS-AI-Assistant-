import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardCheck,
  ExternalLink,
  FlaskConical,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErrorState, LoadingState, NoticeBanner } from "@/components/ui/StateBlocks";
import { useRole } from "@/hooks/useRole";
import { apiClient } from "@/services/api";
import { ROLE_OPTIONS, type DashboardSummaryResponse } from "@/types";

const QUICK_SERVICES = [
  {
    title: "Standards Discovery",
    description: "Search standard numbers, product titles, categories, and metadata.",
    to: "/standards",
    icon: BookOpen,
    tag: "Explorer",
  },
  {
    title: "Certification Guidance",
    description: "Guided assessment distinguishing mandatory checks from general guidance.",
    to: "/certification",
    icon: ClipboardCheck,
    tag: "Navigator",
  },
  {
    title: "Laboratory Finder",
    description: "Locate testing laboratories by state, city, and product capability.",
    to: "/laboratories",
    icon: FlaskConical,
    tag: "Directory",
  },
  {
    title: "Consumer Assistance",
    description: "Learn about ISI mark, Gold Hallmarking (HUID), and official verification.",
    to: "/consumer",
    icon: ShieldCheck,
    tag: "Consumer",
  },
];

export function HomeDashboardPage() {
  const { role } = useRole();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = () => {
    setLoading(true);
    setError(null);
    apiClient
      .getDashboardSummary(role)
      .then((data) => setSummary(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSummary();
  }, [role]);

  const handleAssistantSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/assistant?q=${encodeURIComponent(trimmed)}` : "/assistant");
  };

  const roleMeta = ROLE_OPTIONS.find((r) => r.id === role) ?? ROLE_OPTIONS[0];

  return (
    <div className="space-y-6">
      {/* Welcome & AI Search Hero */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">{roleMeta.label}</Badge>
                <Badge variant="emerald">Full-Stack Foundation Active</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                Welcome to BIS Sahayak AI
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                {role === "industry" &&
                  "Discover applicable Indian Standards, navigate certification schemes, and find recognized testing laboratories for your products."}
                {role === "consumer" &&
                  "Verify how BIS certification marks, ISI labelling, and Gold HUID hallmarking work using official BIS channels."}
                {role === "administrator" &&
                  "Manage authorized BIS documents, monitor ingestion readiness, and audit platform query logs."}
              </p>
            </div>
            {role === "administrator" && (
              <Button asChild variant="emerald">
                <Link to="/admin">
                  <ShieldAlert className="h-4 w-4" />
                  Open Admin Console
                </Link>
              </Button>
            )}
          </div>

          <form onSubmit={handleAssistantSearch} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask BIS Sahayak AI about standards, certification procedures, labs, or hallmarking..."
                className="h-11 pl-10"
              />
            </div>
            <Button type="submit" size="lg" className="h-11 px-6">
              <Bot className="h-4 w-4" />
              Ask Assistant
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading && <LoadingState message="Loading dashboard metrics and official resources..." />}
      {error && <ErrorState message={error} onRetry={loadSummary} />}

      {summary && (
        <>
          <NoticeBanner
            tone="info"
            title={`${summary.system_status.ai_provider} (${summary.system_status.ai_model}) — Foundation Readiness`}
            description={summary.system_status.ai_message}
          />

          {/* Role-specific KPI Summary */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-1">
                <CardDescription>Catalog Records (Sample)</CardDescription>
                <CardTitle className="text-2xl font-bold">{summary.metrics.standards_catalog}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">
                Clearly labelled demo entries awaiting verified import
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription>Lab Directory Entries</CardDescription>
                <CardTitle className="text-2xl font-bold">{summary.metrics.recognized_labs}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">
                Sample directory structure with official source links
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription>Registered Documents</CardDescription>
                <CardTitle className="text-2xl font-bold">{summary.metrics.indexed_documents}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">
                Ready for PyMuPDF / OCR ingestion pipeline
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription>Queries Logged</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {summary.metrics.recent_queries_count}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">
                Persisted in query_history for auditability
              </CardContent>
            </Card>
          </div>

          {/* Quick Access Services */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-navy-900">Quick Access to BIS Services</h2>
              <span className="text-xs text-slate-500">All modules active</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {QUICK_SERVICES.map((svc) => {
                const Icon = svc.icon;
                return (
                  <Link key={svc.to} to={svc.to} className="group">
                    <Card className="h-full transition-all group-hover:border-navy-700/40 group-hover:shadow-card">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                            <Icon className="h-4 w-4" />
                          </div>
                          <Badge variant="slate">{svc.tag}</Badge>
                        </div>
                        <CardTitle className="pt-2 text-base">{svc.title}</CardTitle>
                        <CardDescription className="text-xs leading-relaxed">
                          {svc.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 group-hover:underline">
                          Open module <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Recent Queries & Official Resources */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Recent Queries</CardTitle>
                <CardDescription>Latest assistant interactions stored by the backend</CardDescription>
              </CardHeader>
              <CardContent>
                {summary.recent_queries.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                    No queries recorded yet. Try asking a question in the AI BIS Assistant.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {summary.recent_queries.map((q) => (
                      <li key={q.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                        <div>
                          <p className="font-medium text-navy-900">{q.query_text}</p>
                          <p className="mt-0.5 text-slate-500">
                            Intent: {q.detected_intent ?? "general"} • Role: {q.role_context}
                          </p>
                        </div>
                        <Badge variant="slate">{q.response_status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Useful Official BIS Resources</CardTitle>
                <CardDescription>Authoritative government portals for verification</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {summary.official_resources.map((res) => (
                  <a
                    key={res.url}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-navy-900 transition-colors hover:bg-slate-50"
                  >
                    <span>{res.title}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </a>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
