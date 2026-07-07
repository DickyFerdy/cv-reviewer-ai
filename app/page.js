"use client";

import { useState, useRef, useCallback } from "react";

// --- Score Ring Component ---
function ScoreRing({ score }) {
  const radius = 65;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const getColor = (s) => {
    if (s >= 90) return "#10b981";
    if (s >= 75) return "#6366f1";
    if (s >= 60) return "#f59e0b";
    return "#ef4444";
  };

  const getLabel = (s) => {
    if (s >= 90) return "Excellent";
    if (s >= 75) return "Good";
    if (s >= 60) return "Fair";
    if (s >= 40) return "Below Avg";
    return "Poor";
  };

  return (
    <div className="score-ring">
      <svg width="160" height="160" viewBox="0 0 160 160">
        <circle className="score-ring-track" cx="80" cy="80" r={radius} />
        <circle
          className="score-ring-fill"
          cx="80"
          cy="80"
          r={radius}
          stroke={getColor(score)}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="score-ring-text">
        <span
          className="text-4xl font-bold"
          style={{ color: getColor(score) }}
        >
          {score}
        </span>
        <span className="text-xs text-white/50 uppercase tracking-widest mt-1">
          {getLabel(score)}
        </span>
      </div>
    </div>
  );
}

// --- Section Header ---
function SectionHeader({ icon, title, color }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="text-xl">{icon}</span>
      <h3 className={`text-lg font-semibold ${color}`}>{title}</h3>
    </div>
  );
}

// --- List Item ---
function ListItem({ text, icon, color }) {
  return (
    <li className="flex items-start gap-3 py-2">
      <span className={`mt-0.5 text-sm ${color}`}>{icon}</span>
      <span className="text-sm text-white/80 leading-relaxed">{text}</span>
    </li>
  );
}

// --- Result Dashboard ---
function ResultDashboard({ result }) {
  return (
    <div className="animate-fade-in-up space-y-8">
      {/* Score + Summary */}
      <div className="glass-card p-8 flex flex-col md:flex-row items-center gap-8">
        <ScoreRing score={result.score} />
        <div className="flex-1 text-center md:text-left">
          <h2 className="text-2xl font-bold text-white mb-2">ATS Match Score</h2>
          <p className="text-white/60 leading-relaxed">{result.summary}</p>
        </div>
      </div>

      {/* Keywords */}
      {(result.keywordMatches?.length > 0 || result.missingKeywords?.length > 0) && (
        <div className="glass-card p-6 animate-fade-in-up animate-delay-100">
          <SectionHeader icon="🔑" title="Keyword Analysis" color="text-purple-400" />
          <div className="flex flex-wrap gap-2">
            {result.keywordMatches?.map((kw, i) => (
              <span key={`m-${i}`} className="pill pill-green">✓ {kw}</span>
            ))}
            {result.missingKeywords?.map((kw, i) => (
              <span key={`x-${i}`} className="pill pill-amber">✗ {kw}</span>
            ))}
          </div>
        </div>
      )}

      {/* Strengths + Weaknesses */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Strengths */}
        <div className="result-card strength animate-fade-in-up animate-delay-200">
          <SectionHeader icon="💪" title="Strengths" color="text-emerald-400" />
          <ul className="space-y-1">
            {result.strengths?.map((s, i) => (
              <ListItem key={i} text={s} icon="✓" color="text-emerald-400" />
            ))}
          </ul>
        </div>

        {/* Weaknesses */}
        <div className="result-card weakness animate-fade-in-up animate-delay-300">
          <SectionHeader icon="⚠️" title="Weaknesses" color="text-red-400" />
          <ul className="space-y-1">
            {result.weaknesses?.map((w, i) => (
              <ListItem key={i} text={w} icon="✗" color="text-red-400" />
            ))}
          </ul>
        </div>
      </div>

      {/* Recommendations */}
      <div className="result-card recommendation animate-fade-in-up animate-delay-400">
        <SectionHeader icon="💡" title="Recommendations" color="text-blue-400" />
        <ul className="space-y-1">
          {result.recommendations?.map((r, i) => (
            <ListItem key={i} text={r} icon="→" color="text-blue-400" />
          ))}
        </ul>
      </div>
    </div>
  );
}

