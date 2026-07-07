# PDF Page Extractor (Backend API)

This is the backend API service for the PDF Page Extractor application, built using **NestJS**, **TypeScript**, **Prisma ORM**, and **PostgreSQL**. It provides secure user authentication, OTP validation (using Brevo SMTP), secure cookie-based JWT sessions, dynamic PDF upload/processing/extraction (powered by `pdf-lib`), and scheduled automated cleanup tasks.



## Features

*   **PDF Processing (`pdf-lib`):**
    *   Saves uploaded PDFs into temporary files.
    *   Generates page-by-page images (thumbnails) using server-side handlers.
    *   Extracts and reorders pages on demand to output custom PDF bundles.

*   **Database Management** 
    *   Powered by **Prisma ORM** connecting to a **PostgreSQL** database.
  
*   **Authentication & Session Management**
    *   Secured by JWT Access token and Refresh token, sent via `httpOnly`, secure cookies.
    *   Password hashing using **bcrypt**.

*  **Email & OTP System**
    *   Brevo api for email otps.
    *   Validates user registration and handles password resets via OTP.

*   **Automated Maintenance** 
    *   Scheduled cron jobs (via `@nestjs/schedule`) clean up uploaded and generated files automatically after a designated      duration to prevent disk bloat.



##  Prerequisites

Before running the backend on a different machine, ensure you have:

*   **Node.js** (v18.x or v20.x or higher)
*   **PostgreSQL** instance running locally or hosted online.
*   **Brevo (Sendinblue)** account  for sending validation emails.



##  Setup & Installation on Another Computer

Follow these steps to set up the backend service:

### Step 1: Clone or Navigate to the Backend Codebase
Navigate into the backend project directory:

```bash
cd "PDF-EXTRACTOR /backend"
```

### Step 2: Install Dependencies
Install the NestJS app dependencies:
```bash
npm install
```

### Step 3: Configure Environment Variables
1. Copy the example environment template file:
   ```bash
   cp .env.example .env
   ```
2. Open the `.env` file and replace the placeholders with your actual values (e.g. database URL, Brevo SMTP user credentials, and API key).


### Step 4: Run Prisma Database Migrations
Deploy the PostgreSQL schema locally:
```bash
npx prisma migrate dev
```
*(This command applies migrations, sets up database tables, and generates the Prisma client client-side library).*



### Step 5: Start the Application

*   **Development Mode (with auto-reload/watch):**
    ```bash
    npm run start:dev
    ```
*   **Production Mode:**
    ```bash
    npm run build
    npm run start:prod
    ```
The server will boot up and start listening on port **5000** (or the port defined in `.env`).






## 💻 Available Commands

Here are all scripts defined in `package.json`:

| Command | Description |
| :--- | :--- |
| `npm run start` | Boots up the NestJS backend application |
| `npm run start:dev` | Starts the server in watch mode (recommended for local development) |
| `npm run start:prod` | Runs the compiled production code in `dist/` |
| `npm run build` | Compiles the NestJS TypeScript codebase into production JS |
| `npm run format` | Runs **Prettier** to auto-format files in `src/` and `test/` |
| `npm run lint` | Runs **ESLint** to analyze code syntax |
| `npm run test` | Executes unit tests via **Jest** |
| `npm run test:watch` | Runs Jest in watch mode |
| `npm run test:e2e` | Runs End-to-End tests |
| `npm run test:cov` | Analyzes code test coverage |

### 🛠️ Common Prisma Commands
*   `npx prisma migrate dev` – Track schema changes and execute SQL schema updates.
*   `npx prisma generate` – Regenerate Prisma Client types.
*   `npx prisma studio` – Opens a local web UI browser to view and edit database data.



## 📡 API Endpoints list

### 1. Authentication (`/auth`)

| Method | Endpoint | Description | Guard |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/signup` | Initiates signup, creates unverified user, sends registration OTP | None |
| `POST` | `/auth/verify-signup` | Validates registration OTP, sets `isVerified` to `true` | None |
| `POST` | `/auth/resend-otp` | Resends OTP email code | None |
| `POST` | `/auth/forgot-password` | Sends password-reset OTP to requested email | None |
| `POST` | `/auth/verify-forgot-password`| Validates forgot-password OTP token | None |
| `POST` | `/auth/reset-password` | Resets user password after verification | None |
| `POST` | `/auth/login` | Authenticates credentials, issues access/refresh tokens in cookies | None |
| `POST` | `/auth/logout` | Clears local access/refresh authentication cookies | None |
| `GET` | `/auth/verify` | Validates active cookie session, returns user name and email | JWT Guard |
| `POST` | `/auth/refresh` | Issues a new Access Token using valid Refresh Token cookie | None |

### 2. PDF Processing (`/pdf`)

| Method | Endpoint | Description | Guard |
| :--- | :--- | :--- | :--- |
| `POST` | `/pdf/upload` | Uploads a PDF file to `temp_uploads/`, returns file ID and total page count | JWT Guard |
| `GET` | `/pdf/page/:pdfId/:pageNum` | Serves preview thumbnail image of page `:pageNum` of document `:pdfId` | JWT Guard |
| `POST` | `/pdf/extract` | Extracts/reorders specific pages from the uploaded PDF, returns download URL | JWT Guard |
| `GET` | `/pdf/download/:pdfId` | Downloads the compiled PDF file containing extracted/reordered pages | None |

---

## 📂 Project Directory Structure

```text
backend/
├── prisma/
│   ├── migrations/           # PostgreSQL migration SQL queries
│   └── schema.prisma         # Prisma database schema definition
├── src/
│   ├── auth/                 # Signup, login, verification services, & JWT guards
│   ├── common/               # Middleware, utilities, & common interceptors
│   ├── pdf/                  # PDF uploading, page extraction logic, & cleanup schedules
│   ├── prisma/               # Prisma service instantiations
│   ├── user/                 # User CRUD database services
│   ├── app.controller.ts     # Root base endpoint
│   ├── app.module.ts         # Main root app module configuring imports
│   ├── constants.ts          # Global response messages and token settings
│   └── main.ts               # Core entrypoint file launching NestJS
├── test/                     # Jest e2e testing configurations
├── .env.example              # Template environment config file
├── nest-cli.json             # NestJS configuration settings
├── package.json              # Main project description & dependencies
└── tsconfig.json             # TypeScript configuration options
```
