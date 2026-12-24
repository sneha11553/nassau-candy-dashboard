# 🍬 Nassau Candy – Executive Business Intelligence Dashboard

An interactive business intelligence dashboard for **Nassau Candy Distributor**, built to explore sales, revenue, profitability, product performance, and cost efficiency across its product lines, divisions, and factories.

The project combines a **Python data-cleaning and analysis pipeline** with a **Next.js dashboard** that turns the processed order-line dataset into executive-level views: KPI summaries, product rankings, margin analysis, Pareto concentration, geographic dependency, trend comparisons, a what-if simulator, and a data quality report.

> All metrics are computed from the included dataset of 10,194 order lines covering **Jan 2024 – Dec 2025**. No external services or credentials are required.

---

## Table of Contents

- [Dashboard Preview](#dashboard-preview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Project Structure](#project-structure)
- [Installation & Setup](#installation--setup)
- [Data & Analytics](#data--analytics)
- [Future Enhancements](#future-enhancements)
- [Author](#author)

---

## Dashboard Preview

Screenshots are stored under `docs/screenshots/`. Replace the placeholder files with your own captures using the same filenames.

| Overview | Product Profitability |
| --- | --- |
| ![Executive Overview](docs/screenshots/overview.png) | ![Product Profitability](docs/screenshots/products.png) |

| Profit Concentration | What-If Simulator |
| --- | --- |
| ![Profit Concentration](docs/screenshots/concentration.png) | ![What-If Simulator](docs/screenshots/simulator.png) |

| Division Performance | Cost vs Margin |
| --- | --- |
| ![Division Performance](docs/screenshots/divisions.png) | ![Cost vs Margin](docs/screenshots/cost-margin.png) |

---

## Key Features

- **Executive Overview** — Revenue, gross profit, gross margin and unit KPIs with an interactive isometric command-center view, revenue/profit trend, product profitability snapshot, cost distribution, and data-driven highlights.
- **Revenue & Profit Analysis** — Period and division filters recalculate every metric live; prior-period comparisons show revenue, profit and margin movement.
- **Product Profitability** — Searchable, sortable product table, top performers, lowest-margin products, a margin leaderboard with a configurable threshold, profit contribution chart, and CSV export of the filtered product metrics.
- **Cost & Margin Analysis** — Cost-vs-margin scatter plot by product, cost-heavy/low-margin risk flags, margin gap estimates (price rise or cost cut needed to reach the target margin), and product segment breakdown.
- **Division Analysis** — Revenue vs profit share, margin distribution and spread, and a division summary that flags revenue/profit imbalance above 10 percentage points.
- **Product Concentration / Pareto Analysis** — Pareto curve for profit or revenue, count of products needed to reach 80% of profit/revenue, the "vital few" contributors, and geographic dependency checks for regions and states.
- **Factory Footprint & Geography** — Factory mapping summary for every product, with mapping-status badges and a geographic dependency chart.
- **Sales Trends** — Monthly revenue, gross profit and margin trends, current vs prior-period comparison, monthly detail table, and margin volatility by product.
- **What-If Business Simulator** — Simulate price (−20% to +30%), unit cost (−30% to +30%), and volume (−30% to +30%) changes for all or selected products, with before/after profit and margin comparisons and an explicit model-assumptions panel.
- **Data Quality Analysis** — Cleaning report showing rows read/kept/removed, duplicate Row IDs, missing values, imputed units, Gross Profit consistency checks, unmatched products, column completeness, and factory mapping status.
- **Settings & Business Rules** — Margin threshold, reporting-period presets, filter reset, dataset facts, and documented methodology for every analytical rule.
- **Global controls** — Reporting period presets/custom range, division filter, product search, and "Export report" CSV download from the top bar.
- **Isometric 3D scenes** — Lightweight Three.js scenes on selected pages (overview command center, product showcase, division campus, cost-vs-margin, Pareto concentration, simulator, and trends timeline).

---

## Technology Stack

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.188-000000?logo=threedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.x-3776AB?logo=python&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit-FF4B4B?logo=streamlit&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-12-F69220?logo=pnpm&logoColor=white)

**Frontend**

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4, shadcn/ui-style components built on Base UI
- Recharts for charts
- Three.js, React Three Fiber, and Drei for isometric scenes
- SWR for client-side data loading
- Lucide icons, Sonner toasts, Vercel Analytics

**Data & analytics**

- Python with pandas and NumPy
- Streamlit + Plotly for the standalone Python dashboard (`pipeline/app.py`)
- Node.js build script that converts the cleaned CSV into the JSON dataset consumed by the web app

---

## Project Architecture

The frontend does not read the raw CSV. The Python pipeline cleans the source data and produces `cleaned_data.csv` plus a data quality report; a Node build step converts those into static files under `public/data/`, which the Next.js app loads and aggregates in the browser.

```mermaid
flowchart LR
    RAW["Raw dataset<br/>Nassau Candy Distributor.csv"] --> CLEAN["pipeline/cleaning.py"]
    CLEAN --> CLEANED["data/cleaned_data.csv"]
    CLEAN --> REPORT["pipeline/data_quality_report.json"]
    CLEAN --> UNMATCHED["unmatched_products.csv"]

    CLEANED --> METRICS["pipeline/metrics.py"]
    METRICS --> PM["product_metrics.csv"]

    CLEANED --> ANALYSIS["pipeline/analysis.py"]
    PM --> ANALYSIS
    ANALYSIS --> OUT["analysis/*.csv<br/>ranking, Pareto, segments,<br/>dependency risk"]

    CLEANED --> STREAMLIT["pipeline/app.py<br/>Streamlit dashboard"]

    CLEANED --> BUILD["scripts/build-dataset.mjs"]
    REPORT --> BUILD
    BUILD --> JSON["public/data/dataset.json"]
    BUILD --> QJSON["public/data/data_quality_report.json"]

    JSON --> APP["Next.js App Router<br/>DashboardProvider + lib/dashboard/metrics.ts"]
    QJSON --> APP
    APP --> UI["Pages: Overview, Products, Divisions,<br/>Cost vs Margin, Concentration,<br/>Trends, Simulator, Data Quality, Settings"]
    UI --> VIZ["Recharts charts + Three.js scenes"]
```

### How the data flows

1. `pipeline/cleaning.py` reads the raw distributor CSV, validates rows, fixes field types, maps products to factories, and writes `cleaned_data.csv` and `data_quality_report.json`.
2. `pipeline/metrics.py` aggregates per-product profitability into `product_metrics.csv`.
3. `pipeline/analysis.py` produces additional analytical outputs (rankings, segments, Pareto, dependency risk) under `analysis/`.
4. `scripts/build-dataset.mjs` runs as `pnpm data:build` (and automatically before `next build`), turning `data/cleaned_data.csv` into `public/data/dataset.json` and copying the quality report into `public/data/`.
5. The Next.js app fetches these static JSON files with SWR, applies the active date, division, search and margin-threshold filters, and recomputes metrics and derived analyses client-side.

---

## Project Structure

```text
.
├── app/                      # Next.js App Router pages (one route per dashboard view)
│   ├── page.tsx              # Overview
│   ├── products/             # Product profitability
│   ├── divisions/            # Division performance
│   ├── cost-margin/          # Cost vs margin
│   ├── concentration/        # Pareto, geography, factory footprint
│   ├── trends/               # Monthly trends and comparisons
│   ├── simulator/            # What-if simulator
│   ├── data-quality/         # Cleaning report
│   └── settings/             # Defaults, methodology, data source
├── components/dashboard/     # Feature components grouped by page
├── components/ui/            # Shared UI primitives
├── lib/dashboard/            # Metrics, formatting, filtering, export, types
├── data/
│   └── cleaned_data.csv      # Cleaned order-line dataset used by the app build
├── public/data/
│   ├── dataset.json          # Generated dataset consumed by the dashboard
│   └── data_quality_report.json
├── pipeline/
│   ├── cleaning.py           # Cleaning, validation, factory mapping, quality report
│   ├── metrics.py            # Per-product profitability metrics
│   ├── analysis.py           # Segments, actions, Pareto, dependency risk
│   ├── app.py                # Standalone Streamlit dashboard
│   ├── requirements.txt      # Python dependencies
│   └── data_quality_report.json
├── scripts/
│   └── build-dataset.mjs     # CSV -> dataset.json conversion
├── next.config.mjs           # Next.js config and security headers
├── package.json              # Scripts and dependencies
└── pnpm-lock.yaml
```

---

## Installation & Setup

### Prerequisites

- **Node.js 20.9+** (required by Next.js 16)
- **pnpm** (the project declares `pnpm@12.3.4`; `npm` also works as an alternative)
- **Python 3.10+** only if you want to run the data pipeline or Streamlit dashboard

### 1. Clone the repository

```bash
git clone https://github.com/sneha11553/nassau-candy-dashboard.git
cd nassau-candy-dashboard
```

### 2. Install frontend dependencies

```bash
pnpm install
```

### 3. Configure environment variables

None are required. The frontend uses the pre-generated files in `public/data/`, so no `.env` file is needed for local development.

### 4. Start the Next.js frontend

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Rebuild the dataset (optional)

If `data/cleaned_data.csv` or the quality report changes, regenerate the JSON files:

```bash
pnpm data:build
```

`pnpm build` also runs this step automatically through the `prebuild` script.

### 6. Run the Python pipeline (optional)

The raw source file (`Nassau Candy Distributor.csv`) is **not included in this repository**. To re-run the pipeline, place that CSV inside `pipeline/` and run the scripts from that directory:

```bash
cd pipeline
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python3 cleaning.py              # -> cleaned_data.csv, unmatched_products.csv, data_quality_report.json
python3 metrics.py               # -> product_metrics.csv
python3 analysis.py              # -> analysis/*.csv
```

To refresh the web app's dataset after cleaning, copy the cleaned file to `data/` and rebuild:

```bash
cp pipeline/cleaned_data.csv data/cleaned_data.csv
cd ..
pnpm data:build
```

### 7. Run the standalone Streamlit dashboard (optional)

`pipeline/app.py` is a separate Streamlit dashboard that reads `pipeline/cleaned_data.csv` and recomputes metrics live from sidebar filters:

```bash
cd pipeline
python3 -m streamlit run app.py
```

---

## Data & Analytics

### Dataset

The processed dataset contains **10,194 order lines**, **15 products**, **3 divisions** (Chocolate, Sugar, Other), and **5 factories**, covering **2024-01-02 to 2025-12-31**.

Source fields used by the dashboard include Order Date, Division, Region, State/Province, Product Name, Factory, Sales, Units, Gross Profit, and Cost.

### Cleaning process (`pipeline/cleaning.py`)

- Parses dates (`DD-MM-YYYY`), Sales, Units, Gross Profit, and Cost as numeric values.
- Drops duplicate `Row ID` rows, keeping the first occurrence.
- Removes rows with missing/invalid Sales, Cost, Gross Profit, Order Date, or Product Name; zero/negative Sales; negative Cost; or Ship Date earlier than Order Date.
- Imputes missing or non-positive `Units` with the product-level median (falling back to the overall median).
- Keeps reported Gross Profit as-is and flags rows where `|Gross Profit − (Sales − Cost)| > 0.01`.
- Maps each product to a factory and factory coordinates. The mapping is project-defined and explicitly marked as **assumed, not verified against an external source**.
- Writes `data_quality_report.json`, which powers the Data Quality page.

For the bundled dataset, all 10,194 rows pass validation: 0 rows removed, 0 duplicates, 0 imputed units, and 0 Gross Profit mismatches.

### Main metrics (`lib/dashboard/metrics.ts`)

| Metric | Calculation |
| --- | --- |
| Revenue / Sales | Sum of `Sales` |
| Gross Profit | Sum of `Gross Profit` |
| Cost | Sum of `Cost` |
| Gross Margin % | `Gross Profit ÷ Sales × 100` |
| Profit per Unit | `Gross Profit ÷ Units` |
| Revenue Contribution % | Product sales ÷ total sales × 100 |
| Profit Contribution % | Product gross profit ÷ total gross profit × 100 |
| Margin Volatility | Sample standard deviation of a product's monthly gross margin % |
| Margin Gap | Price rise or unit-cost cut required to reach the margin threshold |
| Prior-period comparison | Current period vs the immediately preceding period of equal length |
| Pareto (80%) | Products sorted descending; count needed to reach 80% of profit or revenue |

### Analytical rules

These thresholds are **project-defined**, not universal industry standards:

- **Regional dependency:** a region contributing more than **30%** of revenue or gross profit is flagged.
- **State dependency:** a state/province contributing more than **10%** of revenue or gross profit is flagged.
- **Cost-heavy:** products at or above the **75th percentile** of cost-to-sales ratio.
- **Division imbalance:** revenue share and profit share differ by more than **10 percentage points**.
- **Margin risk:** products below the configurable margin threshold (default **40%**).
- **Product segments:** relative to product medians — High-profit/High-margin, High-sales/Low-margin, Low-sales/Low-profit, and Other.
- **Recommended actions:** Discontinuation Review, Cost Renegotiation, Repricing, or Maintain, based on segment and cost-heavy/low-margin flags.
- **What-if simulator:** applies price, unit-cost, and volume percentages independently to sales and cost for selected products. Demand elasticity and competitor/market effects are **not** modelled.

---

## Future Enhancements

- Replace the static CSV/JSON pipeline with a scheduled ETL job and a live database source.
- Add user authentication and role-based views for executives vs analysts.
- Persist simulator scenarios and share them via saved links.
- Extend the simulator with demand elasticity and competitor pricing assumptions.
- Add revenue and margin forecasting with confidence intervals.
- Verify factory mappings against an authoritative source and support editable mappings.
- Add automated tests and CI for the metrics library and pipeline scripts.
- Add PDF/Excel executive report export alongside the existing CSV export.
- Improve accessibility audits and add keyboard shortcuts for filters.

---

## Author

**Sneha Garde**

- GitHub: [@sneha11553](https://github.com/sneha11553)
- LinkedIn: [Sneha Garde](https://www.linkedin.com/in/sneha-garde-994a32369/)
