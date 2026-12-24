# CyberShield

**Identify. Assess. Prioritise. Protect.**

CyberShield is an AI-assisted cybersecurity risk management platform designed to help organisations maintain visibility over their IT assets, assess security documents, track vulnerabilities and incidents, manage risks, and monitor ISO/IEC 27001:2022 control readiness from one workspace.

> **Project status:** Portfolio / development project. The application includes working interface flows and selected integrations, but it should not be treated as a production-ready security platform until authentication, authorisation, persistence, deployment, and security controls have been independently reviewed and tested.

## Overview

CyberShield brings together cybersecurity operations and governance workflows:

- Centralised IT asset and inventory management.
- Vulnerability tracking with NIST National Vulnerability Database (NVD) lookups.
- OWASP ZAP JSON report import.
- AI-assisted analysis of uploaded security and operational documents.
- Risk scoring using a documented internal methodology.
- Security incident tracking.
- ISO/IEC 27001:2022 Annex A control-readiness tracking.
- Remediation task management.
- Role-based permissions and individual permission overrides.
- Excel/CSV employee and inventory import workflows.
- AI Security Advisor and downloadable PDF reports.
- Organisation workspace and platform administration views.

## Core modules

| Module | Purpose |
|---|---|
| Dashboard | View workspace security metrics, trends, and operational summaries. |
| Asset Management | Register, update, search, and classify organisational IT assets. |
| Vulnerability Management | Track vulnerabilities, retrieve CVE information from NVD, and import OWASP ZAP alerts. |
| Document Assessment | Upload supported documents for AI-assisted security review and manage assessment findings. |
| Risk Management | Record risks, calculate internal risk scores, assign owners, and track mitigation. |
| Incident Management | Record and manage security incidents and their status. |
| ISO 27001 Compliance | Track Annex A controls across Organisational, People, Physical, and Technological domains. |
| Remediation | Assign and monitor corrective-action tasks. |
| Employees & Imports | Manage employee records and import employee or inventory data from spreadsheets. |
| Roles & Permissions | Configure roles, module permissions, and user-specific overrides. |
| AI Security Advisor | Ask security questions with relevant workspace context. |
| Reports | Generate downloadable PDF reports. |
| Audit Logs | Review recorded workspace activity. |
| Platform Administration | View and manage organisation-level platform information. |
| Billing & Integrations | Review plan information and integration configuration. |

## Document assessment

Authorised users can submit work-related documents for AI-assisted review. Supported formats in the upload API include:

- PDF
- DOCX
- XLSX
- CSV
- TXT
- PNG, JPG, JPEG, and WEBP

Documents can be categorised, for example, as security policies, system and infrastructure documentation, network documentation, asset and inventory records, vulnerability reports, audit documents, access-control documents, incident evidence, configuration documentation, or compliance evidence.

The assessment workflow is intended to identify potential security gaps, explain supporting evidence, communicate severity and potential impact, and recommend corrective actions. Findings should be reviewed by an authorised person before being treated as confirmed issues.

**Important:** AI-generated findings are advisory. They are not proof that a vulnerability exists, a formal audit opinion, or a certification decision. Do not upload confidential or sensitive organisational material unless you are authorised to do so.

## Risk scoring methodology

CyberShield uses a deterministic, illustrative internal risk model:

```text
Risk Score =
((Likelihood × 0.30) + (Impact × 0.40) + (Asset Criticality × 0.30))
÷ 5 × 100
```

Each input is rated from 1 to 5.

| Score | Risk level |
|---:|---|
| 0–24 | Low |
| 25–49 | Medium |
| 50–74 | High |
| 75–100 | Critical |

This is a CyberShield project-specific methodology. **It is not an official ISO/IEC 27001 or CVSS formula.** CVSS scores and OWASP ZAP risk ratings are separate values and should not be treated as interchangeable.

## Technology stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query
- Recharts
- Lucide React
- React Hook Form
- Zod

### Backend
- Node.js
- Express
- TypeScript
- Multer for file upload handling
- Helmet and Express Rate Limit for baseline HTTP security controls

### Services and libraries
- Firebase Authentication
- Cloud Firestore
- Google Gemini API for AI-assisted document analysis and the Security Advisor
- NIST NVD CVE API
- SheetJS (`xlsx`) for spreadsheet processing
- Mammoth for DOCX text extraction
- jsPDF and jsPDF AutoTable for PDF generation

## Architecture at a glance

```text
React + TypeScript client
          |
          | REST API requests
          v
Express + TypeScript server
     |         |          |
     |         |          +---- NIST NVD CVE API
     |         |
     |         +--------------- Google Gemini API
     |
     +------------------------- File parsing / validation
          |
          v
Firebase Authentication
Cloud Firestore
```

The Gemini API key is intended to remain on the server and must not be exposed in frontend code.

## Getting started

### Prerequisites

