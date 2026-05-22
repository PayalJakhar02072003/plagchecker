"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { isLoggedIn } from "@/lib/auth";
import api from "@/lib/api";
import RiskBadge from "@/components/RiskBadge";

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    if (!isLoggedIn()) router.push("/login");
  }, [router]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["history"],
    queryFn: async () => {
      const res = await api.get("/api/upload/history");
      return res.data.results;
    },
    enabled: isLoggedIn(),
  });

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl text-slate-900">My Checks</h1>
          <p className="text-gray-500 text-sm mt-1">Your plagiarism check history</p>
        </div>
        <Link href="/check" className="btn-primary">
          + New Check
        </Link>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card animate-pulse h-16 bg-gray-100" />
          ))}
        </div>
      )}

      {isError && (
        <div className="card text-center text-red-500 text-sm py-10">
          Failed to load history. Please refresh the page.
        </div>
      )}

      {data && data.length === 0 && (
        <div className="card text-center py-16">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-gray-500 text-sm">No checks yet.</p>
          <Link href="/check" className="btn-primary inline-block mt-4">
            Run your first check
          </Link>
        </div>
      )}

      {data && data.length > 0 && (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Document</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Date</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Score</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Risk</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.map((item, i) => (
                <tr
                  key={item.id}
                  className={`border-b border-gray-50 hover:bg-slate-50 transition-colors ${
                    i % 2 === 0 ? "" : "bg-slate-50/50"
                  }`}
                >
                  <td className="px-6 py-4 font-medium text-slate-800 truncate max-w-xs">
                    📄 {item.document.filename}
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800">
                    {(item.similarityScore * 100).toFixed(1)}%
                  </td>
                  <td className="px-6 py-4">
                    <RiskBadge score={item.similarityScore} riskLevel={item.riskLevel} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/compare/${item.id}`}
                      className="text-indigo-600 hover:underline font-medium text-xs"
                    >
                      View Report →
                    </Link>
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
