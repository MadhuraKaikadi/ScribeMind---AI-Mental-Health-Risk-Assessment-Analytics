import os
import json
import pandas as pd
import numpy as np
import joblib
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing

# Load models and metrics on startup
MODELS_DIR = 'backend/models'
DATA_PATH = 'backend/data/mental_health_data.csv'

models = {}
metrics = {}

try:
    models['stress'] = joblib.load(os.path.join(MODELS_DIR, 'best_stress_model.joblib'))
    models['anxiety'] = joblib.load(os.path.join(MODELS_DIR, 'best_anxiety_model.joblib'))
    models['depression'] = joblib.load(os.path.join(MODELS_DIR, 'best_depression_model.joblib'))
    print("All ML models loaded successfully.")
except Exception as e:
    print(f"Error loading models: {e}. Please ensure train_models.py has run successfully.")

try:
    with open(os.path.join(MODELS_DIR, 'model_metrics.json'), 'r') as f:
        metrics = json.load(f)
    print("Model metrics loaded successfully.")
except Exception as e:
    print(f"Error loading metrics: {e}")


def get_recommendations(predictions, sleep_quality, sleep_duration, physical_activity, work_pressure):
    """
    Generate tailored, evidence-based recommendations based on risk assessments and lifestyle habits.
    """
    recs = []
    
    stress_pred = predictions.get('stress', 'Low')
    anxiety_pred = predictions.get('anxiety', 'Low')
    depression_pred = predictions.get('depression', 'Low')
    
    # 1. Immediate clinical warnings for high risk
    if depression_pred == 'High' or anxiety_pred == 'High':
        recs.append({
            'type': 'critical',
            'title': 'Professional Consultation Encouraged',
            'text': 'Our screening suggests a high risk level for anxiety or depressive symptoms. Please note that this is not a diagnostic tool. We strongly recommend reaching out to a mental health professional, therapist, or primary care provider for a clinical evaluation.'
        })
        
    # 2. Stress management
    if stress_pred == 'High':
        recs.append({
            'type': 'stress',
            'title': 'Stress Reduction Strategies',
            'text': 'Practice stress management techniques such as box breathing (inhale 4s, hold 4s, exhale 4s, hold 4s), progressive muscle relaxation, or mindfulness meditation. Setting clear work/study boundaries is also highly beneficial.'
        })
    elif stress_pred == 'Medium':
        recs.append({
            'type': 'stress',
            'title': 'Mindfulness & Pacing',
            'text': 'Consider incorporating short micro-breaks (5-10 minutes) every hour during work/study to stretch and re-center yourself. Practicing daily gratitude journaling can help reframe daily stresses.'
        })
        
    # 3. Sleep hygiene
    if sleep_quality < 6 or sleep_duration < 6.5:
        recs.append({
            'type': 'sleep',
            'title': 'Sleep Quality Optimization',
            'text': 'Aim for a consistent sleep schedule (even on weekends). Reduce blue light exposure from screens 1-2 hours before bedtime, avoid heavy caffeine intake after 2:00 PM, and keep your sleeping space cool and dark.'
        })
        
    # 4. Exercise and Physical activity
    if physical_activity < 30:
        recs.append({
            'type': 'exercise',
            'title': 'Physical Movement Routine',
            'text': 'Aim for at least 20-30 minutes of moderate physical activity (like brisk walking, cycling, or yoga) daily. Movement helps release endorphins, which naturally improve mood and lower cortisol (stress hormone) levels.'
        })
        
    # 5. Work/Study boundaries
    if work_pressure >= 7:
        recs.append({
            'type': 'work',
            'title': 'Workplace Boundaries & Burnout Prevention',
            'text': 'High work or study pressure can lead to burnout. Practice the "Eisenhower Matrix" to prioritize tasks, say no to non-essential commitments, and establish a clear cut-off time for professional activities.'
        })
        
    # Default recommendation if everything is low/healthy
    if not recs:
        recs.append({
            'type': 'general',
            'title': 'Maintain Your Healthy Balance',
            'text': 'Great job! Your current lifestyle habits and questionnaire responses indicate a low risk profile. Continue practicing regular exercise, prioritizing sleep, and maintaining social connections to protect your long-term well-being.'
        })
        
    return recs


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'models_loaded': list(models.keys())
    })


@app.route('/api/metrics', methods=['GET'])
def get_metrics():
    if not metrics:
        return jsonify({'error': 'Metrics not loaded'}), 500
    return jsonify(metrics)


