import os
import json
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, precision_recall_fscore_support
import joblib

def train_and_evaluate():
    # Load dataset
    data_path = 'backend/data/mental_health_data.csv'
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Dataset not found at {data_path}. Please run generate_data.py first.")
        
    df = pd.read_csv(data_path)
    
    # Define features and targets
    # Stress model features (purely lifestyle/demographic/pressure)
    stress_features = [
        'Age', 'Gender', 'Occupation', 'Sleep_Duration', 'Sleep_Quality', 
        'Physical_Activity', 'Social_Interaction', 'Work_Study_Pressure', 
        'Financial_Stress', 'Family_History'
    ]
    
    # Anxiety model features (lifestyle/demographic/pressure + GAD-7)
    anxiety_features = stress_features + ['GAD7_Score']
    
    # Depression model features (lifestyle/demographic/pressure + PHQ-9)
    depression_features = stress_features + ['PHQ9_Score']
    
    targets = {
        'stress': ('Stress_Level', stress_features),
        'anxiety': ('Anxiety_Level', anxiety_features),
        'depression': ('Depression_Level', depression_features)
    }
    
    # Preprocessor structure
    categorical_cols = ['Gender', 'Occupation', 'Social_Interaction', 'Family_History']
    
    metrics_summary = {}
    
    os.makedirs('backend/models', exist_ok=True)
    
    for name, (target_col, feature_cols) in targets.items():
        print(f"\n--- Training Models for: {name.capitalize()} Level ---")
        
        X = df[feature_cols]
        y = df[target_col]
        
        # Train-test split
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
        
        # Identify numeric columns for this model
        numeric_cols = [c for c in feature_cols if c not in categorical_cols]
        
        # Set up pipeline preprocessor
        preprocessor = ColumnTransformer(
            transformers=[
                ('num', StandardScaler(), numeric_cols),
                ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), categorical_cols)
            ]
        )
        
        # We will train and compare three classifiers: Random Forest, Logistic Regression, Decision Tree
        classifiers = {
            'Random_Forest': RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42),
            'Logistic_Regression': LogisticRegression(max_iter=1000, random_state=42),
            'Decision_Tree': DecisionTreeClassifier(max_depth=6, random_state=42)
        }
        
        metrics_summary[name] = {
            'algorithms': {},
            'classes': sorted(list(y.unique())) # ['High', 'Low', 'Medium']
        }
        
        best_acc = 0.0
        best_clf_name = None
        best_pipeline = None
        
        for clf_name, clf in classifiers.items():
            pipeline = Pipeline(steps=[
                ('preprocessor', preprocessor),
                ('classifier', clf)
            ])
            
            # Fit model
            pipeline.fit(X_train, y_train)
            
            # Predictions
            y_pred = pipeline.predict(X_test)
            
            # Metrics
            acc = accuracy_score(y_test, y_pred)
            precision, recall, f1, _ = precision_recall_fscore_support(y_test, y_pred, average='weighted')
            cm = confusion_matrix(y_test, y_pred, labels=metrics_summary[name]['classes'])
            
            # Save classifier evaluation metrics
            metrics_summary[name]['algorithms'][clf_name] = {
                'accuracy': float(acc),
                'precision': float(precision),
                'recall': float(recall),
                'f1': float(f1),
                'confusion_matrix': cm.tolist()
            }
            
            print(f"{clf_name} Accuracy: {acc:.4f} (F1-score: {f1:.4f})")
            
            # Identify the best classifier
            if acc > best_acc:
                best_acc = acc
                best_clf_name = clf_name
                best_pipeline = pipeline
                
        # Save best model to disk
        model_filename = f'backend/models/best_{name}_model.joblib'
        joblib.dump(best_pipeline, model_filename)
        metrics_summary[name]['best_algorithm'] = best_clf_name
        print(f"Saved best model ({best_clf_name}) for {name} to {model_filename}")
        
    # Save the metrics summary to a JSON file
    metrics_path = 'backend/models/model_metrics.json'
    with open(metrics_path, 'w') as f:
        json.dump(metrics_summary, f, indent=4)
    print(f"\nModel evaluation metrics saved to {metrics_path}")

if __name__ == '__main__':
    train_and_evaluate()
