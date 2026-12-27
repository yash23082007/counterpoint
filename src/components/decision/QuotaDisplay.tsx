import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import type { QuotaResponse } from "../../types";

export function QuotaDisplay() {
  const [quota, setQuota] = useState<QuotaResponse | null>(null);

  useEffect(() => {
    apiRequest<QuotaResponse>("/api/quota")
      .then(setQuota)
      .catch(() => {
        // Quota is optional
      });
  }, []);

  if (!quota) return null;

  const analyses = quota.quotas["decision-analysis"];
  const framing = quota.quotas["decision-framing"];
  const scenarios = quota.quotas["scenario-reassessment"];
  const learning = quota.quotas["learning-review"];
  if (!analyses) return null;

  return (
    <div className="quota-note" role="status">
      <strong>Fair-use quotas:</strong> {analyses.remaining} of{" "}
      {analyses.limit} analyses remaining this hour
      {framing ? ` · ${framing.remaining} of ${framing.limit} framing suggestions` : ""}
      {scenarios ? ` · ${scenarios.remaining} of ${scenarios.limit} scenario tests` : ""}
      {learning ? ` · ${learning.remaining} of ${learning.limit} learning reviews today` : ""}.
    </div>
  );
}
