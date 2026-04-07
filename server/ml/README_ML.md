# Price AI Microservice (XGBoost)

This folder contains a standalone Machine Learning Microservice designed to provide real-time, AI-driven price predictions for your Plot-Finder platform. 

Here is a full breakdown of the logic from the code, how the AI trains, and why XGBoost was the right tool for the job.

---

## 1. Why XGBoost?
XGBoost (Extreme Gradient Boosting) is one of the most powerful and widely used machine learning algorithms for "tabular" data (rows and columns like an Excel sheet or a database). 
- **Tree-Based:** It creates a series of "Decision Trees" one after the other. Each new tree specifically analyzes the mistakes (residuals) made by the previous trees and corrects them.
- **Handling Nonlinearity:** Real estate pricing isn't a straight line. The value of a plot might skyrocket in a specific locality, but then flatline regardless of square footage beyond a certain point. XGBoost captures these complex, nonlinear relationships beautifully.
- **Speed & Efficiency:** It runs incredibly fast natively and is perfect for real-time API integrations like `Flask`.

## 2. Explanation of the Pipeline Logic (`predict.py`)

### A. Data Fetching & Cleaning (`get_db_data`)
1. **Connection:** Uses `pymongo` with `certifi` (to bypass SSL/certificate verification errors locally) to connect to `plotsfinder`.
2. **Filtering:** Queries the `listings` collection but *only* fetches documents where the status is "approved", "pending", or "sold", and where the price and area are actually greater than zero.
3. **Cleaning:** It replaces any missing fields (like missing localities or facing directions) with `"Unknown"` and `"residential"` so the model doesn't crash on incomplete user listings.

### B. Preprocessing & Encoding
Machine Learning models can't read text (like "Coimbatore" or "DTCP Approved"). They only understand numbers.
1. We use `LabelEncoder` from `scikit-learn`. 
2. It loops through your categorical columns (`district`, `locality`, `plotType`, `facing`, `approvalType`) and converts them into unique numbers (e.g., Coimbatore = 0, Chennai = 1).
3. We save these exact mappings to a file (`encoders.json`) so that when a user types "Coimbatore" on the website, we can securely translate it back to `0` before feeding it to the model.

### C. The 80/20 Train vs. Test Split
To prove to ourselves that the model is actually "predicting" instead of just "memorizing" your database, we split the data.
- **Training Set (80%):** The model gets to see the features (Location, Area, etc.) AND the actual labels (Price). It uses this to adjust its internal math and learn the patterns.
- **Testing Set (20%):** We hide the Prices from the model for these specific plots. We hand the model the features and ask: "Guess the price!". 
- **Evaluation:** We compare its guess against the real hidden prices to calculate the **Root Mean Squared Error (RMSE)** (average error in Lakhs) and **R² Score** (how much variance the model explains).

### D. Model Training (`train_model`)
We initialize the `xgb.XGBRegressor` with specific hyper-parameters like `max_depth=5` and `learning_rate=0.1`. It then calls `model.fit(X_train, y_train)` to perform the math and immediately saves its "brain" as `xgboost_model.json`.

### E. Flask Serving (`predict()` Route)
When the React frontend makes a `POST` request to `/predict`:
1. It validates that the incoming `sizeSqft` is greater than 0.
2. It encodes the user-provided text inputs into the exact numbers the model learned.
3. It passes the numbers to `model.predict(X_pred)[0]`.
4. It calculates a realistic market range bound (approx -12% to +15% of the predicted value) to give the user a safe "Estimation Range".
5. It sends the final Prices back to the Node.js API.
