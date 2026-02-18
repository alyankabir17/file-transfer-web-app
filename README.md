# File Transfer Web App

A modern, secure file-sharing web application built with **Next.js 16**, **Prisma**, **Cloudflare R2**, and **NextAuth.js**. Share files with anyone using a unique link or access code — no account required.

---

## Features

- **Guest & Authenticated Transfers** — Anyone can send files without signing up. Registered users get extended expiration times.
- **Presigned Upload/Download** — Files are uploaded directly to Cloudflare R2 via presigned URLs for fast, secure transfers.
- **Password Protection** — Optionally protect transfers with a password.
- **Download Limits** — Set a maximum number of downloads per transfer (default: 3).
- **Auto-Expiring Transfers** — Guest transfers expire in **10 minutes**; authenticated user transfers expire in **24 hours**.
- **Automatic Cleanup** — A scheduled cron job deletes expired transfers and their associated files from both the database and R2 storage every 30 minutes.
- **Rate Limiting** — In-memory IP-based rate limiting (30 requests/minute) to prevent abuse.
- **Real-Time Upload Progress** — XHR-based progress tracking with per-file progress bars.
- **Dark Mode Support** — Fully styled with Tailwind CSS v4, supporting light and dark themes.
- **Keyboard Shortcut** — Press `U` anywhere to instantly open the file uploader.
- **Responsive Design** — Optimized for mobile, tablet, and desktop viewports.

---

## Tech Stack

| Layer        | Technology                                          |
| ------------ | --------------------------------------------------- |
| Framework    | [Next.js 16](https://nextjs.org) (App Router)       |
| Language     | TypeScript 5                                         |
| Styling      | Tailwind CSS v4                                      |
| Database     | PostgreSQL (via Prisma ORM 7)                        |
| Object Store | Cloudflare R2 (S3-compatible)                        |
| Auth         | NextAuth.js v4 (Credentials provider, JWT sessions)  |
| Deployment   | Vercel / Docker                                      |

---

## Project Structure

```
file-transfer-web-app/
├── prisma/
│   └── schema.prisma          # Database schema (User, Transfer, File)
├── public/                    # Static assets
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout with Navbar & Providers
│   │   ├── page.tsx           # Landing page (Send / Receive cards)
│   │   ├── globals.css        # Global Tailwind CSS styles
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── [...nextauth]/route.ts   # NextAuth handler
│   │   │   │   └── register/route.ts        # User registration endpoint
│   │   │   ├── cleanup/route.ts             # Cron: delete expired transfers
│   │   │   └── transfer/
│   │   │       ├── create/route.ts          # Create transfer + presigned URLs
│   │   │       ├── download/route.ts        # Validate & generate download URLs
│   │   │       └── info/route.ts            # Get transfer metadata
│   │   ├── auth/
│   │   │   ├── signin/page.tsx              # Sign-in page
│   │   │   └── signup/page.tsx              # Sign-up page
│   │   ├── send/page.tsx                    # File upload page
│   │   └── receive/page.tsx                 # File download page
│   ├── components/
│   │   ├── FileUploader.tsx       # Drag-and-drop file picker
│   │   ├── FloatingUploadButton.tsx
│   │   ├── Navbar.tsx             # Top navigation bar
│   │   ├── ProgressBar.tsx        # Upload progress indicator
│   │   ├── Providers.tsx          # NextAuth SessionProvider wrapper
│   │   └── TransferResult.tsx     # Share link / code display
│   ├── lib/
│   │   ├── auth.ts           # NextAuth configuration
│   │   ├── prisma.ts         # Prisma client singleton
│   │   ├── rate-limit.ts     # IP-based rate limiter
│   │   ├── storage.ts        # R2/S3 presigned URL helpers
│   │   └── utils.ts          # Token generation, file size formatting, etc.
│   └── types/
│       └── next-auth.d.ts    # NextAuth type augmentation
├── Dockerfile                # Production Docker image
├── vercel.json               # Vercel cron configuration
├── package.json
└── tsconfig.json
```

---

## Database Schema

The app uses three models managed by Prisma:

- **User** — Registered users with hashed passwords.
- **Transfer** — A file-sharing session with an access token, optional password, download limits, and expiration.
- **File** — Individual files belonging to a transfer, stored in Cloudflare R2.

Relationships: `User → Transfer (1:N)` and `Transfer → File (1:N)` with cascade deletes.

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **PostgreSQL** database
- **Cloudflare R2** bucket (or any S3-compatible storage)

### 1. Clone the Repository

```bash
git clone https://github.com/alyankabir17/file-transfer-web-app.git
cd file-transfer-web-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/file_transfer"

# NextAuth
NEXTAUTH_SECRET="your-random-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# Cloudflare R2
R2_ACCOUNT_ID="your-cloudflare-account-id"
R2_ACCESS_KEY="your-r2-access-key"
R2_SECRET_KEY="your-r2-secret-key"
R2_BUCKET="your-bucket-name"

# Cleanup Cron (Vercel)
CRON_SECRET="your-cron-secret"
```

### 4. Set Up the Database

```bash
npx prisma generate
npx prisma db push
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Docker Deployment

Build and run the production Docker image:

```bash
docker build -t file-transfer-web-app .
docker run -p 3000:3000 --env-file .env file-transfer-web-app
```

---

## Vercel Deployment

1. Push the repository to GitHub.
2. Import the project on [Vercel](https://vercel.com).
3. Add all environment variables in the Vercel dashboard.
4. The cleanup cron job is automatically configured via `vercel.json` to run every 30 minutes.

---

## API Endpoints

| Method | Endpoint                  | Description                            | Auth     |
| ------ | ------------------------- | -------------------------------------- | -------- |
| POST   | `/api/auth/register`      | Register a new user                    | Public   |
| POST   | `/api/auth/[...nextauth]` | NextAuth sign-in / sign-out            | Public   |
| POST   | `/api/transfer/create`    | Create a transfer & get upload URLs    | Optional |
| POST   | `/api/transfer/download`  | Validate access & get download URLs    | Public   |
| GET    | `/api/transfer/info`      | Get transfer metadata (file list, etc.)| Public   |
| GET    | `/api/cleanup`            | Delete expired transfers (cron only)   | Bearer   |

---

## How It Works

1. **Sender** selects files (up to 10 files, 200 MB total), optionally sets a password and download limit.
2. The app creates a **Transfer** record in PostgreSQL and generates **presigned upload URLs** for Cloudflare R2.
3. Files are uploaded **directly from the browser to R2** — the server never handles file bytes.
4. The sender receives a **unique access code / share link**.
5. **Receiver** enters the code or opens the link, provides a password if required, and gets **presigned download URLs**.
6. Download count is incremented; once the limit is reached, the transfer is locked.
7. A **cron job** runs every 30 minutes to delete expired transfers and their files from R2.

---

## License

This project is open source and available under the [MIT License](LICENSE).

---

## Author

**Alyan Kabir**
- GitHub: [@alyankabir17](https://github.com/alyankabir17)
- Email: numl-s23-15654@numls.edu.pk
