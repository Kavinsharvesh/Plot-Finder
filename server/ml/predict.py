import os
import json
import numpy as np
import pandas as pd
from pathlib import Path
from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
import certifi
import xgboost as xgb
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import warnings

app = Flask(__name__)
CORS(app)

BASE_DIR = Path(__file__).resolve().parent
MONGO_URI = os.getenv('MONGODB_URI', 'mongodb+srv://Kavinsharvesh_app:S7vzLAVF16n466Yj@cluster0.ffcwiwf.mongodb.net/plotsfinder?retryWrites=true&w=majority&appName=Cluster0')
DB_NAME = 'plotsfinder'

MODEL_FILE = BASE_DIR / 'xgboost_model.json'
ENCODERS_FILE = BASE_DIR / 'encoders.json'
ML_PORT = int(os.getenv('ML_PORT', os.getenv('PORT', '5002')))

model = None
encoders = {}

def normalize_approval_type(value):
    normalized = str(value or '').strip().lower()
    if normalized in ('dtcp', 'dtcp approved'):
        return 'DTCP Approved'
    if normalized in ('cmda', 'cmda approved'):
        return 'CMDA Approved'
    return str(value or '').strip() or 'DTCP Approved'

def get_db_data():
    client = MongoClient(MONGO_URI, tlsCAFile=certifi.where())
    db = client[DB_NAME]
    
    # Only fetch entries with basic required fields
    cursor = db.listings.find({
        "status": {"$in": ["approved", "pending", "sold"]},
        "priceLakhs": {"$gt": 0},
        "sizeSqft": {"$gt": 0}
    }, {
        "district": 1,
        "locality": 1,
        "plotType": 1,
        "facing": 1,
        "approvalType": 1,
        "sizeSqft": 1,
        "priceLakhs": 1
    })
    
    data = list(cursor)
    client.close()
    
    if len(data) == 0:
        return pd.DataFrame()
        
    df = pd.DataFrame(data)
    
    # Data cleaning
    df = df.fillna({
        'district': 'Unknown',
        'locality': 'Unknown',
        'plotType': 'residential',
        'facing': 'Unknown',
        'approvalType': 'DTCP Approved'
    })
    df['approvalType'] = df['approvalType'].apply(normalize_approval_type)
    
    return df

def train_model():
    global model, encoders
    print("Fetching data from MongoDB for training...")
    df = get_db_data()
    
    if df.empty or len(df) < 5:
        print("Not enough data to train. Needs at least 5 records.")
        return False
        
    print(f"Training on {len(df)} records...")
    
    # Categorical columns to encode
    cat_columns = ['district', 'locality', 'plotType', 'facing', 'approvalType']
    
    encoders = {}
    encoded_dict = {}
    
    for col in cat_columns:
        le = LabelEncoder()
        # Ensure we handle unseen labels gracefully later
        df[col] = df[col].astype(str).str.lower()
        df[col] = le.fit_transform(df[col])
        encoders[col] = list(le.classes_)
        encoded_dict[col] = list(le.classes_)
        
    X = df[['district', 'locality', 'plotType', 'facing', 'approvalType', 'sizeSqft']]
    y = df['priceLakhs']
    
    # 80/20 Train-Test Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print(f"Data split: {len(X_train)} plots for training (80%), {len(X_test)} plots for testing (20%)")
    
    # Train XGBoost
    model = xgb.XGBRegressor(
        objective='reg:squarederror', 
        n_estimators=100, 
        learning_rate=0.1, 
        max_depth=5,
        random_state=42
    )
    
    model.fit(X_train, y_train)
    
    # Evaluate model
    y_pred = model.predict(X_test)
    rmse = mean_squared_error(y_test, y_pred) ** 0.5
    r2 = r2_score(y_test, y_pred)
    
    print(f"Model Evaluation -> R² Score: {r2:.3f} | RMSE: {rmse:.2f} Lakhs")
    
    # Save model and encoders
    model.save_model(str(MODEL_FILE))
    with open(ENCODERS_FILE, 'w') as f:
        json.dump(encoded_dict, f)
        
    print("Model trained and saved successfully.")
    return True

