import { ReceiptAnalysis, ReceiptData } from "@/types/types";

// Ensure ReceiptData includes the analysis property, or extend it locally if needed
import { create } from "zustand";
import { convertPdfToImage } from "./pdf2img";

declare global {
  interface Window {
    puter: {
      auth: {
        getUser: () => Promise<PuterUser>;
        isSignedIn: () => Promise<boolean>;
        signIn: () => Promise<void>;
        signOut: () => Promise<void>;
      };
      fs: {
        write: (
          path: string,
          data: string | File | Blob
        ) => Promise<File | undefined>;
        read: (path: string) => Promise<Blob>;
        upload: (
          file: File[] | Blob[] | File | Blob,
          path?: string
        ) => Promise<FSItem | undefined>; // Updated to match usage
        delete: (path: string) => Promise<void>;
        readdir: (path: string) => Promise<FSItem[] | undefined>;
      };
      ai: {
        chat: (
          prompt: string | ChatMessage[],
          imageURL?: string | PuterChatOptions,
          testMode?: boolean,
          options?: PuterChatOptions
        ) => Promise<AIResponse | Object>; // Updated return type to match store
        img2txt: (
          image: string | File | Blob,
          testMode?: boolean
        ) => Promise<string>;
      };
      kv: {
        get: (key: string) => Promise<string | null>;
        set: (key: string, value: string) => Promise<boolean>;
        delete: (key: string) => Promise<boolean>;
        list: (
          pattern: string,
          returnValues?: boolean
        ) => Promise<string[] | KVItem[]>; // Updated return type to match store
        flush: () => Promise<boolean>;
      };
    };
  }
}

// --- START: New usePuter Hook ---
// This hook provides direct access to the global window.puter object,
// ensuring the App.tsx component can use puter.fs.upload directly.
export const usePuter = (): typeof window.puter | null => {
  return getPuter();
};
// --- END: New usePuter Hook ---

interface PuterStore {
  isLoading: boolean;
  error: string | null;
  puterReady: boolean;
  auth: {
    user: PuterUser | null;
    isAuthenticated: boolean;
    signIn: () => Promise<void>;
    signOut: () => Promise<void>;
    refreshUser: () => Promise<void>;
    checkAuthStatus: () => Promise<boolean>;
    getUser: () => PuterUser | null;
  };
  fs: {
    write: (
      path: string,
      data: string | File | Blob
    ) => Promise<File | undefined>;
    read: (path: string) => Promise<Blob | undefined>;
    // Updated type for single file upload that returns FSItem
    upload: (
      file: File[] | Blob[] | File | Blob,
      path?: string
    ) => Promise<FSItem | undefined>;
    delete: (path: string) => Promise<void>;
    readDir: (path: string) => Promise<FSItem[] | undefined>;
  };
  ai: {
    chat: (
      prompt: string | ChatMessage[],
      imageURL?: string | PuterChatOptions,
      testMode?: boolean,
      options?: PuterChatOptions
    ) => Promise<AIResponse | undefined>;
    feedback: (
      path: string,
      message: string
    ) => Promise<AIResponse | undefined>;
    img2txt: (
      image: string | File | Blob,
      testMode?: boolean
    ) => Promise<string | undefined>;
  };
  kv: {
    get: (key: string) => Promise<string | null | undefined>;
    set: (key: string, value: string) => Promise<boolean | undefined>;
    delete: (key: string) => Promise<boolean | undefined>;
    list: (
      pattern: string,
      returnValues?: boolean
    ) => Promise<string[] | KVItem[] | undefined>;
    flush: () => Promise<boolean | undefined>;
  };
  receipts: ReceiptData[];
  addReceipt: (receipt: Omit<ReceiptData, "status"> & { file: File }) => void;
  addProcessedReceipt: (receipt: ReceiptData) => void;
  deleteReceipt: (id: string) => void;
  updateReceiptStatus: (
    id: string,
    status: ReceiptData["status"],
    errorMessage?: string
  ) => void;
  setReceiptAnalysis: (id: string, analysis: ReceiptAnalysis) => void;
  processReceipt: (receipt: ReceiptData) => Promise<void>;
  triggerAnalysis: (receiptId: string) => void;
  generatePuterAIInsight: (summaryData: string) => Promise<string>;
  generatePuterAIInsightJSON: (
    receiptId: string
  ) => Promise<ReceiptAnalysis | null>;
  init: () => void;
  clearError: () => void;
}

