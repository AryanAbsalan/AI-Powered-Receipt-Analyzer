
import { GoogleGenAI, Type } from "@google/genai";
import { ReceiptData, FoodCategory } from "./types/types";

// DO NOT initialize GoogleGenAI globally to ensure the latest API key is always used.

const RECEIPT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    supermarket: { type: Type.STRING, description: "Name of the store" },
    purchaseDate: { type: Type.STRING, description: "ISO date of purchase" },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: { 
            type: Type.STRING, 
            description: "One of: Fruits, Vegetables, Meat, Fish, Snacks/Candy, Dairy, Grains, Beverages, Household, Other" 
          },
          quantity: { type: Type.NUMBER },
          price: { type: Type.NUMBER }
        },
        required: ["name", "category", "quantity"]
      }
    },
    totalAmount: { type: Type.NUMBER }
  },
  required: ["supermarket", "purchaseDate", "items"]
};

// Fix: Instantiate GoogleGenAI inside the function and use process.env.API_KEY directly.
export const extractReceiptData = async (base64Image: string, mimeType: string): Promise<Partial<ReceiptData>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: "Extract receipt details. Ensure you categorize items correctly. If items are unclear, use 'Other'." }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: RECEIPT_SCHEMA,
    }
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Failed to parse Gemini response", e);
    throw new Error("OCR extraction failed");
  }
};

// Fix: Instantiate GoogleGenAI inside the function and remove thinkingBudget as it is not strictly required.
export const generateAIInsight = async (summaryData: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-pro-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: `Analyze these grocery shopping patterns and provide nutritional insights. 
    Focus on health, variety, and identify any red flags (excessive snacks, lack of vegetables).
    Provide actionable advice.
    
    Data:
    ${summaryData}
    
    Format the output in clear Markdown sections:
    1. Overall Health Assessment
    2. Identified Strengths
    3. Identified Weaknesses
    4. Key Recommendations`,
    config: {
      // Removed thinkingConfig as per guidelines (let the model decide).
    }
  });

  return response.text || "Could not generate insights.";
};
