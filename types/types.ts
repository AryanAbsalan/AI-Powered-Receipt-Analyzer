export enum FoodCategory {
  FRUITS = 'Fruits',
  VEGETABLES = 'Vegetables',
  MEAT = 'Meat',
  FISH = 'Fish',
  SNACKS_CANDY = 'Snacks/Candy',
  DAIRY = 'Dairy',
  GRAINS = 'Grains',
  BEVERAGES = 'Beverages',
  HOUSEHOLD = 'Household',
  OTHER = 'Other'
}

export interface ReceiptItem {
  name: string;
  category: string; // Simplified for AI extraction
  quantity: number;
  price: number;
}

// Expected structured output from the Puter AI model
export interface ReceiptAnalysis {
  supermarket: string;
  purchaseDate: string; // YYYY-MM-DD
  totalAmount: number;
  extractedItems: ReceiptItem[];
  healthScore: number; // 0-100 based on purchase mix
  summary: string; // A brief summary of the contents
  recommendations: string[]; // Actionable tips
}

export interface ReceiptData {
  id: string;
  fileName: string;
  // Optional fields produced by CSV / AI extraction
  file?: File | null;
  supermarket?: string;
  purchaseDate?: string; // ISO string
  items?: ReceiptItem[];
  totalAmount?: number;
  // File/storage paths (optional)
  filePath?: string; // Puter FS path for the original file (PDF/Image)
  imagePath?: string; // Puter FS path for the image version (for display)
  // Status values used across the app
  status: 'pending' | 'uploading' | 'converting' | 'analyzing' | 'processing' | 'success' | 'error';
  errorMessage?: string;
  // Optional AI analysis payload
  analysis?: ReceiptAnalysis;
}

export interface AggregatedStats {
  supermarketCounts: Record<string, number>;
  weeklyData: Record<string, {
    totalItems: number;
    categories: Record<FoodCategory, number>;
    totalSpent: number;
  }>;
  monthlyData: Record<string, {
    totalItems: number;
    categories: Record<FoodCategory, number>;
    totalSpent: number;
    healthScore: number; // 0-100
  }>;
}

export type AppStep = 'upload' | 'supermarket' | 'weekly' | 'monthly' | 'ai-insight' | 'puter-ai-insight';




// Expected structured output from Puter AI
export interface ReceiptAnalysis {
  supermarket: string;
  purchaseDate: string; // YYYY-MM-DD
  totalAmount: number;
  extractedItems: ReceiptItem[];
  // AI-generated insight fields
  healthScore: number; // 0-100 based on purchase mix
  summary: string; // A brief summary of the contents
  recommendations: string[]; // Actionable tips
}
