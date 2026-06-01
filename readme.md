# FinsightAI — Fraud & Finance Dashboard

> Upload transactions → detect fraud → understand risk. Built for Razorpay, Yubi, Intellect.

## Stack
- **Backend**: Python · Flask · scikit-learn · pandas · SQLite
- **Frontend**: React · Vite

## Features
- Upload CSV transactions
- Fraud detection via Isolation Forest + rule-based scoring
- Dashboard: Total / Fraud % / Safe % / Avg Risk cards
- Transaction table with filter (All / Fraud / Safe) + pagination
- Risk Score gauge (0–100) per transaction
- AI explanation for each flagged transaction
- SQLite persistence across uploads

## Setup

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
# Runs on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:3000
```

## CSV Format
Your CSV **must** have an `amount` column.
Optional: `category` column.

A sample file is included: `sample_transactions.csv`

## How Fraud Detection Works
1. **Feature Engineering**: z-score, round-number flag, large-amount flag
2. **Isolation Forest**: unsupervised anomaly detection (contamination=10%)
3. **Risk Score**: 0–100 derived from anomaly score (higher = riskier)
4. **Explanation**: rule-based reason generation per transaction
