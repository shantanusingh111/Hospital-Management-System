# Hospital Management System

Full-stack Hospital Management System built with React, Node.js, and MongoDB. Features JWT role-based access (Admin, Doctor, Patient), appointment scheduling, billing with PDF generation, drug registry lookups, and Gemini AI-powered triage and chatbot support.

---

## Features

- **Role-Based Authentication & Access Control:** Secure login and registration using JSON Web Tokens (JWT) with dedicated dashboards and permissions for **Admins**, **Doctors**, and **Patients**.
- **Appointment Scheduling:** Seamless booking, management, and status tracking for patient-doctor consultations.
- **Billing & PDF Invoice Generation:** Automated billing management with downloadable PDF receipts and medical summaries powered by `pdfkit`.
- **Drug Registry Lookup:** Built-in medication database search for quick reference on drug details and prescriptions.
- **AI Clinical Triage & Chatbot:** Integrated **Google Gemini API** assistant providing initial symptom triage and interactive patient guidance.

---

## Tech Stack

- **Frontend:** React.js, HTML5, CSS3
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Authentication:** JSON Web Tokens (JWT), bcrypt
- **AI & Utilities:** Google Gemini API, PDFKit

---

## Project Structure

```text
Hospital-Management-System/
├── client/                 # React frontend application
│   ├── src/
│   └── package.json
├── server/                 # Node.js & Express backend API
│   ├── routes/             # API routes (auth, appointments, billing, AI, etc.)
│   ├── models/             # Mongoose schemas
│   ├── server.js           # Entry point
│   └── package.json
└── README.md