// --- Main Page Component ---
export default function Home() {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const resultRef = useRef(null);

  const handleFileChange = useCallback((e) => {
    const selected = e.target.files?.[0];
    if (selected && selected.type === "application/pdf") {
      setFile(selected);
      setError("");
    } else if (selected) {
      setError("Please upload a PDF file.");
      setFile(null);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && dropped.type === "application/pdf") {
      setFile(dropped);
      setError("");
    } else if (dropped) {
      setError("Please upload a PDF file.");
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please upload your resume (PDF).");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Please enter the job description.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("jobDescription", jobDescription);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      setResult(data);

      // Scroll to results
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="gradient-bg" />

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="w-full border-b border-white/5">
          <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-indigo-500/30">
                CV
              </div>
              <span className="text-lg font-semibold text-white tracking-tight">
                CV Reviewer<span className="text-indigo-400"> AI</span>
              </span>
            </div>
            <a
              href="https://github.com/DickyFerdy/cv-reviewer-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-white/40 hover:text-white/70 transition-colors"
            >
              GitHub ↗
            </a>
          </div>
        </header>

        {/* Main */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-12">
          {/* Hero */}
          <div className="text-center mb-14 animate-fade-in-up">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
              Analyze Your Resume
              <br />
              <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
                with AI Precision
              </span>
            </h1>
            <p className="text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
              Upload your CV and paste the job description. Our AI will score your
              resume, identify strengths & gaps, and provide actionable improvements.
            </p>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="glass-card p-8 mb-12 animate-fade-in-up animate-delay-100"
          >
            <div className="grid md:grid-cols-2 gap-8">
              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-white/70 mb-3">
                  📄 Resume / CV (PDF)
                </label>
                <div
                  className={`file-drop-zone ${dragOver ? "drag-over" : ""} ${
                    file ? "has-file" : ""
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="resume-upload"
                  />
                  {file ? (
                    <div className="space-y-2">
                      <div className="text-3xl">✅</div>
                      <p className="text-white/80 font-medium truncate max-w-full">
                        {file.name}
                      </p>
                      <p className="text-white/40 text-sm">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="text-xs text-red-400 hover:text-red-300 transition-colors"
                      >
                        Remove file
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-3xl opacity-40">📎</div>
                      <p className="text-white/40 text-sm">
                        Drag & drop your PDF here, or{" "}
                        <span className="text-indigo-400 underline">browse</span>
                      </p>
                      <p className="text-white/25 text-xs">Max 5MB</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Job Description */}
              <div className="flex flex-col">
                <label
                  htmlFor="job-description"
                  className="block text-sm font-medium text-white/70 mb-3"
                >
                  💼 Job Description
                </label>
                <textarea
                  id="job-description"
                  className="textarea-styled flex-1 min-h-[180px]"
                  placeholder="Paste the job description here...&#10;&#10;Example: We are looking for a Senior Frontend Developer with 5+ years of experience in React, TypeScript, and Next.js..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-3">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <div className="mt-8 flex justify-center">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary text-base flex items-center gap-3 min-w-[220px] justify-center"
                id="analyze-button"
              >
                {loading ? (
                  <>
                    <div className="spinner" />
                    <span>Menganalisis...</span>
                  </>
                ) : (
                  <>
                    <span>🔍</span>
                    <span>Analyze Resume</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Results */}
          <div ref={resultRef}>
            {result && <ResultDashboard result={result} />}
          </div>
        </main>

        {/* Footer */}
        <footer className="w-full border-t border-white/5 mt-auto">
          <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-white/30 text-sm">
              © 2026 CV Reviewer AI — Powered by Groq & Llama 3
            </p>
            <p className="text-white/20 text-xs">
              Your data is processed securely and never stored.
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}
