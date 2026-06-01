from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import LabelEncoder
import sqlite3
import os
import json

app = Flask(__name__)
CORS(app)

DB_PATH = "finsight.db"

# ── Database setup ─────────────────────────────────────────────────────────────
def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            amount REAL,
            category TEXT,
            prediction TEXT,
            risk_score INTEGER,
            explanation TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE,
            password TEXT,
            role TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # Pre-seed Admin account if not exists
    c.execute("SELECT * FROM users WHERE email = 'saba@gmail.com'")
    if not c.fetchone():
        c.execute(
            "INSERT INTO users (email, password, role) VALUES (?, ?, ?)",
            ("saba@gmail.com", "123", "Admin")
        )
    conn.commit()
    conn.close()

init_db()

# ── Fraud Detection Logic ──────────────────────────────────────────────────────
def detect_fraud(df):
    """
    Rule-based + Isolation Forest anomaly detection.
    Returns df with 'prediction', 'risk_score', 'explanation' columns.
    """
    df = df.copy()

    # Ensure required columns exist
    if "amount" not in df.columns:
        raise ValueError("CSV must have an 'amount' column.")

    df["amount"] = pd.to_numeric(df["amount"], errors="coerce").fillna(0)

    # Optional category column
    if "category" not in df.columns:
        df["category"] = "Unknown"

    # ── Feature engineering ──
    amount_mean = df["amount"].mean()
    amount_std  = df["amount"].std() if df["amount"].std() > 0 else 1

    df["z_score"]     = (df["amount"] - amount_mean) / amount_std
    df["is_round"]    = (df["amount"] % 100 == 0).astype(int)
    df["is_large"]    = (df["amount"] > amount_mean + 2 * amount_std).astype(int)
    df["is_very_large"]= (df["amount"] > amount_mean + 3 * amount_std).astype(int)

    # Encode category
    le = LabelEncoder()
    df["cat_encoded"] = le.fit_transform(df["category"].astype(str))

    features = df[["amount", "z_score", "is_round", "is_large", "cat_encoded"]].values

    # ── Isolation Forest ──
    iso = IsolationForest(contamination=0.1, random_state=42)
    iso.fit(features)
    scores = iso.decision_function(features)  # higher = more normal
    preds  = iso.predict(features)            # -1 = anomaly, 1 = normal

    # ── Risk Score (0–100) ──
    # Normalise: lower decision score → higher risk
    min_s, max_s = scores.min(), scores.max()
    range_s = max_s - min_s if max_s != min_s else 1
    risk_scores = ((max_s - scores) / range_s * 100).astype(int)
    risk_scores = np.clip(risk_scores, 0, 100)

    df["prediction"] = ["Fraud" if p == -1 else "Safe" for p in preds]
    df["risk_score"]  = risk_scores

    # ── Explanation ──
    def explain(row):
        reasons = []
        if row["is_very_large"]: reasons.append("Very high amount detected")
        elif row["is_large"]:    reasons.append("High amount detected")
        if row["is_round"]:      reasons.append("Round-number amount (common in fraud)")
        if abs(row["z_score"]) > 2: reasons.append(f"Amount is {abs(row['z_score']):.1f}x above average")
        if row["prediction"] == "Fraud" and not reasons:
            reasons.append("Unusual pattern detected by anomaly model")
        if not reasons:
            reasons.append("Transaction appears normal")
        return ". ".join(reasons) + "."

    df["explanation"] = df.apply(explain, axis=1)

    return df[["amount", "category", "prediction", "risk_score", "explanation"]]


# ── Routes ─────────────────────────────────────────────────────────────────────
@app.route("/api/upload", methods=["POST"])
def upload():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    if not file.filename.endswith(".csv"):
        return jsonify({"error": "Only CSV files are supported"}), 400

    try:
        df = pd.read_csv(file)
    except Exception as e:
        return jsonify({"error": f"Could not read CSV: {str(e)}"}), 400

    try:
        result = detect_fraud(df)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    # ── Save to DB ──
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("DELETE FROM transactions")  # fresh upload replaces previous data
    for _, row in result.iterrows():
        c.execute(
            "INSERT INTO transactions (amount, category, prediction, risk_score, explanation) VALUES (?,?,?,?,?)",
            (float(row["amount"]), str(row["category"]), str(row["prediction"]),
             int(row["risk_score"]), str(row["explanation"]))
        )
    conn.commit()
    conn.close()

    # ── Summary stats ──
    total      = len(result)
    fraud_count= int((result["prediction"] == "Fraud").sum())
    safe_count = total - fraud_count
    avg_risk   = int(result["risk_score"].mean())
    top_risk   = int(result["risk_score"].max())

    return jsonify({
        "summary": {
            "total": total,
            "fraud": fraud_count,
            "safe": safe_count,
            "fraud_pct": round(fraud_count / total * 100, 1) if total else 0,
            "safe_pct":  round(safe_count  / total * 100, 1) if total else 0,
            "avg_risk": avg_risk,
            "top_risk": top_risk,
        },
        "transactions": result.to_dict(orient="records")
    })


@app.route("/api/transactions", methods=["GET"])
def get_transactions():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT amount, category, prediction, risk_score, explanation FROM transactions")
    rows = c.fetchall()
    conn.close()

    data = [
        {"amount": r[0], "category": r[1], "prediction": r[2],
         "risk_score": r[3], "explanation": r[4]}
        for r in rows
    ]

    total      = len(data)
    fraud_count= sum(1 for r in data if r["prediction"] == "Fraud")
    safe_count = total - fraud_count

    return jsonify({
        "summary": {
            "total": total,
            "fraud": fraud_count,
            "safe": safe_count,
            "fraud_pct": round(fraud_count / total * 100, 1) if total else 0,
            "safe_pct":  round(safe_count  / total * 100, 1) if total else 0,
            "avg_risk": int(sum(r["risk_score"] for r in data) / total) if total else 0,
            "top_risk": max((r["risk_score"] for r in data), default=0),
        },
        "transactions": data
    })


# ── Auth Routes ────────────────────────────────────────────────────────────────
@app.route("/api/signup", methods=["POST"])
def signup():
    data = request.json
    email = data.get("email")
    password = data.get("password")
    role = data.get("role", "User")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    try:
        c.execute("INSERT INTO users (email, password, role) VALUES (?, ?, ?)", (email, password, role))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Email is already registered"}), 400
    conn.close()

    return jsonify({"message": "Signup successful", "user": {"email": email, "role": role}})


@app.route("/api/login", methods=["POST"])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT email, role FROM users WHERE email = ? AND password = ?", (email, password))
    user = c.fetchone()
    conn.close()

    if not user:
        return jsonify({"error": "Invalid email or password"}), 401

    return jsonify({
        "message": "Login successful",
        "user": {
            "email": user[0],
            "role": user[1]
        }
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
