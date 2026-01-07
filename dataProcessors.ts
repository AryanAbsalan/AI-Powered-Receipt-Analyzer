// dataProcessors.ts

import {
  ReceiptData,
  ReceiptItem,
  FoodCategory,
  AggregatedStats,
} from "./types/types"; // Assuming types.ts defines these

// --- 1. CSV Processing Utility ---

/**
 * Parses raw CSV text into an array of ReceiptData objects.
 * Assumes a CSV format (header row ignored) where data columns are:
 * Date,Supermarket,Item Name,Category,Quantity,Price
 * * @param csvText The raw string content of the CSV file.
 * @param fileName The name of the file being processed.
 * @returns An array of successfully parsed ReceiptData objects.
 */
export const processCsvData = (
  csvText: string,
  fileName: string
): ReceiptData[] => {
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) {
    // Return an empty array or throw an error depending on desired strictness
    throw new Error("CSV file is empty or only contains headers.");
  } // Skip header row and process data rows

  const dataLines = lines.slice(1); // Group items by Date and Supermarket to form a single "Receipt"
  const groupedReceipts: Record<string, ReceiptData> = {};

  for (const line of dataLines) {
    // Simple split by comma. NOTE: For production, consider a robust library.
    const [
      dateStr,
      supermarketName,
      itemName,
      categoryStr,
      quantityStr,
      priceStr,
    ] = line.split(",").map((s) => s.trim()); // Basic validation and type conversion

    const quantity = parseInt(quantityStr, 10);
    const price = parseFloat(priceStr);
    const category = categoryStr as FoodCategory;
    if (isNaN(quantity) || isNaN(price) || !itemName || !supermarketName) {
      console.warn(`Skipping line due to invalid data: ${line}`);
      continue;
    } // Check if the category is one of the valid enum values

    if (!Object.values(FoodCategory).includes(category)) {
      // Use the 'OTHER' category if the provided one is invalid
      const defaultCategory = FoodCategory.OTHER;
      console.warn(
        `Invalid category "${categoryStr}" found. Assigning to ${defaultCategory}.`
      );
    } // Key: Date + Supermarket. This assumes one shopping trip per day per store.

    const receiptKey = `${dateStr.split("T")[0]}_${supermarketName}`;
    const itemTotal = quantity * price;

    const newItem: ReceiptItem = {
      name: itemName,
      category: category,
      quantity: quantity,
      price: price,
    };

    if (!groupedReceipts[receiptKey]) {
      // Initialize new receipt
      groupedReceipts[receiptKey] = {
        id: Math.random().toString(36).substr(2, 9),
        fileName: fileName,
        supermarket: supermarketName, // Ensure purchaseDate is a valid ISO string
        purchaseDate: new Date(dateStr).toISOString(),
        items: [newItem],
        totalAmount: itemTotal,
        status: "success",
      };
    } else {
      // Add item to existing receipt
      groupedReceipts[receiptKey].items.push(newItem);
      groupedReceipts[receiptKey].totalAmount =
        (groupedReceipts[receiptKey].totalAmount || 0) + itemTotal;
    }
  }

  return Object.values(groupedReceipts);
};

// --- 2. Data Aggregation Function ---

// Helper function to get the ISO Week Year (YYYY-W##)
const getWeekKey = (date: Date): string => {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
};

// Helper function to get the ISO Month Year (YYYY-MM)
const getMonthKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

// Defines categories considered "healthy" for score calculation
const HEALTHY_CATEGORIES = [
  FoodCategory.FRUITS,
  FoodCategory.VEGETABLES,
  FoodCategory.DAIRY,
  FoodCategory.GRAINS,
];

// --- 3. Summary String for AI Analysis ---

/**
 * Aggregates all receipts into summary statistics.
 */
