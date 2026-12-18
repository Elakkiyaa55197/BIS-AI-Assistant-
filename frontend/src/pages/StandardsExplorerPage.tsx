import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, ExternalLink, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, ErrorState, LoadingState, NoticeBanner } from "@/components/ui/StateBlocks";
import { apiClient } from "@/services/api";
import type { StandardRecord } from "@/types";

const CATEGORIES = [
  "",
  "Electrical & Electronics",
  "Civil & Construction",
  "Consumer Products",
  "Jewellery & Hallmarking",
];

export function StandardsExplorerPage() {
  const [query, setQuery] = useState("");
  const [standardNumber, setStandardNumber] = useState("");
  const [category, setCategory] = useState("");
  const [items, setItems] = useState<StandardRecord[]>([]);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<StandardRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStandards = () => {
    setLoading(true);
    setError(null);
    apiClient
      .searchStandards({ query, standard_number: standardNumber, category })
      .then((res) => {
        setItems(res.items);
        setNotice(res.data_notice);
        if (res.items.length > 0 && !selected) {
          setSelected(res.items[0]);
        } else if (res.items.length === 0) {
          setSelected(null);
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStandards();
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    fetchStandards();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Indian Standards Explorer</h1>
        <p className="text-sm text-slate-500">
          Search standards by number, product name, or category and inspect metadata and source links.
        </p>
      </div>

      {notice && <NoticeBanner tone="amber" title="Sample Data Notice" description={notice} />}

      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-4">
            <Input
              value={standardNumber}
              onChange={(e) => setStandardNumber(e.target.value)}
              placeholder="Standard number (e.g. DEMO-STD-001)"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Product or keyword"
            />
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              {CATEGORIES.filter(Boolean).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
            <Button type="submit">
              <Search className="h-4 w-4" />
              Search Standards
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading && <LoadingState message="Searching standards catalog..." />}
      {error && <ErrorState message={error} onRetry={fetchStandards} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState description="Try clearing filters or searching with another keyword." />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {items.map((item) => (
              <Card
                key={item.id}
                onClick={() => setSelected(item)}
                className={`cursor-pointer transition-all hover:border-navy-700/40 ${
                  selected?.id === item.id ? "ring-2 ring-navy-700/20 border-navy-700" : ""
                }`}
              >
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{item.standard_number}</Badge>
                      <Badge variant="amber">
                        {item.is_sample_data ? "Sample Demo" : item.status}
                      </Badge>
                    </div>
                    <Badge variant="slate">{item.category}</Badge>
                  </div>
                  <CardTitle className="pt-1">{item.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {item.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between pt-0 text-xs text-slate-500">
                  <span>Edition: {item.edition ?? "N/A"}</span>
                  <a
                    href={item.official_url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                  >
                    Official Portal <ExternalLink className="h-3 w-3" />
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>

          <div>
            {selected && (
              <Card className="sticky top-28">
                <CardHeader>
                  <div className="flex items-center gap-2 text-navy-800">
                    <BookOpen className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wide">
                      Document Metadata
                    </span>
                  </div>
                  <CardTitle className="pt-1">{selected.standard_number}</CardTitle>
                  <CardDescription>{selected.title}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="space-y-1.5 rounded-lg bg-slate-50 p-3">
                    <p>
                      <span className="font-semibold">Category:</span> {selected.category}
                    </p>
                    <p>
                      <span className="font-semibold">Edition:</span> {selected.edition ?? "N/A"}
                    </p>
                    <p>
                      <span className="font-semibold">Published:</span>{" "}
                      {selected.publication_date ?? "N/A"}
                    </p>
                    <p>
                      <span className="font-semibold">Amendments:</span>{" "}
                      {selected.amendment_info ?? "None"}
                    </p>
                    <p>
                      <span className="font-semibold">Verification:</span>{" "}
                      {selected.verification_status}
                    </p>
                  </div>

                  {selected.clauses.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-navy-900">Indexed Clause Summaries</p>
                      {selected.clauses.map((c) => (
                        <div key={c.id} className="rounded-md border border-slate-200 p-2.5">
                          <p className="font-medium text-navy-900">
                            {c.clause_number}: {c.clause_title}
                          </p>
                          <p className="mt-0.5 text-slate-600">{c.content_summary}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <Button asChild variant="outline" className="w-full">
                    <a href={selected.official_url} target="_blank" rel="noreferrer">
                      Open Official BIS Portal <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