const getPuter = (): typeof window.puter | null =>
  typeof window !== "undefined" && window.puter ? window.puter : null;

export const usePuterStore = create<PuterStore>((set, get) => {
  const setError = (msg: string) => {
    set({
      error: msg,
      isLoading: false,
      // ... (auth methods remain the same)
    });
  };

  const checkAuthStatus = async (): Promise<boolean> => {
    // ... (implementation remains the same)
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return false;
    }

    set({ isLoading: true, error: null });

    try {
      const isSignedIn = await puter.auth.isSignedIn();
      if (isSignedIn) {
        const user = await puter.auth.getUser();
        set({
          auth: {
            user,
            isAuthenticated: true,
            signIn: get().auth.signIn,
            signOut: get().auth.signOut,
            refreshUser: get().auth.refreshUser,
            checkAuthStatus: get().auth.checkAuthStatus,
            getUser: () => user,
          },
          isLoading: false,
          puterReady: true,
        });
        return true;
      } else {
        set({
          auth: {
            user: null,
            isAuthenticated: false,
            signIn: get().auth.signIn,
            signOut: get().auth.signOut,
            refreshUser: get().auth.refreshUser,
            checkAuthStatus: get().auth.checkAuthStatus,
            getUser: () => null,
          },
          isLoading: false,
          puterReady: false,
        });
        return false;
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to check auth status";
      setError(msg);
      return false;
    }
  };

  const signIn = async (): Promise<void> => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }

    set({ isLoading: true, error: null });

    try {
      await puter.auth.signIn();
      await checkAuthStatus();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign in failed";
      setError(msg);
    }
  };

  const signOut = async (): Promise<void> => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }

    set({ isLoading: true, error: null });

    try {
      await puter.auth.signOut();
      set({
        auth: {
          user: null,
          isAuthenticated: false,
          signIn: get().auth.signIn,
          signOut: get().auth.signOut,
          refreshUser: get().auth.refreshUser,
          checkAuthStatus: get().auth.checkAuthStatus,
          getUser: () => null,
        },
        isLoading: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign out failed";
      setError(msg);
    }
  };

  const refreshUser = async (): Promise<void> => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }

    set({ isLoading: true, error: null });

    try {
      const user = await puter.auth.getUser();
      set({
        auth: {
          user,
          isAuthenticated: true,
          signIn: get().auth.signIn,
          signOut: get().auth.signOut,
          refreshUser: get().auth.refreshUser,
          checkAuthStatus: get().auth.checkAuthStatus,
          getUser: () => user,
        },
        isLoading: false,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to refresh user";
      setError(msg);
    }
  };

  const init = (): void => {
    const puter = getPuter();

    // Immediately check if the SDK is available
    if (puter) {
      // CORRECT IMPLEMENTATION:
      // If the SDK is present, run the full authentication check.
      // The checkAuthStatus function (which we updated in Step 1)
      // will asynchronously determine if the user is signed in
      // and set puterReady = true ONLY if isAuthenticated = true.
      get().auth.checkAuthStatus();
      return;
    }

    // If the SDK is not available right away, assume failure for a clean state.
    setError("Puter.js not found. SDK failed to load.");
  };

  const write = async (path: string, data: string | File | Blob) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.fs.write(path, data);
  };

  const readDir = async (path: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.fs.readdir(path);
  };

  const readFile = async (path: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.fs.read(path);
  };

  // NOTE: Changed upload signature to match new Puter FS API (single file and optional path)
  const upload = async (file: File[] | Blob[] | File | Blob, path?: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }

    // Puter's client upload expects a single file or Blob. If an array is passed, upload the first item.
    const fileToUpload = Array.isArray(file) ? file[0] : file;

    // Use puter.fs.write if a specific path is provided, or puter.fs.upload otherwise.
    if (path) {
      // Use write if a specific path is mandated by the caller
      const result = await puter.fs.write(path, fileToUpload);
      // The FSItem type is assumed here, but Puter.js returns File for write.
      // We'll simulate the FSItem structure needed by the caller if 'write' is used.
      return result ? ({ path: path } as FSItem) : undefined;
    }

    // Original upload function call
    return puter.fs.upload([fileToUpload]);
  };

  const deleteFile = async (path: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.fs.delete(path);
  };

  const chat = async (
    prompt: string | ChatMessage[],
    imageURL?: string | PuterChatOptions,
    testMode?: boolean,
    options?: PuterChatOptions
  ) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    // Return the response as AIResponse | undefined
    return puter.ai.chat(prompt, imageURL, testMode, options) as Promise<
      AIResponse | undefined
    >;
  };

  const feedback = async (path: string, message: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }

    return puter.ai.chat(
      [
        {
          role: "user",
          content: [
            {
              type: "file",
              puter_path: path,
            },
            {
              type: "text",
              text: message,
            },
          ],
        },
      ],
      { model: "claude-sonnet-4" }
    ) as Promise<AIResponse | undefined>;
  };

  const img2txt = async (image: string | File | Blob, testMode?: boolean) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.ai.img2txt(image, testMode);
  };

  const getKV = async (key: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.kv.get(key);
  };

  const setKV = async (key: string, value: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.kv.set(key, value);
  };

  const deleteKV = async (key: string) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.kv.delete(key);
  };

  const listKV = async (pattern: string, returnValues?: boolean) => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    if (returnValues === undefined) {
      returnValues = false;
    }
    return puter.kv.list(pattern, returnValues);
  };

  const flushKV = async () => {
    const puter = getPuter();
    if (!puter) {
      setError("Puter.js not available");
      return;
    }
    return puter.kv.flush();
  };

  const updateReceipt = (id: string, updates: Partial<ReceiptData>) => {
    set((state) => ({
      receipts: state.receipts.map((r) =>
        r.id === id ? { ...r, ...updates } : r
      ),
    }));
  };

  // The core receipt processing function, now explicitly defined in the store.
  const processReceiptAction = async (receipt: ReceiptData) => {
    console.log("Processing receipt: Upload the original file", receipt.id);
    const store = get();
    const puter = getPuter(); // Use getPuter() to access the raw FS/AI functions

    if (!puter) {
      return updateReceipt(receipt.id, {
        status: "error",
        errorMessage: "Puter.js is not initialized.",
      });
    }

    // Safety check: Assert the presence of the File object passed from the caller.
    const fileToUpload = (receipt as any).file as File;
    let originalPath: string | undefined;
    let imagePath: string | undefined;

    if (!fileToUpload) {
      return updateReceipt(receipt.id, {
        status: "error",
        errorMessage:
          "Original file object missing from receipt data. Processing stopped.",
      });
    }

    try {
      // --- Step 1: Upload the original file ---
      updateReceipt(receipt.id, {
        status: "uploading",
        errorMessage: undefined,
      });

      // Use the raw puter.fs.upload or write if you need path control, or your store's wrapper.
      // Since the store's upload wrapper is defined to handle arrays/single file, we use it.
      const uploadedFileResult = await store.fs.upload(
        fileToUpload,
        `/receipts/${receipt.id}/${fileToUpload.name}`
      );

      originalPath = uploadedFileResult?.path;
      if (!originalPath) {
        throw new Error("Puter upload failed: No path returned.");
      }
      updateReceipt(receipt.id, { filePath: originalPath });

      // --- Step 2: Convert to image and upload (if PDF) ---
      imagePath = originalPath; // Default to original path (if it's already an image)

      if (fileToUpload.type === "application/pdf") {
        updateReceipt(receipt.id, { status: "converting" });

        const imageFileResult = await convertPdfToImage(fileToUpload);
        if (!imageFileResult.file) {
          throw new Error(imageFileResult.error || "PDF conversion failed.");
        }

        // Upload the image version (for AI vision)
        const uploadedImage = await store.fs.upload(
          imageFileResult.file,
          `/receipts/${receipt.id}/converted.png`
        );
        imagePath = uploadedImage?.path;

        if (!imagePath) {
          throw new Error("Failed to upload converted image.");
        }
      }
      updateReceipt(receipt.id, { imagePath: imagePath });

      // --- Step 3: Analyze using Puter AI (Generate JSON) ---
      updateReceipt(receipt.id, { status: "analyzing" });

      // Use the new JSON extraction function
      const analysisResult = await get().generatePuterAIInsightJSON(receipt.id);

      if (!analysisResult) {
        throw new Error("AI failed to return valid JSON analysis.");
      }

      // For logging the JSON result to the console, as requested by the user's initial goal
      console.log(
        `AI Result for ${receipt.fileName}:`,
        JSON.stringify(analysisResult, null, 2)
      );

      // --- Step 4: Prepare and Store final data in KV ---
      updateReceipt(receipt.id, { status: "processing" });

      const uuid = receipt.id;
      const dataToStore = {
        id: uuid,
        fileName: receipt.fileName,
        filePath: originalPath,
        imagePath: imagePath,
        analysis: analysisResult,
        supermarket: analysisResult.supermarket,
        purchaseDate: analysisResult.purchaseDate,
        totalAmount: analysisResult.totalAmount,
        items: analysisResult.extractedItems,
        // Exclude the transient 'file' property from the final KV storage
      };

      await store.kv.set(`receipt:${uuid}`, JSON.stringify(dataToStore));

      // --- Step 5: Update state with success status and extracted data ---
      updateReceipt(receipt.id, {
        ...dataToStore,
        status: "success",
        errorMessage: undefined,
      });
    } catch (error) {
      // --- Error Handling ---
      const msg =
        error instanceof Error
          ? error.message
          : "An unknown processing error occurred.";

      updateReceipt(receipt.id, {
        status: "error",
        errorMessage: msg,
        filePath: originalPath,
        imagePath: imagePath,
      });
      console.error(`Error processing receipt ${receipt.id}:`, error);
    } finally {
      // Remove the temporary File object from the state after processing (success or failure)
      updateReceipt(receipt.id, { file: undefined } as any);
    }
  };

  // ... (generatePuterAIInsight and generatePuterAIInsightJSON implementations remain the same)
  const generatePuterAIInsight = async (
    summaryData: string
  ): Promise<string> => {
    // ... (implementation remains the same)
    const store = get();
    const { ai } = store;

    const prompt: ChatMessage[] = [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Analyze these grocery shopping patterns and provide nutritional insights. 
                      Focus on health, variety, and identify any red flags (excessive snacks, lack of vegetables).
                      Provide actionable advice.

                      Data:
                      ${summaryData}

                      Format the output in clear Markdown sections:
                      1. Overall Health Assessment
                      2. Identified Strengths
                      3. Identified Weaknesses
                      4. Key Recommendations`,
          },
        ],
      },
    ];

    try {
      const response = await ai.chat(prompt, { model: "claude-sonnet-4" });

      if (!response || !response.message || !response.message.content) {
        throw new Error("AI returned an empty response.");
      }

      const insightText =
        typeof response.message.content === "string"
          ? response.message.content
          : response.message.content[0].text;

      return insightText;
    } catch (error) {
      console.error("Puter AI Insight Generation Failed:", error);
      return "Failed to generate nutritional insights using Puter AI.";
    }
  };

  const generatePuterAIInsightJSON = async (
    receiptId: string
  ): Promise<ReceiptAnalysis | null> => {
    console.log("Generating Puter AI JSON Insight for receipt:", receiptId);
    const store = get();
    const { ai } = store;

    const receipt = store.receipts.find((r) => r.id === receiptId);
    if (!receipt || !receipt.imagePath) {
      console.error(
        `Receipt not found or image path missing for ID: ${receiptId}`
      );
      return null;
    }

    const imagePath = receipt.imagePath;

    const prompt: ChatMessage[] = [
      {
        role: "user",
        content: [
          {
            type: "file",
            puter_path: imagePath, // Pass the file path to the AI
          },
          {
            type: "text",
            text: `Analyze the uploaded image/document of a retail receipt. 
                      Extract the following structured data. Ensure your entire response is a single valid JSON object 
                      that strictly adheres to the provided JSON structure. DO NOT include any explanatory text, markdown outside of the JSON block, or notes.
                      
                      JSON Structure:
                      {
                        "supermarket": "string",
                        "purchaseDate": "string (YYYY-MM-DD format, estimate if ambiguous)",
                        "totalAmount": "number",
                        "extractedItems": [
                          {
                            "name": "string",
                            "quantity": "number",
                            "price": "number"
                          }
                        ]
                      }`,
          },
        ],
      },
    ];

    try {
      const response = await ai.chat(prompt, { model: "claude-sonnet-4" });

      if (!response || !response.message || !response.message.content) {
        throw new Error("AI returned an empty response.");
      }

      const insightText =
        typeof response.message.content === "string"
          ? response.message.content
          : response.message.content[0].text;

      const analysisResult: ReceiptAnalysis = JSON.parse(insightText);

      return analysisResult;
    } catch (error) {
      console.error("Puter AI Receipt Analysis Failed:", error);
      updateReceipt(receiptId, {
        status: "error",
        errorMessage: "AI analysis failed or returned invalid JSON.",
      });
      return null;
    }
  };

  return {
    isLoading: true,
    error: null,
    puterReady: false,
    auth: {
      user: null,
      isAuthenticated: false,
      signIn,
      signOut,
      refreshUser,
      checkAuthStatus,
      getUser: () => get().auth.user,
    },
    fs: {
      write: (path: string, data: string | File | Blob) => write(path, data),
      read: (path: string) => readFile(path),
      readDir: (path: string) => readDir(path),
      upload: (file: File[] | Blob[] | File | Blob, path?: string) =>
        upload(file, path), // Exposed the wrapper
      delete: (path: string) => deleteFile(path),
    },
    ai: {
      chat: (
        prompt: string | ChatMessage[],
        imageURL?: string | PuterChatOptions,
        testMode?: boolean,
        options?: PuterChatOptions
      ) => chat(prompt, imageURL, testMode, options),
      feedback: (path: string, message: string) => feedback(path, message),
      img2txt: (image: string | File | Blob, testMode?: boolean) =>
        img2txt(image, testMode),
    },
    kv: {
      get: (key: string) => getKV(key),
      set: (key: string, value: string) => setKV(key, value),
      delete: (key: string) => deleteKV(key),
      list: (pattern: string, returnValues?: boolean) =>
        listKV(pattern, returnValues),
      flush: () => flushKV(),
    },
    receipts: [],
    addReceipt: (receipt: Omit<ReceiptData, "status"> & { file: File }) => {
      set((state) => ({
        // Store the entire object, including 'file', temporarily.
        receipts: [
          ...state.receipts,
          { ...receipt, status: "pending" } as ReceiptData,
        ],
      }));
    },
    addProcessedReceipt: (receipt: ReceiptData) => {
      set((state) => {
        // Check if the receipt ID already exists in the state
        const existingIndex = state.receipts.findIndex(
          (r) => r.id === receipt.id
        );

        if (existingIndex !== -1) {
          // Receipt EXISTS: Perform an update using the existing logic (map and merge)
          return {
            receipts: state.receipts.map((r, index) =>
              index === existingIndex ? { ...r, ...receipt } : r
            ),
          };
        } else {
          // Receipt is NEW: Add it to the array
          return {
            receipts: [...state.receipts, receipt],
          };
        }
      });
    },
    deleteReceipt: (id: string) =>
      set((state) => ({
        receipts: state.receipts.filter((r) => r.id !== id), // Filters out the receipt with the matching ID
      })),
    updateReceiptStatus: (
      id: string,
      status: ReceiptData["status"],
      errorMessage?: string
    ) => {
      updateReceipt(id, { status, errorMessage });
    },
    setReceiptAnalysis: (id: string, analysis: ReceiptAnalysis) => {
      updateReceipt(id, { analysis });
    },
    // Exported function for use in the main component
    processReceipt: processReceiptAction,
    // Exported function to kick off processing
    triggerAnalysis: (receiptId: string) => {
      const receipt = get().receipts.find((r) => r.id === receiptId);
      if (receipt) {
        console.log("Triggering analysis for receipt:", receiptId);
        processReceiptAction(receipt);
      }
    },
    generatePuterAIInsight,
    generatePuterAIInsightJSON,
    init,
    clearError: () => set({ error: null }),
  };
});
