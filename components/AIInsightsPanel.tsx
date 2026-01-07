import React from "react";
import { Sparkles, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface AIInsightsPanelProps {
  insight: string | null;
  isLoading: boolean;
  onRetry?: () => void;
}

interface AIInsightsPanelProps {
  insight: string | null;
  isLoading: boolean;
  onRetry?: () => void;
}

const AIInsightsPanel: React.FC<AIInsightsPanelProps> = ({
  insight,
  isLoading,
  onRetry,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-6 animate-pulse">
          <Sparkles className="w-8 h-8 text-emerald-600" />
        </div>
        {/* ToDO: Change the text to something more engaging */}
        <h3 className="text-xl font-bold text-slate-900 mb-2">
          Generating Your Nutritional Insights...
        </h3>
        <p className="text-slate-500 mb-6 max-w-sm">
          Comparing your shopping cycles to identify patterns and healthier
          alternatives.
        </p>
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
      </div>
    );
  }

  if (!insight) {
    return (
      <div className="bg-white p-12 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center">
        <AlertCircle className="w-12 h-12 text-slate-300 mb-4" />
        <h3 className="text-xl font-bold text-slate-900 mb-2">
          No Insights Generated
        </h3>
        <button
          onClick={onRetry}
          className="mt-4 flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Generate Now
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* --- Header Section --- */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-8 rounded-3xl text-white shadow-xl shadow-emerald-200/50">
        <div className="flex items-center gap-3 mb-4">
          <Sparkles className="w-6 h-6" />
          <h2 className="text-2xl font-bold">Nutritional Intelligence</h2>
        </div>
        <p className="text-emerald-50 opacity-90 max-w-2xl">
          Based on your recent grocery shopping history, here is an AI-generated
          analysis of your food consumption behavior and recommendations for
          improvement.
        </p>
      </div>

      {/* --- Main Content: Markdown Renderer --- */}
      {/* 🚨 This is the primary change. The entire insight string is passed to ReactMarkdown. */}
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl">
        <div className="prose prose-emerald max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            // Components override for better styling of H2/H3, which the AI is using for sections
            components={{
              h2: ({ node, ...props }) => (
                <h2
                  className="text-xl font-bold text-slate-900 mt-6 mb-3 border-b pb-1 border-emerald-100"
                  {...props}
                />
              ),
              h3: ({ node, ...props }) => (
                <h3
                  className="text-lg font-semibold text-emerald-700 mt-4 mb-2"
                  {...props}
                />
              ),
              p: ({ node, ...props }) => (
                <p
                  className="text-slate-600 text-base leading-relaxed mb-4"
                  {...props}
                />
              ),
              ul: ({ node, ...props }) => (
                <ul
                  className="list-disc list-inside space-y-1 pl-4 mb-4 text-slate-600"
                  {...props}
                />
              ),
              ol: ({ node, ...props }) => (
                <ol
                  className="list-decimal list-inside space-y-1 pl-4 mb-4 text-slate-600"
                  {...props}
                />
              ),
              strong: ({ node, ...props }) => (
                <strong className="font-extrabold text-slate-900" {...props} />
              ),
            }}
          >
            {/* Clean up the common AI formatting issue before rendering */}
            {insight.replace(
              /#\s+Grocery Shopping Pattern Analysis/,
              "## Grocery Shopping Pattern Analysis"
            )}
          </ReactMarkdown>
        </div>
      </div>

      {/* --- Footer/Retry Section --- */}
      <div className="bg-slate-900 p-8 rounded-3xl text-white flex flex-col md:flex-row items-center justify-between gap-6 no-print">
        <div className="flex items-center gap-4">
          <div className="bg-slate-800 p-3 rounded-2xl">
            <RefreshCw className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h4 className="font-bold">Not satisfied with these insights?</h4>
            <p className="text-slate-400 text-sm">
              Upload more receipts for a more accurate long-term analysis.
            </p>
          </div>
        </div>
        <button
          onClick={onRetry}
          className="bg-white text-slate-900 px-6 py-2 rounded-xl font-bold hover:bg-slate-100 transition-colors"
        >
          Regenerate Analysis
        </button>
      </div>
    </div>
  );
};

export default AIInsightsPanel;
