// constants.ts

// Define the expected structure for the AI's receipt analysis response
export const AIResponseFormat = `
{
    "supermarket": "string",
    "purchaseDate": "YYYY-MM-DD",
    "totalAmount": 123.45,
    "extractedItems": [
        {
            "name": "string",
            "category": "string", // e.g., 'Produce', 'Dairy', 'Snacks'
            "quantity": 1,
            "price": 12.34
        }
    ],
    "healthScore": 85,
    "summary": "string", // e.g., "A healthy mix dominated by vegetables and whole grains."
    "recommendations": ["string", "string", "string"] // 3-5 actionable tips
}`;
    
// Function to prepare instructions for the AI to analyze the receipt
export const prepareInstructions = ({ fileName }: { fileName: string }) =>
    `You are an expert financial and nutritional analyst.
    Please analyze the uploaded grocery receipt image/document (${fileName}).
    
    **Your tasks are:**
    1. **Extract Structured Data:** Accurately pull the supermarket name, date of purchase, total amount, and a list of all items, including name, quantity, price, and categorize each item (e.g., Produce, Dairy, Snacks, Meat, Household).
    2. **Calculate Health Score:** Rate the purchase's healthiness on a scale of 0-100 (100 being perfectly healthy) based on the mix of items (e.g., low score for high snacks/soda, high score for fruits/vegetables).
    3. **Provide Insight:** Give a brief summary and 3-5 actionable recommendations for healthier or more cost-effective shopping.
    
    Provide the feedback using the following JSON format:
    ${AIResponseFormat}
    
    Return the analysis as a JSON object, without any other text and without the backticks.
    Do not include any other text or comments.`;