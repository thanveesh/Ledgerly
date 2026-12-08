# 💎 Ledgerly — Personal Finance Tracker

### ✨ Take Control. Track Smarter. Build a Better Financial Future.

**Ledgerly** is a modern personal finance management web application designed to make money management simpler, smarter, and more organized. It provides users with a centralized platform to track income, monitor expenses, manage transactions, analyze spending habits, and understand their overall financial health.

With an intuitive dashboard, interactive financial visualizations, personalized insights, and secure account management, Ledgerly transforms everyday financial activity into meaningful information that helps users make better financial decisions.

\<p align="center">
&#x20; \<a href="[https://my-ledgerly-dashboard.vercel.app/](https://my-ledgerly-dashboard.vercel.app/)">
&#x20;   \<strong>🚀 Explore the Live Application\</strong>
&#x20; \</a>
\</p>

---

## 🌐 Live Application

🔗 **Website:** [https://my-ledgerly-dashboard.vercel.app/](https://my-ledgerly-dashboard.vercel.app/)

Ledgerly provides a user-friendly financial dashboard where users can access their financial information, monitor transactions, explore spending patterns, and organize their money management activities.

---

## 🎯 Project Overview

Managing personal finances can become complicated when income, expenses, payments, and financial records are spread across different platforms.

Ledgerly addresses this problem by bringing essential personal finance management capabilities together in one application.

The platform focuses on three major objectives:

- **Financial Visibility:** Understand where money comes from and where it goes.
- **Financial Organization:** Keep income, expenses, and transactions organized in one place.
- **Financial Awareness:** Gain insights into spending behavior and financial health.

Ledgerly is designed to provide a simple yet informative experience for individuals who want better visibility and control over their personal finances.

---

## ✨ Key Features

### 📊 1. Intelligent Financial Dashboard

A centralized dashboard that provides an overview of important financial information.

- Total account balance.
- Income and expense overview.
- Money Health score.
- Safe-to-spend amount.
- Interactive financial charts.
- Quick access to important financial activities.

### 💳 2. Transaction Management

Manage and organize financial transactions through a dedicated transaction management interface.

- Add income and expense transactions.
- View transaction history.
- Search transactions.
- Filter transactions.
- Monitor financial activity.
- Maintain organized transaction records.

### 📈 3. Spending Analytics

Understand financial behavior through visual representations of transaction data.

- Analyze income and expenses.
- Explore spending patterns.
- Monitor financial activity.
- View interactive charts.
- Identify areas of higher spending.

### 🧠 4. Financial Insights

Turn transaction information into useful financial observations.

- Understand spending habits.
- Review financial activity.
- Identify important spending patterns.
- Gain better awareness of money management.

### 💰 5. Income Split Planning

Organize income allocation through income-split plans.

- Plan how income is distributed.
- Organize financial allocations.
- Improve budgeting awareness.
- Structure personal financial goals.

### 💸 6. Sample Payment Simulations

Ledgerly includes sample payment functionality to demonstrate payment-related interactions.

- Simulated payment experiences.
- Payment-related interface interactions.
- Financial activity demonstrations.

**Note:** Sample payments are simulations. No actual money is transferred.

### 🔐 7. Secure Authentication & Account Management

Account security and user privacy are important parts of Ledgerly.

- User registration and login.
- Username/email and password authentication.
- Password hashing using scrypt.
- Secure session management.
- HttpOnly session cookies.
- SameSite cookie protection.
- Password change functionality.
- Login lockout protection.
- User-specific data isolation.

### 🎨 8. Modern User Experience

Ledgerly focuses on providing a clean and interactive experience.

- Modern dashboard interface.
- Multiple themes.
- Smooth motion and interactions.
- Organized navigation.
- Responsive user interface.

---

## 🛠️ Technology Stack

Ledgerly uses a combination of frontend, backend, database, and deployment technologies.

| Category          | Technologies                                          |
| ----------------- | ----------------------------------------------------- |
| Frontend          | HTML5, CSS3, JavaScript                               |
| Backend           | Node.js                                               |
| Database          | Supabase / PostgreSQL                                 |
| Local Persistence | JSON file storage                                     |
| Authentication    | Scrypt password hashing, session-based authentication |
| Email Integration | Resend (optional)                                     |
| Deployment        | Vercel                                                |
| Version Control   | Git and GitHub                                        |

---

## 🏗️ Application Architecture

Ledgerly follows a frontend-and-backend architecture.

**Frontend Layer**

- Handles the user interface.
- Displays dashboards and financial information.
- Provides transaction management interactions.
- Communicates with backend APIs through same-origin `/api/*` requests.

**Backend Layer**

- Handles authentication and authorization.
- Processes financial transactions.
- Validates incoming requests.
- Manages session cookies.
- Connects to the database.
- Provides API endpoints.

**Database Layer**

- Stores user account information.
- Maintains transaction records.
- Supports persistent financial data.
- Separates user data to maintain privacy.

**Deployment Layer**

- Vercel hosts the frontend and backend services within one project.
- `vercel.json` configures request routing.
- Supabase provides production database persistence.

---

## 📁 Project Structure

```text
Ledgerly/
│
├── frontend/
│   ├── index.html
│   ├── CSS files
│   ├── JavaScript files
│   └── assets/
│
├── backend/
│   ├── api/
│   ├── config/
│   ├── database/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── test/
│   └── .env.example
│
├── database/
│   ├── supabase-schema.sql
│   ├── DATABASE.md
│   └── data/
│
├── scripts/
│
├── vercel.json
├── Dockerfile
├── package.json
└── README.md
```

---

## ⚙️ Installation & Local Setup

Follow these steps to run Ledgerly locally.

### Prerequisites

Make sure you have:

- Node.js 20 or newer.
- npm.
- Git.
- A Supabase account (for database-backed operation).

### Step 1: Clone the repository

```bash
git clone https://github.com/thanveesh/Ledgerly.git
```

### Step 2: Navigate to the project

```bash
cd Ledgerly
```

### Step 3: Install dependencies

```bash
npm install
```

### Step 4: Configure environment variables

In PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
```

Open the environment file:

```powershell
notepad backend\.env
```

### Step 5: Configure Supabase (Optional for local development)

For database-backed local development:

1. Create a Supabase project.
2. Open the Supabase SQL Editor.
3. Execute `database/supabase-schema.sql`.
4. Configure your credentials in `backend/.env`.

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

Keep these credentials private.

Without Supabase settings, local development uses JSON file persistence.

### Step 6: Start the application

```bash
npm start
```

Open the application:

[http://localhost:3000](http://localhost:3000)

### Step 7: Run integration tests

```bash
npm test
```

---

## ☁️ Deployment

Ledgerly is configured for deployment using **Vercel**.

The application uses two services within one Vercel project:

1. **Frontend Service:** Serves the static application from `frontend/`.
2. **Backend Service:** Handles Node.js API requests from the repository root.

The root-level `vercel.json` manages request routing:

- `/api/*` → Backend API.
- All other paths → Frontend application.

### Production Environment Variables

Configure the following variables in Vercel:

| Variable                    | Requirement |
| --------------------------- | ----------- |
| `SUPABASE_URL`              | Required    |
| `SUPABASE_SERVICE_ROLE_KEY` | Required    |
| `RESEND_API_KEY`            | Optional    |
| `MAIL_FROM`                 | Optional    |
| `ALLOWED_ORIGIN`            | Optional    |

Configure the required Supabase credentials for Production, Preview, and Development environments as appropriate.

**Security:** Never commit `.env` files or expose the Supabase service role key in frontend code.

---

## 🔒 Security & Data Protection

Ledgerly incorporates several security measures to protect accounts and financial information.

- Scrypt-based password hashing.
- HttpOnly and SameSite session cookies.
- Secure production cookies.
- Login lockout protection.
- Request rate limiting.
- Origin validation.
- Request-size restrictions.
- Security response headers.
- Path traversal protection.
- User-specific data isolation.
- Server-side secret management.

These measures help improve the application's security and protect user data.

---

## 🚀 Future Enhancement Possibilities

Potential areas for future development include:

- Advanced monthly and yearly financial reports.
- Budget creation and tracking.
- Recurring transaction management.
- Savings goals and progress tracking.
- Downloadable financial reports.
- More advanced financial analytics.
- Enhanced financial recommendations.
- Real payment provider integration.
- Multi-currency support.
- Additional visualization options.

---

## 🎓 Project Purpose

Ledgerly demonstrates the development of a full web application that combines frontend development, backend API design, database integration, authentication, financial data management, and cloud deployment.

It brings together important software engineering concepts in a practical personal finance management application.

---

## ⚠️ Important Disclaimer

Ledgerly is a personal finance tracking and demonstration application. It is not a banking application or a financial institution. Sample payments are simulated and do not involve actual money transfers.

---

## 👨‍💻 Developer

**Thanveesh**

GitHub: [@thanveesh](https://github.com/thanveesh)

Project Repository: [Ledgerly](https://github.com/thanveesh/Ledgerly)

Live Application: [Ledgerly – Personal Finance Tracker](https://my-ledgerly-dashboard.vercel.app/)

---

\<p align="center">   \<strong>💎 Ledgerly — Your Money. Your Insights. Your Control.\</strong>   \<br/>   \<em>Making personal finance management smarter, simpler, and more transparent.\</em> \</p>