def load_local_model():
    global model, encoders
    if os.path.exists(MODEL_FILE) and os.path.exists(ENCODERS_FILE):
        try:
            model = xgb.XGBRegressor()
            model.load_model(str(MODEL_FILE))
            with open(ENCODERS_FILE, 'r') as f:
                encoders = json.load(f)
            print("Loaded existing model and encoders.")
            return True
        except Exception as e:
            print(f"Error loading model: {e}")
            return False
    return False

# Initialize model
print("--- Starting AI Server initialization ---")
if not load_local_model():
    print("Local model missing! Attempting to train from MongoDB...")
    try:
        train_model()
    except Exception as e:
        print(f"Warning: Could not train model due to DB connection error: {e}")
print("--- Server ready for predictions ---")

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        "status": "ok", 
        "model_loaded": model is not None,
        "message": "XGBoost Price Prediction Service is running"
    })

@app.route('/train', methods=['POST'])
def force_train():
    success = train_model()
    if success:
        return jsonify({"status": "success", "message": "Model retrained successfully"})
    return jsonify({"status": "error", "message": "Not enough data to train"}), 400

def get_encoded_value(col, value):
    val_lower = str(value).lower() if value else 'unknown'
    if col in encoders:
        classes = encoders[col]
        if val_lower in classes:
            return classes.index(val_lower)
        # fallback to a default/most frequent if unseen
        return 0
    return 0

@app.route('/predict', methods=['POST'])
def predict():
    if model is None:
        # Try to train if we haven't yet
        if not train_model():
            return jsonify({
                "status": "error", 
                "message": "Model is not trained yet. Need more data in database."
            }), 400
            
    try:
        data = request.json
        
        # Prepare input string
        district = data.get('district', 'Unknown')
        locality = data.get('locality', 'Unknown')
        plotType = data.get('plotType', 'residential')
        facing = data.get('facing', 'Unknown')
        approvalType = normalize_approval_type(data.get('approvalType', 'DTCP Approved'))
        sizeSqft = float(data.get('sizeSqft', 0))
        
        if sizeSqft <= 0:
            return jsonify({"status": "error", "message": "Size must be greater than 0"}), 400
            
        # Encode features
        X_pred = pd.DataFrame([{
            'district': get_encoded_value('district', district),
            'locality': get_encoded_value('locality', locality),
            'plotType': get_encoded_value('plotType', plotType),
            'facing': get_encoded_value('facing', facing),
            'approvalType': get_encoded_value('approvalType', approvalType),
            'sizeSqft': sizeSqft
        }])
        
        # Predict
        predicted_price_lakhs = float(model.predict(X_pred)[0])
        
        # Ensure price is not negative
        predicted_price_lakhs = max(0.5, round(predicted_price_lakhs, 2))
        
        # Calculate a realistic range based on prediction (+/- 10-15%)
        lower_bound = max(0.5, round(predicted_price_lakhs * 0.88, 2))
        upper_bound = round(predicted_price_lakhs * 1.15, 2)
        
        return jsonify({
            "status": "success",
            "prediction_lakhs": predicted_price_lakhs,
            "range": {
                "min": lower_bound,
                "max": upper_bound
            },
            "inputs": {
                "district": district,
                "locality": locality,
                "sizeSqft": sizeSqft
            }
        })
        
    except Exception as e:
        import traceback
        return jsonify({
            "status": "error",
            "message": f"Prediction failed: {str(e)}",
            "trace": traceback.format_exc()
        }), 500

if __name__ == '__main__':
    print(f"Starting ML service on port {ML_PORT}")
    app.run(host='0.0.0.0', port=ML_PORT)
