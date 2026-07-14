# ScribeMind - AI Mental Health Risk Assessment & Analytics

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.x-lightgrey.svg)](https://flask.palletsprojects.com/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.x-orange.svg)](https://scikit-learn.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

# 🧠 ScribeMind

**ScribeMind** is an AI-powered mental health risk assessment and analytics platform that uses machine learning techniques to analyze lifestyle patterns and psychological indicators to estimate risk levels for **stress, anxiety, and depression**.

The system combines a **Flask-based backend API**, **machine learning models**, and an **interactive web dashboard** to provide awareness-based insights, risk assessment, and personalized wellness recommendations.

> 🚨 **Disclaimer:** ScribeMind is a screening and awareness support tool developed for simulation and educational purposes. It does not provide medical diagnosis, treatment, or clinical decisions.

---

# 📌 Problem Statement

Mental health challenges such as stress, anxiety, and depression are increasing due to lifestyle changes, academic pressure, workplace challenges, and social factors.

However, many individuals fail to recognize early warning signs or monitor their mental well-being regularly.

ScribeMind aims to provide an AI-based screening platform that helps users understand possible mental health risks through data-driven analysis and promotes early awareness.

---

# 🎯 Objectives

- Develop an AI-based mental health risk assessment system.
- Predict risk levels related to stress, anxiety, and depression.
- Analyze lifestyle and psychological factors affecting mental well-being.
- Provide awareness-based wellness recommendations.
- Build an interactive dashboard for visualization and analytics.
- Demonstrate the application of machine learning in healthcare awareness.

---

# 🏗️ System Architecture & Data Flow

ScribeMind follows a lightweight client-server architecture consisting of:

- **Frontend:** Vanilla HTML, CSS, JavaScript
- **Backend:** Flask REST API
- **Machine Learning Layer:** Scikit-learn trained classification models
- **Dataset:** Mental health lifestyle and screening indicators


```mermaid
graph TD

subgraph Frontend["Web Client"]
    UI["User Dashboard & Assessment Wizard"]
    CJS["Chart.js Visualizations"]
    BC["Guided Breathing Coach"]
    JS["API Client (app.js)"]

    UI --> JS
    JS --> UI
    JS --> CJS
end


subgraph Backend["Flask REST API"]

    API["app.py REST Endpoints"]

    M1["Stress Model - Logistic Regression"]
    M2["Anxiety Model - Decision Tree"]
    M3["Depression Model - Decision Tree"]

    DATA["mental_health_data.csv"]

    JS -->|"POST /api/predict"| API
    JS -->|"GET /api/metrics"| API
    JS -->|"GET /api/dashboard-stats"| API

    API --> DATA
    API --> M1
    API --> M2
    API --> M3

end
```

---

# ⚡ Key Features

## 📊 Interactive Analytics Dashboard

- Displays demographic information.
- Shows stress indicators and lifestyle patterns.
- Uses Chart.js for visualization.

---

## 📋 Multi-Step Assessment Wizard

A guided questionnaire collects:

- Personal information
- Lifestyle habits
- Sleep patterns
- Physical activity
- Social interaction
- Occupational and financial pressure
- PHQ-9 and GAD-7 based symptom indicators

---

## 🔮 Mental Health Risk Prediction

The system predicts risk likelihood for:

- Stress
- Anxiety
- Depression

Using trained machine learning classifiers.

Example:

```
Stress Risk: 75%
Anxiety Risk: 40%
Depression Risk: 30%
```

---

## 🌿 Wellness Hub

Provides general self-care recommendations based on prediction results:

- Stress management suggestions
- Healthy lifestyle practices
- Sleep improvement tips
- Guided breathing exercises

---

## 🧪 ML Model Diagnostics

Provides:

- Algorithm comparison
- Model evaluation metrics
- Confusion matrix visualization

---

# 🤖 Machine Learning Pipeline

The dataset contains **2500 samples** and is divided into:

- Training Data: 80%
- Testing Data: 20%


### Data Preprocessing

The preprocessing pipeline includes:

- Missing value handling
- Numerical feature scaling using `StandardScaler`
- Categorical encoding using `OneHotEncoder`

---

## Model Performance

| Prediction Type | Algorithm | Accuracy | F1 Score | Important Features |
|---|---|---|---|---|
| Stress Level | Logistic Regression | 85.60% | 85.64% | Age, Occupation, Sleep, Activity, Social Interaction |
| Anxiety Level | Decision Tree | 100% | 100% | Lifestyle Features + GAD-7 Score |
| Depression Level | Decision Tree | 100% | 100% | Lifestyle Features + PHQ-9 Score |


**Note:**  
The Anxiety and Depression models achieved high accuracy because the synthetic dataset labels were generated using PHQ-9 and GAD-7 threshold rules. Performance may vary when evaluated on real-world clinical datasets.

---

# 📁 Repository Structure

```
ScribeMind/

├── backend/
│
│   ├── data/
│   │   ├── generate_data.py
│   │   └── mental_health_data.csv
│
│   ├── models/
│   │   ├── best_stress_model.joblib
│   │   ├── best_anxiety_model.joblib
│   │   ├── best_depression_model.joblib
│   │   └── model_metrics.json
│
│   ├── train_models.py
│   └── app.py
│
└── frontend/
    ├── index.html
    ├── style.css
    └── app.js

```

---

# 🚀 Getting Started

## Install Dependencies

```bash
pip install pandas numpy scikit-learn flask flask-cors joblib
```

---

## 1. Generate Dataset

```bash
python backend/data/generate_data.py
```

---

## 2. Train Machine Learning Models

```bash
python backend/train_models.py
```

---

## 3. Start Flask Backend

```bash
python backend/app.py
```

Backend runs on:

```
http://127.0.0.1:5000
```

---

## 4. Launch Frontend

Run:

```bash
python -m http.server 8000 --directory frontend
```

Open:

```
http://127.0.0.1:8000
```

---

# 🔒 Security & Offline Safety

If the frontend cannot connect with the Flask backend:

- The application automatically switches to Offline Mode.
- A fallback prediction engine in JavaScript maintains basic functionality.
- User experience remains uninterrupted.

---

# ⚠️ Limitations

- The system is designed only for awareness and educational purposes.
- It does not replace professional mental health evaluation.
- Predictions depend on dataset quality and diversity.
- Real-world deployment requires validation using clinical datasets.

---

# 🔮 Future Improvements

Future enhancements include:

- Integration with wearable devices for real-time monitoring.
- AI chatbot for mental health assistance.
- Mobile application development.
- Personalized recommendations using user history.
- Training models on larger real-world datasets.
- Integration with professional support resources.

---

# 📚 Learning Outcomes

Through this project, I learned:

- End-to-end machine learning workflow.
- Data preprocessing and feature engineering.
- Classification model development.
- Flask REST API development.
- Frontend-backend integration.
- Model deployment concepts.
- Ethical considerations while handling sensitive data.

---

# 📄 License

This project is licensed under the MIT License.
