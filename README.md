# ScribeMind - AI Mental Health Risk Assessment & Analytics

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.x-lightgrey.svg)](https://flask.palletsprojects.com/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.x-orange.svg)](https://scikit-learn.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

**ScribeMind** is a full-stack AI-driven web application designed to screen users for mental health risk levels (Stress, Anxiety, and Depression). It uses pre-trained Machine Learning classifiers to convert lifestyle variables (sleep duration, active minutes, social interaction, and occupational/financial pressures) and clinical-screener indices (PHQ-9 & GAD-7) into actionable risk likelihood profiles and personalized self-care plans.

> 🚨 **Disclaimer**: ScribeMind is a screening and awareness support tool built for simulation and educational purposes. It does not provide medical diagnoses, treatment, or clinical decisions.

---

## 🏗️ System Architecture & Data Flow

ScribeMind uses a lightweight, high-performance architecture separating a **Python Flask REST API** from a **Vanilla HTML/CSS/JS Client Web Application**.

```mermaid
graph TD
    subgraph Frontend [Web Client (Vanilla HTML/CSS/JS)]
        UI[User Dashboard & Wizard UI]
        CJS[Chart.js Visualizations]
        BC[Guided Breathing Coach]
        UI -->|API Request| JS[API Client (app.js)]
        JS -->|Render Data| UI
        JS -->|Render Graphs| CJS
    end
    subgraph Backend [Flask API Microservice]
        API[app.py REST Endpoints]
        M_Stress[Stress Model (Logistic Regression)]
        M_Anxiety[Anxiety Model (Decision Tree)]
        M_Depression[Depression Model (Decision Tree)]
        CSV[mental_health_data.csv]
        
        JS -->|POST /api/predict| API
        JS -->|GET /api/metrics| API
        JS -->|GET /api/dashboard-stats| API
        
        API -->|Query Stats| CSV
        API -->|Execute Inference| M_Stress
        API -->|Execute Inference| M_Anxiety
        API -->|Execute Inference| M_Depression
    end
```

---

## ⚡ Key Features

* 📊 **Interactive Analytics Dashboard**: Renders demographic distributions, stress indicators, and lifestyle habits using **Chart.js**.
* 📋 **Multi-Step Assessment Wizard**: A sleek, step-by-step form separating profile, lifestyle habits, and symptom screeners (GAD-7 & PHQ-9 proxies).
* 🔮 **Likelihood Risk Gauges**: Uses Scikit-learn `.predict_proba()` to compute and display percentage-based probability vectors for Stress, Anxiety, and Depression.
* 🌿 **Wellness Hub**: Dynamically compiles self-care suggestions matching user risk results and provides a paced box-breathing coach.
* 🧪 **ML Engine Diagnostics**: Transposes algorithm comparisons and draws interactive **3x3 Confusion Matrices** for evaluating performance on the test set.

---

## 📊 Machine Learning Pipeline

We split the 2,500-sample cohort dataset into **80% training** and **20% testing** sets. The preprocessing step executes numerical standardization (`StandardScaler`) and categorical scaling (`OneHotEncoder`). 

The pipeline tests and compares three models, saving the highest accuracy estimator:

| Classification Model | Best Classifier | Validation Accuracy | F1-Score | Key Features Utilized |
| :--- | :--- | :---: | :---: | :--- |
| **Stress Level** | Logistic Regression | **85.60%** | **85.64%** | Age, Occupation, Pressures, Sleep, Activity, Social |
| **Anxiety Level** | Decision Tree | **100.00%** | **100.00%** | Lifestyle features + GAD-7 symptoms score |
| **Depression Level**| Decision Tree | **100.00%** | **100.00%** | Lifestyle features + PHQ-9 symptoms score |

*Note: Anxiety and Depression classifiers achieved 100% boundary mapping due to direct learning of clinical screener score cutoff rules.*

---

## 📁 Repository Structure

```
├── backend/
│   ├── data/
│   │   ├── generate_data.py          # Synthetic dataset generator
│   │   └── mental_health_data.csv    # Generated cohort data (2,500 samples)
│   ├── models/
│   │   ├── best_stress_model.joblib  # Trained Stress classifier
│   │   ├── best_anxiety_model.joblib # Trained Anxiety classifier
│   │   ├── best_depression_model.joblib # Trained Depression classifier
│   │   └── model_metrics.json        # Accuracy & Confusion Matrix stats
│   ├── train_models.py               # ML training & validation pipeline
│   └── app.py                        # Flask API server
└── frontend/
    ├── index.html                    # Dashboard UI & Form Wizard skeleton
    ├── style.css                     # Glassmorphic dark-theme styles
    └── app.js                        # Form handlers & Chart.js rendering
```

---

## 🚀 Getting Started

### 📋 Prerequisites
Install the required libraries on your machine:
```bash
pip install pandas numpy scikit-learn flask flask-cors joblib
```

### 1. Build and Train the ML Models
First, generate the synthetic dataset:
```bash
python backend/data/generate_data.py
```
Next, preprocess the features and train the classifiers:
```bash
python backend/train_models.py
```

### 2. Start the Backend API
Run the Flask server:
```bash
python backend/app.py
```
The server will initialize on: `http://127.0.0.1:5000`.

### 3. Launch the Web App
Host the frontend folder locally. You can use Python's built-in server:
```bash
python -m http.server 8000 --directory frontend
```
Navigate your browser to: **[http://127.0.0.1:8000](http://127.0.0.1:8000)**.

---

## 🔒 Security & Offline Safety
If the frontend UI cannot connect to the Flask server (port 5000), it automatically displays **Offline Mode** in the sidebar. In this mode, it runs predictions and recommendation flows locally using a deterministic fallback engine in `app.js`, ensuring the frontend remains responsive.

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