export const aggregateData = (receipts: ReceiptData[]): AggregatedStats => {
  // Placeholder implementation for aggregation logic
  const stats: AggregatedStats = {
    supermarketCounts: {},
    weeklyData: {},
    monthlyData: {},
  };
  
  const successfulReceipts = receipts.filter(r => r.status === 'success');
  
  for (const receipt of successfulReceipts) {
    // 1. Supermarket Count
    stats.supermarketCounts[receipt.supermarket] = (stats.supermarketCounts[receipt.supermarket] || 0) + 1;
    
    // 2. Weekly/Monthly Data (Simplified date logic)
    const date = new Date(receipt.purchaseDate);
    const weekKey = `${date.getFullYear()}-${Math.ceil((date.getTime() - new Date(date.getFullYear(), 0, 1).getTime()) / (1000 * 60 * 60 * 24 * 7))}`;
    const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
    
    // Initialize keys if they don't exist
    stats.weeklyData[weekKey] = stats.weeklyData[weekKey] || { totalItems: 0, categories: {} as Record<FoodCategory, number>, totalSpent: 0 };
    stats.monthlyData[monthKey] = stats.monthlyData[monthKey] || { totalItems: 0, categories: {} as Record<FoodCategory, number>, totalSpent: 0, healthScore: 0 };

    let totalSpent = 0;
    let categoryCounts: Record<FoodCategory, number> = {} as Record<FoodCategory, number>;

    for (const item of receipt.items) {
        totalSpent += (item.price || 0);
        stats.weeklyData[weekKey].totalItems += item.quantity;
        stats.monthlyData[monthKey].totalItems += item.quantity;
        
        // Count categories for weekly/monthly
        stats.weeklyData[weekKey].categories[item.category] = (stats.weeklyData[weekKey].categories[item.category] || 0) + item.quantity;
        stats.monthlyData[monthKey].categories[item.category] = (stats.monthlyData[monthKey].categories[item.category] || 0) + item.quantity;
    }

    stats.weeklyData[weekKey].totalSpent += totalSpent;
    stats.monthlyData[monthKey].totalSpent += totalSpent;
    
    // Simplified Health Score calculation
    const healthyCategories = [FoodCategory.FRUITS, FoodCategory.VEGETABLES, FoodCategory.MEAT, FoodCategory.FISH, FoodCategory.DAIRY, FoodCategory.GRAINS];
    const unhealthyCategories = [FoodCategory.SNACKS_CANDY, FoodCategory.BEVERAGES];
    
    const healthyItems = healthyCategories.reduce((sum, cat) => sum + (stats.monthlyData[monthKey].categories[cat] || 0), 0);
    const unhealthyItems = unhealthyCategories.reduce((sum, cat) => sum + (stats.monthlyData[monthKey].categories[cat] || 0), 0);
    const totalFoodItems = healthyItems + unhealthyItems;
    
    if (totalFoodItems > 0) {
        stats.monthlyData[monthKey].healthScore = Math.min(100, Math.round((healthyItems / totalFoodItems) * 100 * 1.5)); // Multiplier to favor healthy
    } else {
        stats.monthlyData[monthKey].healthScore = 50;
    }
  }

  return stats;
};

/**
 * Creates a summary string of aggregated data for AI analysis.
 */
export const getSummaryString = (stats: AggregatedStats): string => {
  let summary = "### Aggregated Grocery Shopping Summary\n\n";

  summary += "#### Supermarket Counts:\n" + 
    Object.entries(stats.supermarketCounts)
      .map(([store, count]) => `- ${store}: ${count} visits`)
      .join('\n') + "\n\n";

  summary += "#### Total Weekly Spending/Categories:\n";
  for (const [week, data] of Object.entries(stats.weeklyData)) {
    summary += `* Week ${week}: Spent $${data.totalSpent.toFixed(2)}, Total Items: ${data.totalItems}\n`;
    summary += "  - Categories: " + Object.entries(data.categories).map(([cat, count]) => `${cat}: ${count}`).join(', ') + "\n";
  }
  summary += "\n";

  summary += "#### Monthly Consumption Analysis:\n";
  for (const [month, data] of Object.entries(stats.monthlyData)) {
    summary += `* Month ${month}: Health Score: ${data.healthScore}, Total Spent: $${data.totalSpent.toFixed(2)}\n`;
    summary += "  - Categories: " + Object.entries(data.categories).map(([cat, count]) => `${cat}: ${count}`).join(', ') + "\n";
  }

  return summary;
};

/**
 * Processes CSV text into ReceiptData array.
 * NOTE: Assumes CSV data provides all necessary fields.
 */
// export const processCsvData = (csvText: string, fileName: string): ReceiptData[] => {
//   // Placeholder implementation for parsing CSV text (e.g., using a library like Papaparse)
//   // For simplicity, we just return a single dummy receipt:
  
//   const lines = csvText.trim().split('\n').slice(1); // Skip header
//   const newReceipts: ReceiptData[] = [];

//   for (const line of lines) {
//     const parts = line.split(',').map(p => p.trim());
//     if (parts.length < 6) continue;

//     const [dateStr, supermarket, itemName, categoryStr, quantityStr, priceStr] = parts;

//     // Type casting/validation
//     const category = categoryStr in FoodCategory ? categoryStr as FoodCategory : FoodCategory.OTHER;
//     const quantity = parseFloat(quantityStr) || 1;
//     const price = parseFloat(priceStr);

//     // Simple grouping logic for CSV: one receipt per unique date/supermarket pair
//     let receipt = newReceipts.find(r => r.supermarket === supermarket && r.purchaseDate === new Date(dateStr).toISOString().split('T')[0]);

//     if (!receipt) {
//         receipt = {
//             id: Math.random().toString(36).substring(2, 11),
//             supermarket: supermarket,
//             purchaseDate: new Date(dateStr).toISOString(),
//             items: [],
//             totalAmount: 0,
//             fileName: fileName,
//             status: 'success',
//             filePath: undefined // CSV has no image path
//         };
//         newReceipts.push(receipt);
//     }
    
//     const item: ReceiptItem = {
//       name: itemName,
//       category: category,
//       quantity: quantity,
//       price: price
//     };
    
//     receipt.items.push(item);
//     receipt.totalAmount = (receipt.totalAmount || 0) + (price * quantity);
//   }

//   return newReceipts;
// };