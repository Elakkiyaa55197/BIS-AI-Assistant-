import { useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, ExternalLink, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { NoticeBanner } from "@/components/ui/StateBlocks";
import { apiClient } from "@/services/api";
import type { CertificationGuideResponse } from "@/types";

export function CertificationNavigatorPage() {
  const [productName, setProductName] = useState("");
  const [productCategory, setProductCategory] = useState("Electrical & Electronics");
  const [intendedApplication, setIntendedApplication] = useState("");
  const [manufacturerType, setManufacturerType] = useState<
    "msme" | "large_industry" | "startup" | "importer"
  >("msme");
  const [attributesInput, setAttributesInput] = useState("");
  const [result, setResult] = useState<CertificationGuideResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const attrs = attributesInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const data = await apiClient.getCertificationGuide({
        product_name: productName,
        product_category: productCategory,
        intended_application: intendedApplication,
        manufacturer_type: manufacturerType,
        attributes: attrs,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate certification guidance.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">BIS Certification Navigator</h1>
        <p className="text-sm text-slate-500">
          Collect product attributes to generate structured preliminary guidance clearly separating
          mandatory checks from general documentation steps.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Product & Applicant Details</CardTitle>
            <CardDescription>Complete the form to generate structured guidance.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-navy-900">Product Name</label>
                <Input
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. LED Luminaire / Steel Pipe"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-navy-900">Product Category</label>
                <Select
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                >
                  <option value="Electrical & Electronics">Electrical & Electronics</option>
                  <option value="Civil & Construction">Civil & Construction</option>
                  <option value="Consumer Products">Consumer Products</option>
                  <option value="Jewellery & Hallmarking">Jewellery & Hallmarking</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-navy-900">Intended Application</label>
                <Input
                  required
                  value={intendedApplication}
                  onChange={(e) => setIntendedApplication(e.target.value)}
                  placeholder="e.g. Domestic commercial lighting"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-navy-900">Manufacturer Type</label>
                <Select
                  value={manufacturerType}
                  onChange={(e) =>
                    setManufacturerType(
                      e.target.value as "msme" | "large_industry" | "startup" | "importer"
                    )
                  }
                >
                  <option value="msme">MSME</option>
                  <option value="startup">Startup</option>
                  <option value="large_industry">Large Industry</option>
                  <option value="importer">Importer / Foreign Manufacturer</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-navy-900">
                  Product Attributes (comma-separated)
                </label>
                <Input
                  value={attributesInput}
                  onChange={(e) => setAttributesInput(e.target.value)}
                  placeholder="e.g. 230V AC, Indoor, Plastic enclosure"
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ClipboardCheck className="h-4 w-4" />
                )}
                Generate Certification Guidance
              </Button>

              {error && <p className="text-xs text-red-600">{error}</p>}
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          {!result && (
            <Card className="border-dashed bg-slate-50/50">
              <CardContent className="p-8 text-center text-sm text-slate-500">
                Submit your product details on the left to review potentially applicable standards,
                documentation checklists, testing guidance, and mandatory verification items.
              </CardContent>
            </Card>
          )}

          {result && (
            <>
              <NoticeBanner
                tone="amber"
                title="Preliminary Guidance Only"
                description={result.relevant_scheme_summary}
              />

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{result.testing_guidance.label}</CardTitle>
                    <Badge variant="amber">Mandatory Check Required</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {result.testing_guidance.details.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{result.documentation_requirements.label}</CardTitle>
                    <Badge variant="emerald">General Guidance</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {result.documentation_requirements.details.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <div className="grid gap-4 sm:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Items Requiring Verification</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-600">
                      {result.items_requiring_verification.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Official BIS Application Links</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {result.official_application_links.map((link) => (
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
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
