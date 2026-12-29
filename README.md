# Expense Tracker - MERN Stack

A full-stack expense tracking application built with MongoDB, Express.js, React.js, and Node.js. Track your income and expenses, visualize spending patterns with charts, and export your financial data.

## Features

✨ **Core Features**
- 🔐 Secure user authentication with JWT
- 💰 Add, edit, delete income and expenses
- 📊 Dashboard with financial statistics
- 📈 Category-wise and monthly analytics with charts
- 🔍 Filter by date range, category, and search
- 📥 Export data to CSV and PDF
- 🌓 Dark/Light theme toggle
- 📱 Fully responsive design

## Tech Stack

**Frontend:**
- React.js 19
- React Router v7
- Tailwind CSS
- Chart.js & react-chartjs-2
- Axios
- jsPDF

**Backend:**
- Node.js
- Express.js
- MongoDB Atlas
- JWT Authentication
- Bcrypt.js

## Prerequisites

Before running this project, make sure you have:

- Node.js (v20.19 or higher)
- MongoDB Atlas account
- npm or yarn package manager

## Installation & Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd expense-tracker
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/expense-tracker?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
```

**MongoDB Atlas Setup:**
1. Create a MongoDB Atlas account at https://www.mongodb.com/cloud/atlas
2. Create a new cluster
3. Create a database user with read/write permissions
4. Whitelist your IP address (or use 0.0.0.0/0 for development)
5. Get your connection string and replace `<username>` and `<password>`

Start the backend server:

```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## Usage

1. **Sign Up**: Create a new account with your name, email, and password
2. **Login**: Sign in with your credentials
3. **Dashboard**: View your financial overview with charts and statistics
4. **Add Transaction**: Click "Add Transaction" to record income or expenses
5. **Filter & Search**: Use filters to find specific transactions
6. **Export**: Download your data as CSV or PDF
7. **Theme Toggle**: Switch between dark and light modes

## Project Structure

```
expense-tracker/
├── backend/
│   ├── controllers/        # Request handlers
│   ├── models/            # MongoDB schemas
│   ├── routes/            # API routes
│   ├── middleware/        # Authentication middleware
│   ├── server.js          # Entry point
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/    # Reusable components
    │   ├── pages/         # Page components
    │   ├── context/       # React context providers
    │   ├── utils/         # Utility functions
    │   ├── constants/     # Constants and configs
    │   ├── App.jsx        # Main app component
    │   └── main.jsx       # Entry point
    └── package.json
```

## API Endpoints

All routes are under `/api`. Everything except signup, login and health needs `Authorization: Bearer <token>`.

| Area | Routes |
|------|--------|
| Auth | `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/me` |
| Expenses | `GET/POST /expenses`, `PUT/DELETE /expenses/:id`, `GET /expenses/stats/dashboard`, `GET /expenses/analytics/category`, `GET /expenses/analytics/monthly` |
| Udhari | `GET/POST /udhari`, `GET/PUT/DELETE /udhari/:id`, `POST /udhari/:id/payments`, `GET /udhari/analytics` |
| Health | `GET /health`, `GET /keep-alive` |

## Deploying to Vercel

Create two Vercel projects from the same repository.

1. **Backend**: root directory `backend`. Set `MONGODB_URI`, `JWT_SECRET` (long and random), `JWT_EXPIRE` and `CLIENT_URL` (the frontend address).
2. **Frontend**: root directory `frontend`. Set `VITE_API_URL` to `https://<backend-address>/api`, then deploy. Redeploy if you change it.

In MongoDB Atlas, allow connections from Vercel under Network Access.

Free Atlas clusters pause after 30 days without activity. The backend's daily cron calls `/api/keep-alive` to prevent this. If the cluster is already paused, resume it in Atlas first. If you host the backend somewhere else, call that URL daily with any scheduler.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the MIT License.

## Support

For issues or questions, please create an issue in the repository.
