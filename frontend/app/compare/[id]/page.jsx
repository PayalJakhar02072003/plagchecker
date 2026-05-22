"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { isLoggedIn } from "@/lib/auth";
import api from "@/lib/api";
import RiskBadge from "@/components/RiskBadge";

export default function ComparePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id;
  const [activeTab, setActiveTab] = useState("combined");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) router.push("/login");
  }, [router]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["result", id],
    queryFn: async () => {
      const res = await api.get(`/api/upload/result/${id}`);
      return res.data;
    },
    enabled: !!id && isLoggedIn(),
  });

  async function handleDownload() {
    setDownloading(true);
    try {
      const res = await api.get(`/api/reports/${id}/download`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert("Failed to download report. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="card animate-pulse h-20 bg-gray-100" />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="card text-center text-red-500 py-10">
          Failed to load result. It may not exist or you may not have permission to view it.
        </div>
      </div>
    );
  }

  const matchedSections = data.matchedSections || {};
  const tabs = [
    { key: "combined", label: "Combined Matches" },
    { key: "tfidf", label: "TF-IDF Matches" },
    { key: "semantic", label: "Semantic Matches" },
  ];

  const activeMatches =
    activeTab === "combined"
      ? matchedSections.combined_matches || []
      : activeTab === "tfidf"
        ? matchedSections.tfidf_matches || []
        : matchedSections.semantic_matches || [];

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl text-slate-900">Analysis Result</h1>
          <p className="text-gray-500 text-sm mt-1">{data.document?.filename}</p>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="btn-secondary flex items-center gap-2"
        >
          {downloading ? "Generating..." : "⬇ Download PDF Report"}
        </button>
      </div>

      <div className="card mb-6 flex items-center gap-6">
        <div className="text-center">
          <div className="text-4xl font-bold text-slate-900">
            {(data.similarityScore * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-gray-500 mt-1">Similarity Score</div>
        </div>
        <div className="w-px h-12 bg-gray-100" />
        <div>
          <RiskBadge score={data.similarityScore} riskLevel={data.riskLevel} />
          <p className="text-xs text-gray-500 mt-2">
            {data.riskLevel === "low"
              ? "No significant plagiarism detected."
              : data.riskLevel === "medium"
                ? "Some similarity found. Review the matches below."
                : "High similarity detected. Please review carefully."}
          </p>
        </div>
      </div>

      <div className="flex gap-1 mb-4 bg-slate-100 p-1 rounded-lg w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-white text-slate-900 shadow-sm"
                : "text-gray-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeMatches.length === 0 ? (
        <div className="card text-center py-10 text-gray-400 text-sm">
          No matches found for this category.
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-6 py-3 text-gray-500 font-medium w-1/2">Source Text</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium w-1/2">Matched Text</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium w-20">Score</th>
              </tr>
            </thead>
            <tbody>
              {activeMatches.map((match, i) => (
                <tr key={i} className="border-b border-gray-50 hover:bg-slate-50">
                  <td className="px-6 py-4 text-gray-700 align-top">
                    <mark className="bg-yellow-100 px-0.5 rounded">{match.source_chunk}</mark>
                  </td>
                  <td className="px-6 py-4 text-gray-700 align-top">
                    <mark className="bg-red-100 px-0.5 rounded">{match.matched_text}</mark>
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800 align-top">
                    {(match.similarity_score * 100).toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
