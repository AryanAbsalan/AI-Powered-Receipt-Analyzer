import React, { useState, useEffect, useMemo } from "react";
// import { useNavigate } from "react-router-dom"; // Assuming you are not using this locally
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
  User,
} from "lucide-react";

import {
  ReceiptData,
  AppStep,
  AggregatedStats,
  FoodCategory,
} from "./types/types";
// Note: Ensure AppStep type includes "puter-ai-insight"
// AI functions are now integrated into the Puter store, but we keep data processors
import { aggregateData } from "./dataProcessors"; // ToDo: Move aggregation to puter.ts later
import { processCsvData } from "./csv-processor";
import SupermarketReport from "./components/SupermarketReport";
import WeeklyReport from "./components/WeeklyReport";
import MonthlyReport from "./components/MonthlyReport";
import AIInsightsPanel from "./components/AIInsightsPanel";
import { generateUUID } from "./utils/utils";
import { usePuterStore } from "./lib/puter"; // Import the store

// Import your necessary functions/types
import { extractReceiptData } from "./geminiService"; // Adjust the path as needed

// Define the assumed prop structure for utility components
interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface ReceiptCardProps {
  data: ReceiptData;
  onRemove: (id: string) => void;
}

const convertFileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      // The result is a Data URL (e.g., "data:image/jpeg;base64,...").
      // We only need the part after the comma (the Base64 string).
      const base64String = reader.result?.toString().split(",")[1];
      if (base64String) {
        resolve(base64String);
      } else {
        reject(new Error("Failed to convert file to Base64 string."));
      }
    };

    reader.onerror = (error) => reject(error);

    reader.readAsDataURL(file);
  });
};

/**
 * Handles the upload of image files (receipts), converts them to Base64,
 * sends them to Gemini for structured data extraction, and updates the state.
 */
const handleImageUploadAndConvert = async (
  files: File[],
  addProcessedReceipt: (receipt: Partial<ReceiptData>) => void, // Passed from store
  setIsProcessing: (loading: boolean) => void // Passed from useState
) => {
  // 1. Start Processing
  setIsProcessing(true);

  const processingPromises = files.map(async (file): Promise<void> => {
    const id = generateUUID();

    // 2. Add 'converting' receipt immediately for UI feedback
    const initialReceipt: ReceiptData = {
      id,
      fileName: file.name,
      file: file,
      status: "converting",
      // Minimal required fields
    } as ReceiptData; // Cast to satisfy interface requirements

    addProcessedReceipt(initialReceipt);

    try {
      const base64Image = await convertFileToBase64(file);
      const mimeType = file.type;

      const extractedData = await extractReceiptData(base64Image, mimeType);

      // 3. Construct the successful final receipt
      const finalReceipt: ReceiptData = {
        ...initialReceipt, // Start with the initial data (id, fileName)
        status: "success",

        supermarket: extractedData.supermarket,
        purchaseDate: extractedData.purchaseDate,
        totalAmount: extractedData.totalAmount,

        items: extractedData.items?.map((item) => ({
          name: item.name,
          category: item.category as FoodCategory,
          quantity: item.quantity || 1,
          price: item.price,
        })),

        // Clear the file object since it's processed
        file: null,
      };

      // 4. Update the state with the successful, structured data
      console.log(`AI Extraction successful for ${file.name}:`, finalReceipt);
      addProcessedReceipt(finalReceipt);
    } catch (error) {
      console.error(`AI Extraction failed for ${file.name}:`, error);

      // 5. Update state with an error status
      addProcessedReceipt({
        ...initialReceipt,
        status: "error",
        errorMessage: "AI Extraction Failed or Missing Data",
      });
    }
  });

  await Promise.all(processingPromises);

  // 6. End Processing
  setIsProcessing(false);
};

