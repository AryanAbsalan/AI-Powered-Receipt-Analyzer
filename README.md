
# 🧾 Recipept: AI-Powered Grocery & Consumption Tracker

A modern web application designed to analyze grocery spending, track dietary habits, and provide actionable insights using large language models.

### Project Overview

Recipept transforms receipt data—from both image uploads (AI OCR) and structured CSV files—into quantifiable metrics, including weekly spending breakdowns, category consumption patterns, and a calculated Monthly Health Score. It helps users gain a better understanding of their budget and dietary balance.

---

### 🚀 Features

| Feature | Description | Benefit |
| :--- | :--- | :--- |
| **Dual Upload System** | Accepts both physical receipt images (processed by Gemini AI) and manual CSV data. | **Flexibility:** Handles both digital and physical receipts. |
| **Category Tracking** | Automatically assigns items to specific **Food Categories** (Fruits, Meat, Snacks, Household, etc.). | **Clarity:** Pinpoints spending and consumption by type. |
| **Time-Series Analysis** | Aggregates data by supermarket, week, and month to show trends. | **Insight:** Identifies long-term behavioral changes. |
| **Health Scoring (0-100)** | Calculates a score based on the ratio of healthy vs. discretionary item purchases. | **Guidance:** Provides a quick metric for dietary balance. |
| **AI Insights** | Generates a personalized text summary and actionable advice using the Claude-Sonnet-4 model via Puter. | **Actionable:** Translates complex data into practical steps. |

---
## ⚙️ Technical Details (Updated)

This project utilizes a modern, robust, and highly scalable frontend stack, integrating **two distinct AI services** to handle specialized tasks: **Gemini** for vision-based data extraction, and **Puter** (leveraging Claude) for high-level textual analysis.

### 💻 Stack

| Category | Technology | Purpose |
| --- | --- | --- |
| **Frontend Framework** | `React` | Component-based UI development. |
| **Language** | `TypeScript` | Static typing for cleaner, more robust code. |
| **Styling** | `Tailwind CSS` | Utility-first CSS framework for rapid UI development. |
| **State Management** | `Zustand` (`usePuterStore` hook) | Simple, fast, and scalable centralized state management for receipt data. |
| **Primary OCR (Vision)** | `Google Gemini API` | Used specifically for multi-modal processing and accurate data extraction from **receipt images**. |
| **AI Insights Generation** | **Puter (via Claude-Sonnet-4)** | Used for generating the final, complex textual insights and personalized recommendations from the aggregated data. **Utilizes the free Claude-Sonnet-4 model via Puter's services.** |
| **Data Handling** | `Custom TS Processors` | Logic for CSV parsing and aggregating data into weekly/monthly segments. |

### Data Flow (Simplified)

The application uses a two-stage AI processing model:

1. **Stage 1: Data Extraction**
* Image receipts  **Gemini API**  Structured JSON data.
* CSV files  Local `processCsvData`  Structured JSON data.


2. **Stage 2: Storage & Analysis**
* Structured data is added to the **Puter Store (Zustand)**.
* Data is aggregated into `stats` (health score, spending).


3. **Stage 3: Insight Generation**
* Aggregated `stats` are sent to the **Puter AI endpoint** (which uses `claude-sonnet-4`).
* A personalized text summary and recommendations are returned to the user.

---

## 📸 Screenshots & Key Views

### 1. The Upload Dashboard (Dual Input)

The main landing page showing the distinct options for AI-powered image scanning and manual CSV data upload, allowing users to choose their preferred method.


<div class="one-column-layout ">
<img width="800"  alt="GHBanner" src="./Screenshots/Screenshot_1.png" />
</div>
</div>

### 2. Receipt Processing Status

A view of the uploaded file list, showing the real-time status as files move through the processing pipeline (critical for the AI OCR latency).

<div class="one-column-layout ">
<img width="800"  alt="GHBanner" src="./Screenshots/Screenshot_2.png" />
</div>
</div>

### 3. Supermarket Report

A report visualizing which supermarkets are visited most frequently and where the majority of the spending occurs, aiding budget allocation decisions.

<div class="one-column-layout ">
<img width="800"  alt="GHBanner" src="./Screenshots/Screenshot_3.png" />
</div>
</div>

### 4. Monthly Health Score

The critical weekly and monthly metric, providing a clear health indicator and an overview of total spending.

<div class="one-column-layout ">
<img width="800"  alt="GHBanner" src="./Screenshots/Screenshot_4.png" />
</div>
</div>
<br>
<div class="one-column-layout ">
<img width="800"  alt="GHBanner" src="./Screenshots/Screenshot_5.png" />
</div>
</div>

### 5. AI Insights Panel

The personalized feedback panel where the language model synthesizes all aggregated data into actionable, easy-to-digest recommendations.

<div class="one-column-layout ">
<img width="800"  alt="GHBanner" src="./Screenshots/Screenshot_6.png" />
</div>
</div>

---



## 🏃 Getting Started

### Prerequisites

* Node.js (LTS version)
* A Google AI API Key for Gemini access.

### Setup

1. Clone the repository:
```bash
git clone [REPO URL]
# After cloning, use 'ls' to see the newly created folder name
ls
# Then change directory using the exact name you see
cd [FOLDER_NAME_FROM_LS]

```


2. Install dependencies:
```bash
npm install

```


3. Configure environment variables:
Create a `.env` file in the root directory:
```bash
# Replace with your actual key for the OCR service
VITE_GEMINI_API_KEY="YOUR_GEMINI_API_KEY_HERE"

```


4. Run the application:
```bash
npm run dev

```

---

* **License:** MIT
* **Author:** [Aryan Absalan]
