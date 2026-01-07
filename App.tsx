import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  PieChart,
  Calendar,
  TrendingUp,
  BrainCircuit,
  Upload,
  Trash2,
  CheckCircle2,
  Loader2,
  Printer,
  ChevronRight,
} from "lucide-react";
import { ReceiptData, AppStep, AggregatedStats } from "./types/types";
import { extractReceiptData, generateAIInsight } from "./geminiService";
import {
  aggregateData,
  getSummaryString,
  processCsvData,
} from "./dataProcessors";
import SupermarketReport from "./components/SupermarketReport";
import WeeklyReport from "./components/WeeklyReport";
import MonthlyReport from "./components/MonthlyReport";
import AIInsightsPanel from "./components/AIInsightsPanel";
import { generateUUID } from "./utils/utils";
import { usePuterStore } from "./lib/puter";

const App: React.FC = () => {
  const [receipts, setReceipts] = useState<ReceiptData[]>([]);
  const [activeStep, setActiveStep] = useState<AppStep>("upload");
  const [isProcessing, setIsProcessing] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiTargetReceiptId, setAiTargetReceiptId] = useState<string | null>(
    null
  );

  const hasProcessedData = receipts.some((r) => r.status === "success");


  // --- Memoized Data ---
  const stats = useMemo(() => aggregateData(receipts), [receipts]);
  // ...


  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files) return;

    setIsProcessing(true);

    for (const file of Array.from(files) as File[]) {
      const reader = new FileReader();
      const promise = new Promise<void>((resolve) => {
        reader.onload = async (e) => {
          const base64Data = e.target?.result?.toString().split(",")[1];
          const mimeType = file.type;

          if (!base64Data) {
            resolve();
            return;
          }

          const receiptId = Math.random().toString(36).substr(2, 9);
          const initialReceipt: ReceiptData = {
            id: receiptId,
            fileName: file.name,
            supermarket: "Processing...",
            purchaseDate: new Date().toISOString(),
            items: [],
            status: "processing",
          };

          setReceipts((prev) => [...prev, initialReceipt]);

          try {
            const data = await extractReceiptData(base64Data, mimeType);
            setReceipts((prev) =>
              prev.map((r) =>
                r.id === receiptId
                  ? ({
                      ...r,
                      ...data,
                      status: "success",
                    } as ReceiptData)
                  : r
              )
            );
          } catch (error) {
            setReceipts((prev) =>
              prev.map((r) =>
                r.id === receiptId
                  ? ({
                      ...r,
                      status: "error",
                      errorMessage: "Failed to read receipt",
                    } as ReceiptData)
                  : r
              )
            );
          }
          resolve();
        };
        // Fix: file is now correctly typed as File, which extends Blob.
        reader.readAsDataURL(file);
      });
      await promise;
    }
    setIsProcessing(false);
  };

  /**
   * Complete implementation of handleCsvFileChange.
   * Extracts files and delegates to the processing function.
   */
  const handleCsvFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    // 1. Convert FileList to a typed array
    const csvFiles = Array.from(files) as File[];

    // 2. Delegate the actual processing to handleCsvUpload
    if (csvFiles.length > 0) {
      handleCsvUpload(csvFiles);
    }

    // 3. Clear the input value to allow the same file to be selected again
    event.target.value = "";
  };
  /**
   * Handler for processing uploaded CSV files.
   * Reads the file content as text and passes it to the data processor.
   */
  const handleCsvUpload = async (files: File[]) => {
    setIsProcessing(true);
    const processingPromises = files.map(
      (file) =>
        new Promise<void>((resolve) => {
          const reader = new FileReader();

          reader.onload = (e) => {
            const csvText = e.target?.result?.toString();

            if (!csvText) {
              resolve();
              return;
            }

            try {
              // Calls the data processor utility function
              const newReceipts = processCsvData(csvText, file.name);

              // Update state with successfully processed CSV data
              setReceipts((prev) => [...prev, ...newReceipts]);
            } catch (error) {
              // Add an error entry for the failed CSV
              const errorReceipt: ReceiptData = {
                id: Math.random().toString(36).substr(2, 9),
                fileName: file.name,
                supermarket: "N/A",
                purchaseDate: new Date().toISOString(),
                items: [],
                status: "error",
                errorMessage: `CSV parsing failed: ${
                  error instanceof Error ? error.message : "Unknown error"
                }`,
              };
              setReceipts((prev) => [...prev, errorReceipt]);
            }
            resolve();
          };

          // KEY DIFFERENCE: readAsText for CSV
          reader.readAsText(file);
        })
    );
    await Promise.all(processingPromises);
    setIsProcessing(false);
  };

  const removeReceipt = (id: string) => {
    setReceipts((prev) => prev.filter((r) => r.id !== id));
  };

  const fetchAIInsights = async () => {
    if (!hasProcessedData) return;
    setIsAiLoading(true);
    try {
      const summary = getSummaryString(stats);
      const insight = await generateAIInsight(summary);
      setAiInsight(insight);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  useEffect(() => {
    if (activeStep === "ai-insight" && !aiInsight && !isAiLoading) {
      fetchAIInsights();
    }
  }, [activeStep]);

// puter-ai-insight ToDo 

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-72 bg-slate-900 text-white flex flex-col no-print fixed h-full z-10">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Recipept</h1>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <SidebarItem
            icon={<Upload className="w-5 h-5" />}
            label="1. Upload Receipts"
            active={activeStep === "upload"}
            onClick={() => setActiveStep("upload")}
          />
          <SidebarItem
            icon={<PieChart className="w-5 h-5" />}
            label="2. Supermarket Stats"
            active={activeStep === "supermarket"}
            disabled={!hasProcessedData}
            onClick={() => setActiveStep("supermarket")}
          />
          <SidebarItem
            icon={<Calendar className="w-5 h-5" />}
            label="3. Weekly Consumption"
            active={activeStep === "weekly"}
            disabled={!hasProcessedData}
            onClick={() => setActiveStep("weekly")}
          />
          <SidebarItem
            icon={<TrendingUp className="w-5 h-5" />}
            label="4. Monthly Consumption"
            active={activeStep === "monthly"}
            disabled={!hasProcessedData}
            onClick={() => setActiveStep("monthly")}
          />
          <SidebarItem
            icon={<BrainCircuit className="w-5 h-5" />}
            label="5. AI Food Insights"
            active={activeStep === "ai-insight"}
            disabled={!hasProcessedData}
            onClick={() => setActiveStep("ai-insight")}
          />
          <SidebarItem
            icon={<BrainCircuit className="w-5 h-5" />}
            label="Test with Puter AI"
            active={activeStep === "puter-ai-insight"}
            disabled={!hasProcessedData}
            onClick={() => setActiveStep("puter-ai-insight")}
          />
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
          Powered by Ary@n
        </div>
      </aside>


      {/* Main Content */}
      <main className="flex-1 ml-72 p-8 transition-all duration-300">
        <header className="flex justify-between items-center mb-8 no-print">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 capitalize">
              {activeStep.replace("-", " ")}
            </h2>
            <p className="text-slate-500">
              Track and analyze your grocery shopping habits.
            </p>
          </div>
          <div className="flex gap-4">
            {activeStep !== "upload" && (
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-sm"
              >
                <Printer className="w-4 h-4" />
                Print Report
              </button>
            )}
          </div>
        </header>

        <div className="max-w-6xl mx-auto">
          {activeStep === "upload" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <section className="bg-white p-10 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center text-center transition-all hover:border-emerald-300">
                  <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4">
                    <Upload className="w-8 h-8 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">
                    Drop your shopping receipts here
                  </h3>
                  <p className="text-slate-500 mb-6 max-w-sm">
                    We'll automatically extract the items, quantities, and
                    prices to analyze your diet.
                  </p>
                  <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-medium transition-colors shadow-lg shadow-emerald-200">
                    Select Images
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                  <p className="mt-4 text-xs text-slate-400">
                    Supports JPG, PNG up to 10MB each
                  </p>
                </section>
                {/* 2. CSV Upload Section (Manual Data) */}{" "}
                <section className="bg-white p-8 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center text-center transition-all hover:border-blue-300">
                  {" "}
                  <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                    {" "}
                    <FileText className="w-8 h-8 text-blue-600" />{" "}
                  </div>{" "}
                  <h3 className="text-xl font-semibold mb-2">
                    Upload Manual Data (CSV)
                  </h3>{" "}
                  <p className="text-slate-500 mb-6 max-w-sm">
                    Upload pre-processed grocery data in a CSV file for instant
                    analysis.
                  </p>{" "}
                  <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-medium transition-colors shadow-lg shadow-blue-200">
                    Select CSV Files{" "}
                    <input
                      type="file"
                      multiple
                      accept=".csv"
                      className="hidden"
                      onChange={handleCsvFile}
                    />{" "}
                  </label>{" "}
                  <p className="mt-4 text-xs text-slate-400">
                    File format: Date, Supermarket, Item Name, Category,
                    Quantity, Price.
                  </p>{" "}
                </section>{" "}
              </div>

              {receipts.length > 0 && (
                <section>
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="font-semibold text-slate-700">
                      Uploaded Receipts ({receipts.length})
                    </h4>
                    {hasProcessedData && (
                      <button
                        onClick={() => setActiveStep("supermarket")}
                        className="text-emerald-600 flex items-center gap-1 font-medium hover:underline text-sm"
                      >
                        Start Analysis <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {receipts.map((r) => (
                      <ReceiptCard
                        key={r.id}
                        data={r}
                        onRemove={() => removeReceipt(r.id)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {activeStep === "supermarket" && <SupermarketReport stats={stats} />}
          {activeStep === "weekly" && <WeeklyReport stats={stats} />}
          {activeStep === "monthly" && <MonthlyReport stats={stats} />}
          {activeStep === "ai-insight" && (
            <AIInsightsPanel
              insight={aiInsight}
              isLoading={isAiLoading}
              onRetry={fetchAIInsights}
            />
          )}
        </div>
      </main>

      {/* Print Overlay */}
      <div className="hidden print-only fixed inset-0 bg-white p-10">
        <h1 className="text-4xl font-bold mb-4">Recipept Analytics Report</h1>
        <p className="text-slate-500 mb-8">
          Generated on {new Date().toLocaleDateString()}
        </p>
        {activeStep === "supermarket" && <SupermarketReport stats={stats} />}
        {activeStep === "weekly" && <WeeklyReport stats={stats} />}
        {activeStep === "monthly" && <MonthlyReport stats={stats} />}
        {activeStep === "ai-insight" && (
          <AIInsightsPanel insight={aiInsight} isLoading={isAiLoading} />
        )}
      </div>
    </div>
  );
};

const SidebarItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}> = ({ icon, label, active, disabled, onClick }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
      active
        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-900/20"
        : "text-slate-400 hover:bg-slate-800 hover:text-white"
    } ${
      disabled ? "opacity-30 cursor-not-allowed grayscale" : "cursor-pointer"
    }`}
  >
    {icon}
    <span className="font-medium text-sm">{label}</span>
  </button>
);

const ReceiptCard: React.FC<{ data: ReceiptData; onRemove: () => void }> = ({
  data,
  onRemove,
}) => (
  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3 group relative">
    <button
      onClick={onRemove}
      className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
    >
      <Trash2 className="w-4 h-4" />
    </button>
    <div className="flex items-center gap-3">
      <div
        className={`p-2 rounded-lg ${
          data.status === "success" ? "bg-emerald-50" : "bg-slate-50"
        }`}
      >
        <FileText
          className={`w-6 h-6 ${
            data.status === "success" ? "text-emerald-600" : "text-slate-400"
          }`}
        />
      </div>
      <div className="flex-1 overflow-hidden">
        <p className="font-semibold text-slate-800 truncate text-sm">
          {data.fileName}
        </p>
        <p className="text-xs text-slate-400 truncate">
          {data.status === "processing"
            ? "Scanning items..."
            : data.supermarket}
        </p>
      </div>
    </div>
    <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-50">
      <div className="flex items-center gap-1.5">
        {data.status === "processing" && (
          <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
        )}
        {data.status === "success" && (
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        )}
        <span
          className={`text-[10px] font-bold uppercase tracking-wider ${
            data.status === "success" ? "text-emerald-500" : "text-slate-400"
          }`}
        >
          {data.status}
        </span>
      </div>
      {data.totalAmount && (
        <span className="text-sm font-bold text-slate-700">
          ${data.totalAmount.toFixed(2)}
        </span>
      )}
    </div>
  </div>
);

export default App;
