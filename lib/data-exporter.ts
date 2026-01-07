// lib/data-exporter.ts

import { ReceiptData, ReceiptItem, FoodCategory } from "../types/types";

/**
 * Converts an array of ReceiptData objects into a single CSV string.
 * Each item within a receipt is given its own row for detailed analysis.
 *
 *
 * @param receipts The array of processed ReceiptData objects.
 * @returns A string representing the CSV data.
 */
export const receiptsToCsv = (receipts: ReceiptData[]): string => {
    // 1. Define the CSV headers
    const headers = [
        "ReceiptID", 
        "SourceFile", 
        "Status", 
        "Supermarket", 
        "PurchaseDate", 
        "TotalReceiptAmount",
        "ItemName", 
        "ItemCategory", 
        "ItemQuantity", 
        "ItemPrice"
    ];

    let csvContent = headers.join(",") + "\n";

    // 2. Iterate over each receipt
    for (const receipt of receipts) {
        // Only process successfully analyzed receipts that have items
        if (receipt.status !== 'success' || !receipt.items || receipt.items.length === 0) {
            continue;
        }

        const baseData = {
            ReceiptID: receipt.id,
            SourceFile: `"${receipt.fileName}"`, // Wrap in quotes in case of commas
            Status: receipt.status,
            Supermarket: `"${receipt.supermarket || 'N/A'}"`,
            PurchaseDate: receipt.purchaseDate || 'N/A', // ISO string
            TotalReceiptAmount: (receipt.totalAmount !== undefined && receipt.totalAmount !== null) ? receipt.totalAmount.toFixed(2) : 'N/A',
        };

        // 3. Iterate over each item within the receipt
        for (const item of receipt.items) {
            const itemData = {
                ItemName: `"${item.name}"`,
                ItemCategory: item.category, // Assumes this is a string from the FoodCategory enum
                ItemQuantity: item.quantity.toString(),
                ItemPrice: item.price.toFixed(2),
            };

            // 4. Combine base data and item data into a single CSV row
            const row: string[] = [
                baseData.ReceiptID,
                baseData.SourceFile,
                baseData.Status,
                baseData.Supermarket,
                baseData.PurchaseDate,
                baseData.TotalReceiptAmount,
                itemData.ItemName,
                itemData.ItemCategory,
                itemData.ItemQuantity,
                itemData.ItemPrice,
            ];

            csvContent += row.join(",") + "\n";
        }
    }

    return csvContent;
};