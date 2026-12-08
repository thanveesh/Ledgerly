# Ledgerly – Personal Finance Tracker

**Take control of your finances with Ledgerly.**

Ledgerly is a personal finance management web application designed to help users monitor their income, expenses, transactions, and overall financial health through a clean and interactive dashboard.

🌐 **Live Demo:** [https://my-ledgerly-dashboard.vercel.app/](https://my-ledgerly-dashboard.vercel.app/)

## Features

- **User Authentication:** Secure sign-up, login, and account management.
- **Financial Dashboard:** Track account balance, Money Health score, and safe-to-spend amount.
- **Transaction Management:** Add, search, and filter income and expenses.
- **Spending Analytics:** Visualize financial activity through interactive charts.
- **Financial Insights:** Understand spending patterns and financial behavior.
- **Income Split Plans:** Organize and plan income allocation.
- **Sample Payments:** Simulated payment functionality for demonstration.
- **Themes:** Personalized dashboard appearance.
- **Secure Data Storage:** Supabase-powered persistence and user-specific data isolation.

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js
- **Database:** Supabase / PostgreSQL
- **Authentication:** Password hashing and session-based authentication
- **Deployment:** Vercel

## Project Architecture

- `frontend/` – User interface and browser-side JavaScript.
- `backend/` – API, authentication, services, and database integration.
- `database/` – Database schema and data model documentation.
- `scripts/` – Startup and utility scripts.
- `vercel.json` – Vercel deployment and routing configuration.

## Getting Started

1. Clone the repository.
2. Install dependencies using `npm install`.
3. Configure your environment variables.
4. Set up your Supabase database using `database/supabase-schema.sql`.
5. Start the application using `npm start`.

Refer to the project setup instructions for complete configuration details.

## Security

Ledgerly includes password hashing, secure session cookies, login protection, request validation, security headers, and user-specific data isolation.

## Important Note

Ledgerly is a personal finance tracking and educational demonstration application. Sample payments are simulations and do not transfer real money.

## Live Application

[Visit Ledgerly](https://my-ledgerly-dashboard.vercel.app/)

---

**Built to make personal finance tracking simpler, smarter, and more organized.**
