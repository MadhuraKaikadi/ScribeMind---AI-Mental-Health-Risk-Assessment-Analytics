import os
import numpy as np
import pandas as pd

def generate_synthetic_data(num_samples=2000, seed=42):
    np.random.seed(seed)
    
    # 1. Demographics
    ages = np.random.randint(18, 61, size=num_samples)
    genders = np.random.choice(['Male', 'Female', 'Non-binary'], size=num_samples, p=[0.48, 0.48, 0.04])
    occupations = np.random.choice(
        ['Student', 'Software Engineer', 'Healthcare Worker', 'Educator', 'Unemployed', 'Corporate Manager', 'Others'],
        size=num_samples,
        p=[0.20, 0.25, 0.15, 0.10, 0.10, 0.10, 0.10]
    )
    
    # 2. Pressures (1 to 10 scale)
    work_pressure = np.random.randint(1, 11, size=num_samples)
    financial_stress = np.random.randint(1, 11, size=num_samples)
    
    # 3. Lifestyle habits
    # Students and tech workers have lower average sleep duration and quality in our mock distribution
    sleep_duration = []
    sleep_quality = []
    for occ, wp in zip(occupations, work_pressure):
        # Base sleep duration based on occupation and pressure
        base_sleep = 7.5
        if occ in ['Software Engineer', 'Healthcare Worker', 'Student']:
            base_sleep -= 0.8
        base_sleep -= (wp - 5) * 0.2  # Higher pressure leads to less sleep
        
        duration = np.clip(np.random.normal(base_sleep, 1.0), 4.0, 10.0)
        sleep_duration.append(round(duration, 1))
        
        # Sleep quality correlates with sleep duration and work pressure
        base_quality = duration - (wp * 0.3) + np.random.normal(2.0, 1.2)
        quality = np.clip(base_quality, 1.0, 10.0)
        sleep_quality.append(int(round(quality)))
        
    sleep_duration = np.array(sleep_duration)
    sleep_quality = np.array(sleep_quality)
    
    physical_activity = np.clip(
        np.random.negative_binomial(n=4, p=0.08, size=num_samples) - 10, 0, 150
    ).astype(int)
    
    social_interaction = np.random.choice(
        ['Low', 'Medium', 'High'], 
        size=num_samples, 
        p=[0.30, 0.50, 0.20]
    )
    
    family_history = np.random.choice(['Yes', 'No'], size=num_samples, p=[0.25, 0.75])
    
    # 4. Clinical Screener Proxies
    # PHQ-9 (Depression screen: 0-27) & GAD-7 (Anxiety screen: 0-21)
    phq9_scores = []
    gad7_scores = []
    
    for i in range(num_samples):
        # Risk factors base score contribution
        wp_factor = work_pressure[i] / 10.0
        fs_factor = financial_stress[i] / 10.0
        sq_factor = (10.0 - sleep_quality[i]) / 10.0
        pa_factor = (150.0 - physical_activity[i]) / 150.0
        si_factor = 1.0 if social_interaction[i] == 'Low' else (0.5 if social_interaction[i] == 'Medium' else 0.0)
        fh_factor = 1.0 if family_history[i] == 'Yes' else 0.0
        
        # Calculate latent depressive score
        latent_dep = (wp_factor * 5.0 + 
                      fs_factor * 6.0 + 
                      sq_factor * 6.0 + 
                      pa_factor * 3.0 + 
                      si_factor * 4.0 + 
                      fh_factor * 3.0 + 
                      np.random.normal(0, 2.5))
        phq9 = int(np.clip(latent_dep, 0, 27))
        phq9_scores.append(phq9)
        
        # Calculate latent anxiety score
        latent_anx = (wp_factor * 6.0 + 
                      fs_factor * 5.0 + 
                      sq_factor * 5.0 + 
                      pa_factor * 2.0 + 
                      si_factor * 3.0 + 
                      fh_factor * 4.0 + 
                      np.random.normal(0, 2.5))
        gad7 = int(np.clip(latent_anx, 0, 21))
        gad7_scores.append(gad7)
        
    phq9_scores = np.array(phq9_scores)
    gad7_scores = np.array(gad7_scores)
    
    # 5. Map to Risk Levels (Low, Medium, High)
    # Depression: 0-4 Low, 5-14 Medium, 15-27 High
    depression_levels = []
    for score in phq9_scores:
        if score <= 4:
            depression_levels.append('Low')
        elif score <= 14:
            depression_levels.append('Medium')
        else:
            depression_levels.append('High')
            
    # Anxiety: 0-4 Low, 5-14 Medium, 15-21 High
    anxiety_levels = []
    for score in gad7_scores:
        if score <= 4:
            anxiety_levels.append('Low')
        elif score <= 14:
            anxiety_levels.append('Medium')
        else:
            anxiety_levels.append('High')
            
    # Stress Level: calculated using work pressure, financial stress, sleep quality and activity
    stress_scores = (work_pressure * 1.6 + 
                     financial_stress * 1.4 + 
                     (10 - sleep_quality) * 1.2 + 
                     (150 - physical_activity) * 0.02 + 
                     np.random.normal(0, 2.0, size=num_samples))
                     
    # Categorize stress levels based on percentiles: 33% Low, 33% Med, 34% High
    p33 = np.percentile(stress_scores, 33)
    p66 = np.percentile(stress_scores, 66)
    
    stress_levels = []
    for ss in stress_scores:
        if ss < p33:
            stress_levels.append('Low')
        elif ss < p66:
            stress_levels.append('Medium')
        else:
            stress_levels.append('High')
            
    # Combine into a pandas DataFrame
    df = pd.DataFrame({
        'Age': ages,
        'Gender': genders,
        'Occupation': occupations,
        'Sleep_Duration': sleep_duration,
        'Sleep_Quality': sleep_quality,
        'Physical_Activity': physical_activity,
        'Social_Interaction': social_interaction,
        'Work_Study_Pressure': work_pressure,
        'Financial_Stress': financial_stress,
        'Family_History': family_history,
        'PHQ9_Score': phq9_scores,
        'GAD7_Score': gad7_scores,
        'Stress_Level': stress_levels,
        'Anxiety_Level': anxiety_levels,
        'Depression_Level': depression_levels
    })
    
    return df

if __name__ == '__main__':
    print("Generating synthetic mental health dataset...")
    df = generate_synthetic_data(num_samples=2500)
    
    # Ensure output directory exists
    os.makedirs('backend/data', exist_ok=True)
    df.to_csv('backend/data/mental_health_data.csv', index=False)
    
    print(f"Dataset saved with {len(df)} records.")
    print("Class Distributions:")
    print("Stress:\n", df['Stress_Level'].value_counts())
    print("Anxiety:\n", df['Anxiety_Level'].value_counts())
    print("Depression:\n", df['Depression_Level'].value_counts())
