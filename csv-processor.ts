import Papa from "papaparse";
import { generateUUID } from "./utils/utils"; // Assuming you have a utility for UUID generation
import { FoodCategory, ReceiptItem, ReceiptData } from "@/types/types";

// Define the structure of each row in the CSV
interface CsvRow {
  supermarket: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  total_amount_eur: string; // Will be parsed as a string, must convert to number
  payment_method: string;
  items_json: string; // JSON string of items
}

// Define the structure of the receipt data derived from one CSV row
// 🚨 UPDATE: Base this on ReceiptData, which uses the new ReceiptItem.
// We make items optional because the CSV data will be missing the 'category' field.
interface CsvReceiptEntry extends Partial<ReceiptData> {
  id: string;
  fileName: string;
  supermarket: string;
  purchaseDate: string;
  totalAmount: number;
  // items must be of type ReceiptItem[]
  items: ReceiptItem[];
  status: "success";
}

/**
 * Parses the raw CSV text and transforms it into an array of structured receipt entries.
 * * @param csvText The raw CSV string content.
 * @param csvFileName The name of the original uploaded file.
 * @returns An array of CsvReceiptEntry objects ready to be saved.
 */
export const processCsvData = (
  csvText: string,
  csvFileName: string
): CsvReceiptEntry[] => {
  // 1. Parse the CSV using PapaParse
  const { data, errors } = Papa.parse<CsvRow>(csvText, {
    header: true, // Use the first row as headers
    skipEmptyLines: true,
    dynamicTyping: false,
    // Since your Python script uses commas and wraps the JSON,
    // we'll assume a standard comma delimiter or detect it.
    // If your Python script's CSV writer defaults to a comma, this is fine.
    // If it defaults to semi-colon (common in German setups), you might need: delimiter: ';',
  });

  if (errors.length > 0) {
    console.error("PapaParse encountered errors:", errors);
    throw new Error("CSV parsing failed due to malformed data.");
  }

  if (data.length === 0) {
    return [];
  }

  // 2. Transform each row into a structured ReceiptData object
  const receipts: CsvReceiptEntry[] = [];
  let rowCount = 0;

  for (const row of data) {
    rowCount++;

    // Skip rows that don't have enough data (e.g., partial rows at the end)
    if (!row.date || !row.total_amount_eur || !row.items_json) {
      console.warn(
        `Skipping row ${rowCount} in ${csvFileName}: Missing core data.`
      );
      continue;
    }

    try {
      // A. Safely parse the JSON string in the 'items_json' column
      let rawItems: { name: string; price_eur: number }[];

      // ... (JSON parsing and fallback logic, setting rawItems)

      // A. Safely parse the JSON string in the 'items_json' column
      let items: ReceiptItem[];

      // ... (JSON parsing and fallback logic)
      try {
        let jsonString = row.items_json.trim();
        if (jsonString.startsWith('"') && jsonString.endsWith('"')) {
          jsonString = jsonString.slice(1, -1).replace(/""/g, '"');
        }
        // Temporarily parse as the raw structure from Python
        const rawItems: { name: string; price_eur: number }[] =
          JSON.parse(jsonString);

        // TRANSFORMATION: Map raw item data to the final ReceiptItem type
        items = rawItems.map((raw) => ({
          name: raw.name,
          // Assign a default category since the CSV lacks this info
          category: FoodCategory.OTHER,
          quantity: 1, // Assume 1 item for bulk imports
          price: raw.price_eur, // Use the correct field name 'price'
        }));
      } catch (jsonError) {
        console.error(
          `Row ${rowCount}: Failed to parse or transform items_json: ${row.items_json}`,
          jsonError
        );
        items = [];
      }

      // B. Map the CSV columns to the ReceiptData structure (NO CHANGE HERE)
      const receiptEntry: CsvReceiptEntry = {
        id: generateUUID(),
        fileName: csvFileName,
        status: "success",

        supermarket: row.supermarket,
        purchaseDate: `${row.date}T${row.time}:00.000Z`,
        totalAmount: parseFloat(row.total_amount_eur),
        items: items, // Use the transformed items array

        // ... (optional fields set to undefined)
      };

      receipts.push(receiptEntry);
    } catch (error) {
      console.error(
        `Error processing row ${rowCount} in ${csvFileName}:`,
        error
      );
      // Optionally, push an error entry if you track row-level failures
    }
  }

  return receipts;
};
