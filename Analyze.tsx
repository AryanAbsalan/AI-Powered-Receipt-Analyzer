import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePuterStore } from "./lib/puter";
import Navbar from "./components/Navbar";
import FileUploader from "./components/FileUploader";
import { generateUUID } from "./utils/utils";
import { prepareInstructions } from "./constants";
import type { ReceiptAnalysis } from "./types/types";

const Analyze = () => {
    // We only need the Puter API wrappers for the steps we perform here (FS, AI, KV).
    // Note: If you fully delegate to the store's `processReceipt`, you only need `addReceipt` and `triggerAnalysis`.
    const { fs, ai, kv } = usePuterStore((state) => ({
        fs: state.fs,
        ai: state.ai,
        kv: state.kv,
        // triggerAnalysis: state.triggerAnalysis, // Removed since we're doing the logic here
    }));
    
    const navigate = useNavigate();
    const [isProcessing, setIsProcessing] = useState(false);
    const [statusText, setStatusText] = useState("");
    const [file, setFile] = useState<File | null>(null);

    const handleFileSelect = (file: File | null) => {
        setFile(file);
    };

    const handleAnalyze = async (file: File) => {
        setIsProcessing(true);
        setStatusText("Starting analysis process...");

        const receiptId = generateUUID();
        
        try {
            // A. Upload the original image file (No PDF conversion needed)
            setStatusText("1/3: Uploading the receipt image...");
            const uploadedFile = await fs.upload([file]);
            if (!uploadedFile?.path) throw new Error("Failed to upload image file.");

            const imagePath = uploadedFile.path; // Image path is the same as the file path

            // B. Analyze
            setStatusText("2/3: Analyzing receipt with Puter AI...");
            const instructions = prepareInstructions({ fileName: file.name });
            
            // NOTE: Using `ai.feedback` here. The imagePath is already confirmed to be the file path.
            const feedback = await ai.feedback(
                imagePath,
                instructions
            );
            
            if (!feedback) throw new Error("AI failed to return feedback.");

            const feedbackText =
                typeof feedback.message.content === "string"
                    ? feedback.message.content
                    : feedback.message.content[0].text;
                    
            const analysisResult: ReceiptAnalysis = JSON.parse(feedbackText); // Cast to ReceiptAnalysis type

            // C. Store result in KV
            const data = {
                id: receiptId,
                fileName: file.name,
                filePath: uploadedFile.path,
                imagePath: imagePath,
                analysis: analysisResult,
            };

            setStatusText("3/3: Saving analysis to Puter KV...");
            await kv.set(`receipt:${receiptId}`, JSON.stringify(data));
            
            setStatusText("Analysis complete, redirecting...");
            navigate(`/receipt/${receiptId}`); // Navigate to a new results page
            
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Unknown error during analysis.";
            setStatusText(`Error: ${msg}`);
            console.error("Analysis Error:", error);
        } finally {
            setIsProcessing(false);
        }
    };


    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!file) {
            setStatusText("Please select a receipt file.");
            return;
        }

        handleAnalyze(file);
    };

    return (
        <main className="bg-[url('/images/bg-main.svg')] bg-cover">
            <Navbar />

            <section className="main-section">
                <div className="page-heading py-16">
                    <h1>Smart Grocery Analysis</h1>
                    {isProcessing ? (
                        <>
                            <h2>{statusText}</h2>
                            <img src="/images/receipt-scan.gif" className="w-full" />
                        </>
                    ) : (
                        // Updated message to reflect only image acceptance
                        <h2>Upload your receipt image for detailed nutritional and financial insights.</h2> 
                    )}
                    {!isProcessing && (
                        <form
                            id="upload-form"
                            onSubmit={handleSubmit}
                            className="flex flex-col gap-4 mt-8 max-w-lg mx-auto"
                        >
                            <div className="form-div">
                                <label htmlFor="uploader">Upload Receipt</label>
                                <FileUploader 
                                    onFileSelect={handleFileSelect} 
                                    // NOTE: Removed accept prop here, as FileUploader handles it internally
                                />
                                {/* Updated helper text to reflect only image acceptance */}
                                <p className="text-xs text-slate-500 mt-1">Accepted formats: JPG, PNG</p>
                            </div>

                            <button className="primary-button" type="submit" disabled={!file}>
                                Analyze Receipt
                            </button>
                        </form>
                    )}
                </div>
            </section>
        </main>
    );
};
export default Analyze;