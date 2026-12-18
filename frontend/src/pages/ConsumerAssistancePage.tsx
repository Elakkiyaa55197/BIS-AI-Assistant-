import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState, NoticeBanner } from "@/components/ui/StateBlocks";
import { apiClient } from "@/services/api";
import type { ConsumerAssistResponse } from "@/types";

type ConsumerTopic =
  | "bis_marks"
  | "isi_mark"
  | "hallmarking"
  | "quality_awareness"
  | "complaints"
  | "verification_procedures";

const TOPICS: Array<{ id: ConsumerTopic; label: string }> = [
  { id: "bis_marks", label: "BIS Certification Marks" },
  { id: "isi_mark", label: "ISI Mark" },
  { id: "hallmarking", label: "Gold Hallmarking & HUID" },
  { id: "quality_awareness", label: "Quality Awareness" },
  { id: "complaints", label: "Consumer Complaints" },
  { id: "verification_procedures", label: "Verification Procedures" },
];

export function ConsumerAssistancePage() {
  const [activeTopic, setActiveTopic] = useState<ConsumerTopic>("isi_mark");
  const [data, setData] = useState<ConsumerAssistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTopic = (topic: ConsumerTopic) => {
    setActiveTopic(topic);
    setLoading(true);
    setError(null);
    apiClient
      .getConsumerAssist({ topic })
      .then((res) => setData(res))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTopic("isi_mark");
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Consumer Assistance</h1>
        <p className="text-sm text-slate-500">
          Verified procedural guidance on BIS marks, ISI mark checks, hallmarking, and grievance channels.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TOPICS.map((topic) => (
          <Button
            key={topic.id}
            variant={activeTopic === topic.id ? "default" : "outline"}
            size="sm"
            onClick={() => loadTopic(topic.id)}
          >
            {topic.label}
          </Button>
        ))}
      </div>

      {loading && <LoadingState message="Loading consumer guidance..." />}
      {error && <ErrorState message={error} onRetry={() => loadTopic(activeTopic)} />}

      {!loading && !error && data && (
        <div className="space-y-4">
          <NoticeBanner
            tone="amber"
            title="Authentication Limitation"
            description={data.important_limitation}
          />

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-navy-800">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wide">Guidance</span>
                </div>
                <CardTitle>{data.title}</CardTitle>
                <CardDescription>Key consumer information</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {data.guidance_points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Official Verification Steps</CardTitle>
                <CardDescription>Steps to perform via official BIS tools</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ol className="list-decimal space-y-2 pl-4 text-sm text-slate-700">
                  {data.verification_steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  {data.official_links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-navy-900 hover:bg-slate-50"
                    >
                      <span>{link.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
