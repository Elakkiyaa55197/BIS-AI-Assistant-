import { useEffect, useState, type FormEvent } from "react";
import { ExternalLink, FlaskConical, Mail, MapPin, Phone, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, ErrorState, LoadingState, NoticeBanner } from "@/components/ui/StateBlocks";
import { apiClient } from "@/services/api";
import type { LaboratoryRecord } from "@/types";

export function LaboratoryFinderPage() {
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [requirement, setRequirement] = useState("");
  const [labs, setLabs] = useState<LaboratoryRecord[]>([]);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLabs = () => {
    setLoading(true);
    setError(null);
    apiClient
      .getLaboratories({ location, category, requirement })
      .then((res) => {
        setLabs(res.items);
        setNotice(res.data_notice);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLabs();
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    loadLabs();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Testing Laboratory Finder</h1>
        <p className="text-sm text-slate-500">
          Search testing laboratories by location, product category, and testing capabilities.
        </p>
      </div>

      {notice && <NoticeBanner tone="amber" title="Directory Verification Notice" description={notice} />}

      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-4">
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or State (e.g. Delhi)"
            />
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              <option value="Electrical & Electronics">Electrical & Electronics</option>
              <option value="Civil & Construction">Civil & Construction</option>
              <option value="Jewellery & Hallmarking">Jewellery & Hallmarking</option>
            </Select>
            <Input
              value={requirement}
              onChange={(e) => setRequirement(e.target.value)}
              placeholder="Testing requirement keyword"
            />
            <Button type="submit">
              <Search className="h-4 w-4" />
              Find Laboratories
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading && <LoadingState message="Loading testing laboratory directory..." />}
      {error && <ErrorState message={error} onRetry={loadLabs} />}

      {!loading && !error && labs.length === 0 && (
        <EmptyState description="No sample laboratory entries matched your filters." />
      )}

      {!loading && !error && labs.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {labs.map((lab) => (
            <Card key={lab.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="default">{lab.product_category}</Badge>
                  <Badge variant="amber">{lab.verification_status}</Badge>
                </div>
                <CardTitle className="flex items-start gap-2 pt-2 text-base">
                  <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
                  <span>{lab.name}</span>
                </CardTitle>
                <CardDescription className="flex items-start gap-1.5 text-xs">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    {lab.address}, {lab.city}, {lab.state}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3 text-slate-700">
                  <p className="font-semibold text-navy-900">Recognized Capabilities</p>
                  <p className="mt-1">{lab.testing_capabilities}</p>
                </div>
                <div className="space-y-1 text-slate-600">
                  {lab.contact_email && (
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {lab.contact_email}
                    </p>
                  )}
                  {lab.contact_phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {lab.contact_phone}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    Last verified: {lab.last_verified_date ?? "Pending"}
                  </p>
                </div>
                <a
                  href={lab.official_source}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                >
                  Official BIS Directory Source <ExternalLink className="h-3 w-3" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
