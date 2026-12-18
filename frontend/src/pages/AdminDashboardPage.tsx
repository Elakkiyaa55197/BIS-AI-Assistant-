import { useEffect, useState, type FormEvent } from "react";
import { FileText, Loader2, ShieldAlert, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, LoadingState, NoticeBanner } from "@/components/ui/StateBlocks";
import { useRole } from "@/hooks/useRole";
import { apiClient } from "@/services/api";
import type { DocumentRecord } from "@/types";

export function AdminDashboardPage() {
  const { role, setRole } = useRole();
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [standardNumber, setStandardNumber] = useState("");
  const [edition, setEdition] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [reportSummary, setReportSummary] = useState<string | null>(null);

  const loadDocuments = () => {
    setLoading(true);
    setError(null);
    apiClient
      .listDocuments(role)
      .then((res) => setDocs(res.items))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDocuments();
  }, [role]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setUploadMsg(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      if (standardNumber) formData.append("standard_number", standardNumber);
      if (edition) formData.append("edition", edition);
      if (sourceUrl) formData.append("source_url", sourceUrl);

      const created = await apiClient.uploadDocument(formData, role);
      setUploadMsg(`Uploaded '${created.title}' (${created.ingestion_status}).`);
      setTitle("");
      setStandardNumber("");
      setEdition("");
      setSourceUrl("");
      setFile(null);
      loadDocuments();
    } catch (err) {
      setUploadMsg(`Upload blocked/failed: ${err instanceof Error ? err.message : "Error"}`);
    } finally {
      setUploading(false);
    }
  };

  const handleGenerateAudit = async () => {
    try {
      const report = await apiClient.generateReport({
        report_type: "query_audit",
        title: "Admin Knowledge Base & Query Audit",
      });
      setReportSummary(
        `Report ${report.report_id.slice(0, 8)} generated (${report.sections.length} section(s)).`
      );
    } catch (err) {
      setReportSummary(err instanceof Error ? err.message : "Report generation failed.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Administrator Console</h1>
          <p className="text-sm text-slate-500">
            Upload authorized BIS documents, monitor ingestion status, and audit system queries.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleGenerateAudit}>
          <FileText className="h-4 w-4" />
          Generate Audit Report
        </Button>
      </div>

      {reportSummary && (
        <NoticeBanner tone="emerald" title="Audit Report" description={reportSummary} />
      )}

      {role !== "administrator" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Role-Based Access Control Active</p>
              <p className="mt-0.5">
                Current role is <strong>{role}</strong>. Document upload is restricted to
                Administrator privileges on the FastAPI backend (HTTP 403 enforced).
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => setRole("administrator")}>
            Switch to Administrator Role
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Upload Authorized Document</CardTitle>
            <CardDescription>Accepted formats: PDF, TXT, MD (max 15 MB)</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-navy-900">Document Title</label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Official BIS Circular / Standard PDF"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-navy-900">Standard Number</label>
                  <Input
                    value={standardNumber}
                    onChange={(e) => setStandardNumber(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-navy-900">Edition</label>
                  <Input
                    value={edition}
                    onChange={(e) => setEdition(e.target.value)}
                    placeholder="e.g. Rev 2"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-navy-900">Official Source URL</label>
                <Input
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://www.bis.gov.in/..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-navy-900">Document File</label>
                <input
                  type="file"
                  accept=".pdf,.txt,.md"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
                />
              </div>

              <Button type="submit" className="w-full" disabled={uploading || !file}>
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Register & Queue Document
              </Button>

              {uploadMsg && (
                <p className="rounded-md bg-slate-50 p-2.5 text-xs text-navy-900">{uploadMsg}</p>
              )}
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Document Inventory & Ingestion Status</CardTitle>
            <CardDescription>
              Tracks uploaded documents, metadata, and verification status
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading && <LoadingState message="Loading document registry..." />}
            {error && <ErrorState message={error} onRetry={loadDocuments} />}
            {!loading && !error && docs.length === 0 && (
              <EmptyState description="No documents uploaded yet." />
            )}
            {!loading && !error && docs.length > 0 && (
              <div className="space-y-2.5">
                {docs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-navy-900">{doc.title}</p>
                      <p className="mt-0.5 text-slate-500">
                        {doc.file_name} • {(doc.file_size_bytes / 1024).toFixed(1)} KB
                        {doc.standard_number ? ` • ${doc.standard_number}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="default">{doc.ingestion_status}</Badge>
                      <Badge variant="amber">{doc.verification_status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
