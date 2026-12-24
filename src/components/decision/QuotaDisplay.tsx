import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import type { Quota } from "../../types";

export function QuotaDisplay() {
  const [quota, setQuota] = useState<Quota | null>(null);

  useEffect(() => {
    const fetchQuota = async () => {
      try {
        const data = await apiRequest<Quota>("/api/quota");
        setQuota(data);
      } catch {
        // Quota is optional
      }
    };
    fetchQuota();
  }, []);

  if (!quota) return null;

  const { analyses, framing, scenarios, learning_reviews } = quota;

  return (
    <div className="quota-note" role="status">
      <strong>Fair-use quotas:</strong> {analyses.remaining} of{" "}
      {analyses.limit} analyses remaining this hour · {framing.remaining} of{" "}
      {framing.limit} framing suggestions · {scenarios.remaining} of{" "}
      {scenarios.limit} scenario tests · {learning_reviews.remaining} of{" "}
      {learning_reviews.limit} learning reviews today.
    </div>
  );
}