const App: React.FC = () => {
  // --- Local State ---
  // Local state for the current active view
  const [activeStep, setActiveStep] = useState<AppStep>("upload");
  // Local state for the analysis panel content
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Note: isProcessing state is now less critical as individual receipt status is used
  // const [isProcessing, setIsProcessing] = useState(false);

  // --- Puter Store Integration ---
  const {
    init,
    auth: { signIn, signOut, isAuthenticated, user },
    isLoading,
    triggerAnalysis, // Kicks off the full Puter AI pipeline
    addReceipt, // Adds the receipt object to the store's state
    generatePuterAIInsight, // Gets aggregated text insights from Puter AI
    receipts: puterReceipts, // The receipts array managed by the store
    // NOTE: You would need to implement and expose deleteReceipt in puter.ts later
    // deleteReceipt
    addProcessedReceipt,
    deleteReceipt,
  } = usePuterStore();

  // Initialize Puter SDK on component mount
  useEffect(() => {
    init();
    // Since init is asynchronous (calls checkAuthStatus), we wait for state updates.
  }, [init]);

  // --- Derived State & Memoization ---

  // The app's main receipt data is the store's data
  const receipts = puterReceipts;

  // Check if any receipt has successfully completed processing
  const hasProcessedData = receipts.some((r) => r.status === "success");

  // Aggregate stats based on successfully processed data
  const stats = useMemo(
    () => aggregateData(receipts.filter((r) => r.status === "success")),
    [receipts]
  );

  /**
   * Puter AI Upload Handler
   * Replaces local file reading/AI calling with the Puter Store pipeline.
   */
  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // Reset input to allow re-uploading the same file
    event.target.value = "";

    const filesArray = Array.from(files) as File[];

    try {
      // 1. Process each uploaded file
      for (const file of filesArray) {
        // 2. Generate a unique ID
        const receiptId = generateUUID();

        // 3. Add the temporary receipt entry to the Puter Store
        // This sets the status to "pending" and holds the 'file' object.
        addReceipt({
          id: receiptId,
          fileName: file.name,
          supermarket: "Pending",
          purchaseDate: new Date().toISOString(),
          totalAmount: 0, // Placeholder
          items: [],
          file: file, // CRUCIAL: Pass the actual File object
        });
        console.log(
          `Queued file ${file.name} for Puter analysis with ID ${receiptId}`
        );

        // 4. Trigger the asynchronous Puter AI pipeline for this specific receipt
        // This runs the upload, conversion, JSON extraction, and KV storage.
        triggerAnalysis(receiptId);
      }
    } catch (error) {
      console.error("Error queuing file for Puter analysis:", error);
    }
  };

  const [isProcessing, setIsProcessing] = useState(false);

  // Inside MyComponent...

  const handleFileUploadNew = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []) as File[];
    if (files.length === 0) {
      event.target.value = "";
      return;
    }

    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    // const csvFiles = files.filter(file => file.type.endsWith('csv') || file.name.endsWith('.csv'));

    // ... (unsupported files check)

    // A. Handle Image Uploads for AI Conversion
    if (imageFiles.length > 0) {
      // Pass the required state functions here!
      handleImageUploadAndConvert(
        imageFiles,
        addProcessedReceipt,
        setIsProcessing
      );
    }

    // B. Handle CSV Uploads (if still needed)
    // if (csvFiles.length > 0) {
    //     // Assuming handleCsvUpload is defined similarly or just uses addProcessedReceipt
    //     // handleCsvUpload(csvFiles, addProcessedReceipt, setIsProcessing);
    // }

    event.target.value = "";
  };

  /**
   * Handler for processing uploaded CSV files.
   * This path is kept separate as it bypasses the Puter FS and AI for extraction.
   */
  const handleCsvFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const csvFiles = Array.from(files) as File[];

    if (csvFiles.length > 0) {
      handleCsvUpload(csvFiles);
    }
    event.target.value = "";
  };

  const handleCsvUpload = async (files: File[]) => {
    // setIsProcessing(true);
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
              // This is the correct integration of the utility function:
              const newReceipts = processCsvData(csvText, file.name);

              // Add processed CSV data directly to the Puter Store (as 'success' status)
              newReceipts.forEach((r) => {
                addProcessedReceipt(r); // Add the structured entry directly
              });
            } catch (error) {
              console.error(`CSV parsing failed for ${file.name}:`, error);
              // You could add an error receipt entry to the store here if needed
            }
            resolve();
          };

          reader.readAsText(file);
        })
    );
    await Promise.all(processingPromises);
    // setIsProcessing(false);
  };

  //ToDO: Implement deleteReceipt in puter.ts and uncomment below
  const removeReceipt = (id: string) => {
    console.log(`Request to remove receipt with ID: ${id}`);
    // 1. Call the store's action with the ID.
    deleteReceipt(id);
    setAiInsight(null);
  };
  // --- AI Insight Fetching ---
  // This function fetches AI insights using the Puter Store's AI function.
  // It now sends raw JSON data
  const fetchAIInsights = async () => {
    if (!hasProcessedData || isAiLoading) return;
    setIsAiLoading(true);
    setAiInsight(null); // Clear previous insight

    try {
      // 1. Filter for successfully processed receipts that came from image analysis
      const successfulReceipts = receipts.filter((r) => r.status === "success");

      // 2. Map and collect the essential raw data for AI analysis
      // We only send the information the AI needs: the items, dates, and supermarkets.
      const rawAnalysisData = successfulReceipts.map((r) => ({
        id: r.id,
        purchaseDate: r.purchaseDate,
        supermarket: r.supermarket,
        totalAmount: r.totalAmount,
        // Filter out receipts without items just in case
        items: r.items?.map((item) => ({
          name: item.name,
          category: item.category,
          price: item.price,
          quantity: item.quantity,
        })),
      }));

      // 3. Convert the raw data array into a JSON string
      // This is the data input for the AI, replacing the simple summary string.
      const rawDataJsonString = JSON.stringify(rawAnalysisData, null, 2);

      // 4. Call the Puter Store action for generating text insights
      // The store function (generatePuterAIInsight) must now handle a larger JSON string
      // and include a prompt that tells the AI *how* to analyze this data.
      console.log("Sending raw data to Puter AI:", rawDataJsonString);
      const insight = await generatePuterAIInsight(rawDataJsonString);

      setAiInsight(insight);
    } catch (err) {
      console.error("Puter AI Insight Error:", err);
      setAiInsight(
        "An error occurred while fetching Puter AI insights from raw data."
      );
    } finally {
      setIsAiLoading(false);
    }
  };
  // --- Effects ---

  useEffect(() => {
    // Automatically fetch insights when the user navigates to an AI step
    if (
      (activeStep === "ai-insight" || activeStep === "puter-ai-insight") &&
      !aiInsight &&
      !isAiLoading
    ) {
      fetchAIInsights();
    }

    // Reset AI insight when switching away from AI steps
    if (
      activeStep !== "ai-insight" &&
      activeStep !== "puter-ai-insight" &&
      aiInsight
    ) {
      setAiInsight(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStep, hasProcessedData]); // Only re-run when step or data readiness changes

  // --- Render ---

  return (
    <div className="flex min-h-screen print:block print:min-h-0 print:p-0 print:m-0">
      {/* Sidebar - Always visible for branding/auth status */}
      <aside className="w-72 bg-slate-900 text-white flex flex-col no-print fixed h-full z-10 print:hidden">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Recipept</h1>
        </div>

        {/* AUTH STATUS DISPLAY (NEW) */}
        <div className="p-4 border-b border-slate-800 text-sm">
          {isAuthenticated ? (
            <p className="text-emerald-400 flex items-center gap-2">
              <User className="w-4 h-4" /> Signed in as:
              {user?.username || "User"}
            </p>
          ) : (
            <p className="text-red-400">Authentication Required</p>
          )}
        </div>

        {/* Navigation - Conditionally rendered or disabled */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {/* Conditional rendering of the core navigation */}
          {isAuthenticated ? (
            <>
              <SidebarItem
                icon={<Upload className="w-5 h-5" />}
                label="1. Upload Receipts"
                active={activeStep === "upload"}
                onClick={() => setActiveStep("upload")}
              />
              {/* ... Rest of your SidebarItems ... */}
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
              {/* <SidebarItem
                icon={<BrainCircuit className="w-5 h-5" />}
                label="Test with Puter AI"
                active={activeStep === "puter-ai-insight"}
                disabled={!hasProcessedData}
                onClick={() => setActiveStep("puter-ai-insight")}
              /> */}
            </>
          ) : (
            <p className="p-2 text-slate-500 text-xs">
              Sign in to access tools.
            </p>
          )}
        </nav>

        {/* SIGN OUT BUTTON (NEW) */}
        {isAuthenticated && (
          <button
            onClick={signOut}
            className="w-full text-left p-4 text-sm text-red-400 hover:bg-slate-800 transition-colors border-t border-slate-800"
          >
            Sign Out
          </button>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-72 p-8 transition-all duration-300 print:ml-0 print:p-0">
        {/* CONDITIONAL RENDERING OF MAIN UI */}
        {isLoading ? (
          // 1. Loading State: Checking authentication status
          <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)] text-center">
            <BrainCircuit className="w-16 h-16 text-emerald-600 mb-4 animate-spin" />
            <p className="mt-4 text-slate-500">
              Checking authentication status...
            </p>
          </div>
        ) : !isAuthenticated ? (
          // 2. Unauthenticated State: Show Login Prompt
          <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)] text-center -mt-8">
            <BrainCircuit className="w-16 h-16 text-emerald-600 mb-4" />
            <h2 className="text-3xl font-bold mb-2">Puter Login Required</h2>
            <p className="text-slate-500 mb-6 max-w-md">
              Please sign in to securely upload receipts and use the Puter AI
              analysis features.
            </p>
            <button
              onClick={signIn}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-medium transition-colors shadow-lg shadow-emerald-200"
            >
              Sign In with Puter
            </button>
          </div>
        ) : (
          // 3. Authenticated State: Show the full application UI
          <>
            <header className="flex justify-between items-center mb-8 no-print print:hidden">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 capitalize">
                  {activeStep.replace("-", " ")}
                </h2>
                <p className="text-slate-500">
                  Track and analyze your grocery shopping habits.
                </p>
              </div>
              <div className="flex gap-4 print:hidden">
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

            <div id="print-content-wrapper" className="max-w-6xl mx-auto">
              {activeStep === "upload" && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Image/PDF Upload Section */}
                    <section className="bg-white p-10 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center text-center transition-all hover:border-emerald-300">
                      <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4">
                        <Upload className="w-8 h-8 text-emerald-600" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2">
                        Drop your shopping receipts here
                      </h3>
                      <p className="text-slate-500 mb-6 max-w-sm">
                        We'll automatically extract the data using Puter AI.
                      </p>
                      <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-medium transition-colors shadow-lg shadow-emerald-200">
                        Select Images
                        {/* Note: This input is now functional because it's inside the isAuthenticated block */}
                        <input
                          type="file"
                          multiple
                          accept="image/*, application/pdf"
                          className="hidden"
                          onChange={handleFileUploadNew}
                        />
                      </label>
                      <p className="mt-4 text-xs text-slate-400">
                        Supports JPG, PNG, PDF
                      </p>
                    </section>
                    {/* CSV Upload Section (Manual Data) */}
                    {/* Todo Update Style Later */}
                    <section className="bg-white p-10 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center text-center transition-all hover:border-blue-300">
                      {/* <section className="bg-white p-8 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center text-center transition-all hover:border-blue-300"> */}
                      {/* ... CSV upload content ... */}
                      <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                        <FileText className="w-8 h-8 text-blue-600" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2">
                        Upload Manual Data (CSV)
                      </h3>
                      <p className="text-slate-500 mb-6 max-w-sm">
                        Upload pre-processed grocery data for analysis.
                      </p>

                      <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-medium transition-colors shadow-lg shadow-blue-200">
                        Select CSV Files
                        <input
                          type="file"
                          multiple
                          accept=".csv"
                          className="hidden"
                          onChange={handleCsvFile}
                        />
                      </label>

                      <p className="mt-4 text-xs text-slate-400">
                        File format: Date, Supermarket, Item Name, Category,
                        Quantity, Price.
                      </p>
                    </section>
                  </div>

                  {receipts.length > 0 && (
                    <section>
                      {/* ... Uploaded Receipts List ... */}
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

              {activeStep === "supermarket" && (
                <SupermarketReport stats={stats} />
              )}
              {activeStep === "weekly" && <WeeklyReport stats={stats} />}
              {activeStep === "monthly" && <MonthlyReport stats={stats} />}
              {(activeStep === "ai-insight" ||
                activeStep === "puter-ai-insight") && (
                <AIInsightsPanel
                  insight={aiInsight}
                  isLoading={isAiLoading}
                  onRetry={fetchAIInsights}
                />
              )}
            </div>
          </>
        )}
      </main>

      {/* Print Overlay (kept for completeness) */}
      <div className="hidden print-only fixed inset-0 bg-white p-10">
        {/* ... Print content ... */}
      </div>
    </div>
  );
};

// --- Utility Components (Keep these outside of App component) --- ToDO: Move to separate files later

const SidebarItem: React.FC<SidebarItemProps> = ({
  icon,
  label,
  active,
  disabled,
  onClick,
}) => (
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

const ReceiptCard: React.FC<ReceiptCardProps> = ({ data, onRemove }) => (
  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-3 group relative">
    <button
      onClick={() => onRemove(data.id)}
      className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
    >
      <Trash2 className="w-4 h-4" />
    </button>
    <div className="flex items-center gap-3">
      <div
        className={`p-2 rounded-lg ${
          data.status !== "error" ? "bg-emerald-50" : "bg-red-50"
        }`}
      >
        <FileText
          className={`w-6 h-6 ${
            data.status === "success"
              ? "text-emerald-600"
              : data.status === "error"
              ? "text-red-600"
              : "text-slate-400"
          }`}
        />
      </div>
      <div className="flex-1 overflow-hidden">
        <p className="font-semibold text-slate-800 truncate text-sm">
          {data.fileName}
        </p>
        <p className="text-xs text-slate-400 truncate">
          {data.status === "pending"
            ? "Awaiting processing..."
            : data.status === "uploading"
            ? "Uploading to Puter..."
            : data.status === "converting"
            ? "Converting PDF..."
            : data.status === "analyzing"
            ? "Puter AI Scanning..."
            : data.status === "processing"
            ? "Saving to KV Store..."
            : data.status === "error"
            ? `Error: ${data.errorMessage || "Unknown"}`
            : data.supermarket}
        </p>
      </div>
    </div>
    <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-50">
      <div className="flex items-center gap-1.5">
        {(data.status === "uploading" ||
          data.status === "analyzing" ||
          data.status === "converting" ||
          data.status === "pending" ||
          data.status === "processing") && (
          <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
        )}
        {data.status === "success" && (
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
        )}
        <span
          className={`text-[10px] font-bold uppercase tracking-wider ${
            data.status === "success"
              ? "text-emerald-500"
              : data.status === "error"
              ? "text-red-500"
              : "text-slate-400"
          }`}
        >
          {data.status}
        </span>
      </div>
      {data.status === "success" && data.totalAmount && (
        <span className="text-sm font-bold text-slate-700">
          €{data.totalAmount.toFixed(2)}
        </span>
      )}
    </div>
  </div>
);

export default App;
