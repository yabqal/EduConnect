"use client";

import { useState } from "react";
import { toast } from "sonner";

import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchRecommendationsForLearner, type RecommendationRecord } from "@/lib/api/recommendation";

export default function InstructorRecommendationsPage() {
  const [learnerId, setLearnerId] = useState("");
  const [topN, setTopN] = useState(5);
  const [results, setResults] = useState<RecommendationRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const handleFetch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!learnerId) return;
    setLoading(true);
    try {
      const data = await fetchRecommendationsForLearner(learnerId, topN);
      setResults(data);
      if (data.length === 0) toast("No recommendations returned.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to load recommendations");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Learner recommendations"
        description="Review recommended courses for a specific learner."
      />
      <form onSubmit={handleFetch} className="soft-panel mb-6 grid gap-4 p-6 sm:grid-cols-3">
        <div className="space-y-2 sm:col-span-2">
          <label className="text-sm font-medium">Learner ID</label>
          <Input value={learnerId} onChange={(e) => setLearnerId(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Top N</label>
          <Input
            type="number"
            min={1}
            max={20}
            value={topN}
            onChange={(e) => setTopN(Number(e.target.value))}
          />
        </div>
        <div className="sm:col-span-3 flex flex-wrap gap-3">
          <Button type="submit" disabled={loading}>
            {loading ? "Loading..." : "Fetch recommendations"}
          </Button>
          <Button type="button" variant="outline" onClick={() => setResults([])}>
            Clear
          </Button>
        </div>
      </form>

      <div className="grid gap-4">
        {results.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No recommendations yet.</p>
        ) : (
          results.map((rec) => (
            <div key={rec.courseId} className="soft-panel">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-semibold">{rec.title}</p>
                  <p className="text-sm text-muted-foreground">{rec.category || "Uncategorized"}</p>
                </div>
                <span className="text-sm font-medium">${rec.price.toFixed(2)}</span>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{rec.description}</p>
              <div className="mt-4 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                Recommendation reason: {rec.reasonForRecommendation || "No reason provided"}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