@app.route('/api/dashboard-stats', methods=['GET'])
def get_dashboard_stats():
    """
    Reads the CSV and returns aggregated statistics for dashboard visualization.
    """
    if not os.path.exists(DATA_PATH):
        return jsonify({'error': 'Dataset not found'}), 404
        
    try:
        df = pd.read_csv(DATA_PATH)
        
        # 1. Demographics Distributions
        age_bins = [0, 25, 35, 45, 60, 100]
        age_labels = ['Under 25', '25-34', '35-44', '45-59', '60+']
        df['Age_Group'] = pd.cut(df['Age'], bins=age_bins, labels=age_labels)
        age_dist = df['Age_Group'].value_counts().to_dict()
        
        gender_dist = df['Gender'].value_counts().to_dict()
        occ_dist = df['Occupation'].value_counts().to_dict()
        
        # 2. Risk Level Distributions
        stress_dist = df['Stress_Level'].value_counts().to_dict()
        anxiety_dist = df['Anxiety_Level'].value_counts().to_dict()
        depression_dist = df['Depression_Level'].value_counts().to_dict()
        
        # 3. Correlations / Aggregated values
        # Sleep Quality vs Stress level
        sleep_vs_stress = df.groupby('Stress_Level')['Sleep_Quality'].mean().to_dict()
        
        # Work pressure vs Stress level
        pressure_vs_stress = df.groupby('Stress_Level')['Work_Study_Pressure'].mean().to_dict()
        
        # Physical Activity vs Depression Score
        df['Activity_Group'] = pd.cut(df['Physical_Activity'], bins=[-1, 30, 90, 150], labels=['Low (<30m)', 'Medium (30-90m)', 'High (90m+)'])
        activity_vs_depression = df.groupby('Activity_Group', observed=False)['PHQ9_Score'].mean().to_dict()
        
        return jsonify({
            'total_samples': len(df),
            'distributions': {
                'age': age_dist,
                'gender': gender_dist,
                'occupation': occ_dist,
                'stress': stress_dist,
                'anxiety': anxiety_dist,
                'depression': depression_dist
            },
            'insights': {
                'sleep_vs_stress': sleep_vs_stress,
                'pressure_vs_stress': pressure_vs_stress,
                'activity_vs_depression': activity_vs_depression
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/predict', methods=['POST'])
def predict():
    """
    POST endpoint: Receives user responses and returns predictions and recommendation reports.
    """
    data = request.json
    if not data:
        return jsonify({'error': 'No input data provided'}), 400
        
    try:
        # Extract inputs and validate
        age = int(data.get('Age', 30))
        gender = data.get('Gender', 'Male')
        occupation = data.get('Occupation', 'Others')
        sleep_duration = float(data.get('Sleep_Duration', 7.0))
        sleep_quality = int(data.get('Sleep_Quality', 7))
        physical_activity = int(data.get('Physical_Activity', 30))
        social_interaction = data.get('Social_Interaction', 'Medium')
        work_pressure = int(data.get('Work_Study_Pressure', 5))
        financial_stress = int(data.get('Financial_Stress', 5))
        family_history = data.get('Family_History', 'No')
        
        # Support either explicit score or list of question values
        # PHQ-9 (9 items: 0 to 3 each)
        phq9_answers = data.get('PHQ9_Answers', None)
        if phq9_answers is not None and isinstance(phq9_answers, list):
            phq9_score = sum(int(x) for x in phq9_answers)
        else:
            phq9_score = int(data.get('PHQ9_Score', 0))
            
        # GAD-7 (7 items: 0 to 3 each)
        gad7_answers = data.get('GAD7_Answers', None)
        if gad7_answers is not None and isinstance(gad7_answers, list):
            gad7_score = sum(int(x) for x in gad7_answers)
        else:
            gad7_score = int(data.get('GAD7_Score', 0))
            
        # Prepare input dataframes for predictions
        # Stress input
        input_stress_df = pd.DataFrame([{
            'Age': age,
            'Gender': gender,
            'Occupation': occupation,
            'Sleep_Duration': sleep_duration,
            'Sleep_Quality': sleep_quality,
            'Physical_Activity': physical_activity,
            'Social_Interaction': social_interaction,
            'Work_Study_Pressure': work_pressure,
            'Financial_Stress': financial_stress,
            'Family_History': family_history
        }])
        
        # Anxiety input (includes GAD-7)
        input_anxiety_df = input_stress_df.copy()
        input_anxiety_df['GAD7_Score'] = gad7_score
        
        # Depression input (includes PHQ-9)
        input_depression_df = input_stress_df.copy()
        input_depression_df['PHQ9_Score'] = phq9_score
        
        # Run predictions & obtain probabilities
        preds = {}
        probs = {}
        
        for key, df in [('stress', input_stress_df), ('anxiety', input_anxiety_df), ('depression', input_depression_df)]:
            model = models.get(key)
            if model is None:
                preds[key] = 'Unknown'
                probs[key] = {}
                continue
                
            pred_class = model.predict(df)[0]
            pred_proba = model.predict_proba(df)[0]
            classes = model.classes_
            
            preds[key] = pred_class
            probs[key] = {cls: float(prob) for cls, prob in zip(classes, pred_proba)}
            
        # Generate self-care recommendations
        recommendations = get_recommendations(
            preds, sleep_quality, sleep_duration, physical_activity, work_pressure
        )
        
        return jsonify({
            'predictions': preds,
            'probabilities': probs,
            'screener_scores': {
                'phq9': phq9_score,
                'gad7': gad7_score
            },
            'recommendations': recommendations
        })
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Running local server
    app.run(host='0.0.0.0', port=5000, debug=False)
