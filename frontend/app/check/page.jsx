"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isLoggedIn } from "@/lib/auth";
import api from "@/lib/api";
import FileUploader from "@/components/FileUploader";

export default function CheckPage() {
  const router = useRouter();
  const [sourceFiles, setSourceFiles] = useState([]);
  const [referenceFiles, setReferenceFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoggedIn()) router.push("/login");
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (sourceFiles.length === 0) {
      setError("Please upload a source document.");
      return;
    }
    if (referenceFiles.length === 0) {
      setError("Please upload at least one reference document.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("source_file", sourceFiles[0]);
      referenceFiles.forEach((f) => formData.append("reference_files", f));

      const res = await api.post("/api/upload/check", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      router.push(`/compare/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl text-slate-900">New Plagiarism Check</h1>
        <p className="text-gray-500 text-sm mt-1">
          Upload your document and reference files to check for similarity
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <FileUploader
            label="Source Document (the document to check)"
            multiple={false}
            files={sourceFiles}
            onFilesSelected={setSourceFiles}
          />
        </div>

        <div className="card">
          <FileUploader
            label="Reference Documents (compare against these)"
            multiple={true}
            files={referenceFiles}
            onFilesSelected={setReferenceFiles}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Analyzing document...
            </span>
          ) : (
            "Run Plagiarism Check"
          )}
        </button>
      </form>
    </div>
  );
}