- Node.js (use a current LTS release compatible with the installed Vite version)
- npm
- A Firebase project for Firebase-backed authentication and Firestore features
- A Gemini API key for AI-assisted functionality

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd cybershield
```

If you downloaded the project as a ZIP, extract it and open the extracted project directory in your terminal.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
SESSION_SECRET=replace_with_a_long_random_secret

# Optional NVD API key
NVD_API_KEY=

# Optional SMTP configuration
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=

# Optional payment integrations
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# Optional malware-scanning webhook
MALWARE_SCAN_WEBHOOK_URL=
```

Do not commit `.env` files or real credentials to version control.

### 4. Configure Firebase

The project includes Firebase configuration files:

- `firebase-applet-config.json`
- `firestore.rules`
- `firebase-blueprint.json`

Configure these for your own Firebase project and review the Firestore security rules before using real organisational data. Do not publish private service-account credentials in the frontend or repository.

### 5. Start the development server

```bash
npm run dev
```

The Express server starts the application and Vite development middleware. Open the local URL printed in the terminal (the default server port is `3000`).

### 6. Create a production build

```bash
npm run build
```

To run the server in production mode after configuring the deployment environment:

```bash
npm start
```

Type-check the project with:

```bash
npm run lint
```

## Environment variables and integrations

| Variable | Required for | Notes |
|---|---|---|
| `GEMINI_API_KEY` | AI document assessment and AI Security Advisor | Keep server-side only. |
| `APP_URL` | Application URL configuration | Set to the deployed application URL in production. |
| `SESSION_SECRET` | Session token signing configuration | Use a strong, unique secret in deployed environments. |
| `NVD_API_KEY` | Higher NVD API rate limits | Optional; public NVD access is used without it. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Email delivery | Optional provider configuration. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe billing | Optional; configure secure webhook handling before enabling. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay billing | Optional. |
| `MALWARE_SCAN_WEBHOOK_URL` | External malware scanning | Optional; requires a compatible scanning service. |

The application exposes an integration-status endpoint at `GET /api/integrations/status` and a health endpoint at `GET /api/health`.

## Useful API endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | API health check. |
| `GET` | `/api/integrations/status` | Reports whether supported integrations are configured. |
| `POST` | `/api/auth/hash-password` | Creates a salted password hash. |
| `POST` | `/api/auth/verify-password` | Verifies a password against a stored hash. |
| `POST` | `/api/auth/create-invitation-token` | Creates an invitation token hash. |
| `POST` | `/api/risks/calculate` | Calculates a risk score using the internal methodology. |
| `GET` | `/api/nvd/cve?cveId=<CVE-ID>` | Looks up a CVE through the NVD API. |

The AI document-assessment and advisor endpoints are implemented in the server as well; their availability depends on valid server-side Gemini configuration.

## Project structure

```text
cybershield/
├── public/                  # Public static assets
├── src/
│   ├── assets/              # Images and visual assets
│   ├── components/          # Shared layouts and UI components
│   ├── pages/               # Public pages and workspace modules
│   ├── lib/                 # Firebase, permissions, risk, imports, PDF helpers
│   ├── App.tsx               # Application routes
│   ├── main.tsx              # Frontend entry point
│   ├── index.css             # Global styles
│   └── types.ts              # Shared TypeScript types
├── server.ts                 # Express server and API endpoints
├── firestore.rules           # Firestore security rules
├── firebase-applet-config.json
├── firebase-blueprint.json
├── .env.example              # Environment variable template
├── package.json
└── README.md
```

## Security considerations

CyberShield is security-focused software, so deployment and testing require particular care:

- Use HTTPS in deployed environments.
- Keep API keys, secrets, and payment credentials on the server.
- Review Firebase Authentication configuration and Firestore rules.
- Verify organisation-level data isolation and permissions with separate test accounts.
- Apply least-privilege access and review role/permission overrides.
- Validate uploaded files and enforce size and type restrictions.
- Treat uploaded document contents as untrusted input; never execute uploaded files, macros, or scripts.
- Configure malware scanning before accepting untrusted files in a production environment.
- Review AI findings and evidence before acting on them.
- Back up data and establish retention and deletion policies.
- Test authentication, authorisation, tenant isolation, file handling, and API abuse protections before deployment.

The presence of security-related code or configuration does not, by itself, establish that the application is secure or production-ready.

## Current implementation notes

- The project contains a demo workspace and seed data for exploring the interface.
- Firebase is used for authentication and Firestore integration, while some workspace and credential flows also use browser-side state/local storage. Review and complete the persistence and security architecture before multi-user production use.
- Email, malware scanning, and payment integrations require external provider configuration.
- AI features require a valid Gemini API key.
- NVD lookups use the public NVD API and may be subject to rate limits.
- Spreadsheet import supports validation-oriented workflows; verify the import templates and test with representative files before operational use.
- ISO 27001 control tracking is for internal readiness management and does not confer certification.

## Disclaimer

CyberShield is an educational and portfolio development project intended to demonstrate cybersecurity workflow design, risk management concepts, AI-assisted document review, and product thinking. It is not a substitute for a qualified security assessment, penetration test, legal or regulatory advice, or an accredited ISO/IEC 27001 audit.

## Author

**CyberShield** — AI-Assisted Cybersecurity Risk Management Platform.

Built as a project exploring the intersection of cybersecurity, AI, governance, risk management, and product development.
