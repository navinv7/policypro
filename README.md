# PolicyPro – Policy Holder Management System

A modern, responsive insurance policy holder management platform developed as part of the Data Alcott Systems Web Development Internship.

## Internship Details

- **Company:** Data Alcott Systems
- **Task ID:** WD-LIC-002
- **Student Code:** DAS-LIC-002
- **Domain:** Policy Holder Management Insurance
- **Project Name:** PolicyPro – Policy Holder Management System
- **Internship Type:** Free Web Development Internship Online

## Project Overview

PolicyPro is a frontend-based insurance management application designed to simplify policy holder registration, policy issuance, premium collection, renewal tracking, claim processing, and customer communication.

The platform provides an organized dashboard with analytics, role-based navigation, and interactive management modules.

## Technologies Used

React 19, TypeScript, HTML5, CSS3, Tailwind CSS v4, Vite 8, Recharts, Lucide React, LocalStorage, Git, GitHub, GitHub Actions, and GitHub Pages.

## Key Features

- **Dashboard:** Policy holder statistics, premium collection analytics, renewal summaries, and claims overview.
- **Authentication:** Simulated login with Admin, Manager, and Agent roles.
- **Policy Holder Management:** Register, view, edit, search, filter, and manage policy holders.
- **Policy Issuance:** Create and manage different insurance policy types.
- **Premium Collection:** Record payments, track payment history, and generate receipts.
- **Renewal Management:** Monitor upcoming renewals and manage renewal status.
- **Claim Processing:** Register, review, approve, reject, and track insurance claims.
- **Communication:** Simulated customer notifications and communication history.
- **Reports:** Interactive analytics and report exports.
- **Settings:** JSON data backup, restore, and sample data management.
- **UI:** Responsive layout with light and dark modes.

## Demo Login Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@policypro.com | Admin123 |
| Manager | manager@policypro.com | Manager123 |
| Agent | agent@policypro.com | Agent123 |

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/navinv7/policypro.git
cd policypro
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run the development server

```bash
npm run dev
```

Open the localhost URL displayed in your terminal.

### 4. TypeScript check

```bash
npm run lint
```

### 5. Production build

```bash
npm run build
```

The production files will be generated in the `dist/` directory.

## Data Storage

This project uses browser LocalStorage to persist application data.

No backend or database is required. Sample policy holders, policies, premiums, renewals, claims, and user information are managed on the client side.

## Project Limitations

This is an educational frontend demonstration.

- Authentication is simulated and is not production-secure.
- Payments and receipts are simulated.
- Email, SMS, and notifications are simulated.
- Data is stored in browser LocalStorage.
- No real insurance transactions are performed.

Do not enter real personal, financial, or sensitive customer information.

## Learning Outcomes

- Building responsive applications using React and TypeScript.
- Creating reusable components and modular application structures.
- Implementing CRUD operations.
- Managing application state and LocalStorage.
- Creating dashboards and charts.
- Implementing role-based navigation.
- Using Git and GitHub for version control.
- Building and deploying frontend applications.

## Project Links

- **GitHub Repository:** https://github.com/navinv7/policypro
- **Live Website:** https://navinv7.github.io/policypro/
- **YouTube Demonstration:** https://youtu.be/q-LF0c9U1dQ
- **Internship Task:** https://www.freeinternships.in/blog/

## Future Improvements

- Backend integration using Node.js and Express.
- Database integration using MongoDB.
- Secure authentication and authorization.
- Real payment gateway integration.
- Automated email and SMS notifications.
- Cloud-based document storage.

---

**Developed as part of the Data Alcott Systems Web Development Internship.**