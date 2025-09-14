# Marketing Intelligence Dashboard

**Live :** http://34.234.76.17

## Project Overview

The Marketing Intelligence Dashboard is a comprehensive solution for monitoring marketing campaign performance and its direct impact on business outcomes for an e-commerce brand. The application ingests daily data from multiple sources (Facebook, Google, TikTok, and internal business data), processes it, and presents actionable insights through an interactive dashboard.

This project demonstrates expertise in data analysis, visualization, full-stack development, and DevOps practices for building a production-ready application.

---
## Core Analytics and Reporting

This service provides a suite of endpoints for marketing and business analysis, focusing on data aggregation and KPI calculation.

- **KPIs Calculation:** Summarizes essential metrics (total revenue, spend, attributed revenue, orders, new customers, gross profit) and derived metrics (ROAS, AOV, CAC, MER) over a specified date range.
- **Time Series Data:** Generates daily time-series data for trend analysis, combining business and marketing metrics with channel filtering.
- **Channel & Campaign Performance:**
    - **Channel Summary:** Aggregates data by channel (Facebook, Google, TikTok), calculating CTR, CPC, CPM, and ROAS.
    - **Campaign Breakdown:** Detailed campaign-level metrics with filtering options.
    - **Top Campaigns:** Leaderboards based on ROAS, spend, or revenue.

## Advanced Analysis & Insights

- **Marketing Funnel Analysis:** Summarizes conversion metrics from impressions to orders/new customers, calculating conversion rates.
- **Profitability Analysis:** Analyzes profit and margin by channel, campaign, or state.
- **Geographic Performance:** Aggregates data by state for heatmap visualization of spend, revenue, impressions, and clicks.
- **Performance Trends:** Computes daily time series for ROAS, MER, and CAC to monitor efficiency and profitability.
- **Anomaly Detection:** Uses rolling Z-score to detect anomalies in key metrics, enabling rapid investigation.
- **Customer Acquisition Cost (CAC) Analysis:**
    - Aggregates CAC by channel or state.
    - Calculates CAC per campaign using proportional attribution models.
    - Compares LTV vs. CAC to assess long-term acquisition viability.
## Key Features

- **Data Aggregation & Integration:** Combines datasets from various marketing platforms and internal business sources.
- **Interactive Dashboard:** Built with ReactJS, allowing users to filter, drill down, and explore data.
- **Key Performance Indicators (KPIs):** Displays metrics such as total revenue, gross profit, ROAS, CPA, and campaign-specific performance.

---

## Technical Excellence

- **Backend API:** Developed with NestJS for a robust data layer.
- **Database:** PostgreSQL for efficient and reliable data storage.
- **Containerization:** Docker Compose manages all services for consistency and portability.
- **Infrastructure as Code (IaC):** Terraform provisions AWS EC2 infrastructure.
- **CI/CD Pipeline:** GitLab CI/CD automates deployment from code commit to AWS.

---

## Technical Stack

- **Frontend:** ReactJS
- **Backend:** NestJS
- **Database:** PostgreSQL
- **Containerization:** Docker Compose
- **Cloud Hosting:** AWS EC2
- **Infrastructure as Code:** Terraform
- **CI/CD:** GitLab CI/CD

---

## Architecture Overview

1. **CI/CD:** Code is pushed to GitLab; the pipeline builds Docker images and pushes them to a container registry.
2. **Deployment:** Terraform provisions the AWS EC2 instance.
3. **Orchestration:** Docker Compose runs containers for NestJS API, PostgreSQL, and ReactJS frontend on EC2.
4. **User Access:** Dashboard is accessible via the EC2 instance.

---

## Getting Started

### Prerequisites

- Node.js (for frontend & backend)
- Docker & Docker Compose
- Terraform CLI
- AWS account (with credentials)
- GitLab account

### Local Development

1. **Clone the repository:**
    ```bash
    git clone https://github.com/Shatwik7/business-intelligence
    cd business-intelligence
    ```

2. **Environment Variables:**
    - Create a `.env` file for the backend with PostgreSQL credentials.
    - A sample `.env` is provided in the backend directory.

3. **Run with Docker Compose:**
    ```bash
    docker-compose up -d
    ```

4. **Access the application:**
    - **Frontend:** [http://localhost:80](http://localhost:3000)
    - **Backend API:** [http://localhost:3000](http://localhost:3001)

---

## Deployment

The project uses automated deployment via GitLab CI/CD, defined in `.gitlab-ci.yml`.

### Configure GitLab CI/CD Variables

Set the following variables in your GitLab project's CI/CD settings:

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`


### Push to GitLab

Once code is pushed, the pipeline will:

- Build Docker images
- Run Terraform to provision infrastructure
- Deploy the application to AWS EC2
