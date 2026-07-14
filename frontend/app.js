const API_BASE_URL = 'http://127.0.0.1:5000';

// Global variables for charts
let sleepStressChart = null;
let pressureStressChart = null;
let riskDistributionChart = null;
let activityDepressionChart = null;

// Application State
const state = {
    activeView: 'dashboard-view',
    currentWizardStep: 1,
    apiConnected: false,
    modelMetrics: null,
    dashboardStats: null,
    lastPredictionResult: null,
    breathingTimer: null,
    breathingActive: false
};

// ==========================================================================
// Initialization & Event Listeners
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupNavigation();
    setupWizard();
    setupBreathingCoach();
    setupModelSelector();
});

function initApp() {
    // Set current date
    const dateOptions = { month: 'long', day: 'numeric', year: 'numeric' };
    document.getElementById('current-date').innerText = new Date().toLocaleDateString('en-US', dateOptions);
    
    // Check API health and load data
    checkBackendConnection();
}

async function checkBackendConnection() {
    const statusText = document.getElementById('api-status-text');
    const pulseDot = document.querySelector('.pulse-dot');
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/health`);
        if (response.ok) {
            state.apiConnected = true;
            statusText.innerText = 'AI Engine: Connected';
            pulseDot.classList.remove('error');
            
            // Load dashboard stats & model metrics from backend
            await loadDashboardData();
            await loadModelMetrics();
        } else {
            throw new Error('Health check returned error status');
        }
    } catch (error) {
        console.warn('Could not connect to Flask backend. Running in offline fallback mode.', error);
        state.apiConnected = false;
        statusText.innerText = 'AI Engine: Offline Mode';
        pulseDot.classList.add('error');
        
        // Load mock/fallback data for local simulation
        loadOfflineMockData();
    }
}

// ==========================================================================
// Navigation & Views
// ==========================================================================
function setupNavigation() {
    const menuItems = document.querySelectorAll('.menu-item');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');
    
    const viewMetadata = {
        'dashboard-view': { title: 'Analytics Dashboard', subtitle: 'Real-time lifestyle factors and risk group prevalence' },
        'assessment-view': { title: 'AI Mental Health Screener', subtitle: 'Guided screening tools and machine learning risk classification' },
        'wellness-view': { title: 'Wellness & Self-Care Hub', subtitle: 'Personalized evidence-based exercises and emergency contacts' },
        'model-view': { title: 'ML Engine Diagnostics', subtitle: 'Pipeline metrics, cross-validation graphs, and confusion matrices' }
    };
    
    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const targetView = item.getAttribute('data-target');
            
            // Toggle active menu item
            menuItems.forEach(mi => mi.classList.remove('active'));
            item.classList.add('active');
            
            // Toggle active view panel
            document.querySelectorAll('.content-view').forEach(view => {
                view.classList.remove('active-view');
            });
            document.getElementById(targetView).classList.add('active-view');
            
            // Update Header Meta text
            const meta = viewMetadata[targetView];
            if (meta) {
                pageTitle.innerText = meta.title;
                pageSubtitle.innerText = meta.subtitle;
            }
            
            state.activeView = targetView;
            
            // Trigger chart redraws if switching back to dashboard to ensure perfect responsiveness
            if (targetView === 'dashboard-view') {
                renderAllCharts();
            } else if (targetView === 'model-view' && state.modelMetrics) {
                updateModelMetricsView();
            }
        });
    });
}

// ==========================================================================
// Data Fetching & Chart Rendering
// ==========================================================================
async function loadDashboardData() {
    try {
        const res = await fetch(`${API_BASE_URL}/api/dashboard-stats`);
        if (!res.ok) throw new Error('Failed to fetch dashboard stats');
        state.dashboardStats = await res.json();
        
        // Update numerical indicators in metrics-grid
        document.getElementById('stat-total-records').innerText = state.dashboardStats.total_samples;
        
        // Calculate average sleep quality and pressure
        const stressClasses = ['Low', 'Medium', 'High'];
        let sleepSum = 0;
        let pressureSum = 0;
        stressClasses.forEach(sc => {
            sleepSum += state.dashboardStats.insights.sleep_vs_stress[sc] || 0;
            pressureSum += state.dashboardStats.insights.pressure_vs_stress[sc] || 0;
        });
        
        document.getElementById('stat-avg-sleep').innerText = (sleepSum / 3).toFixed(1);
        document.getElementById('stat-pressure-avg').innerText = (pressureSum / 3).toFixed(1);
        
        // Stress prevalence
        const total = state.dashboardStats.total_samples;
        const highStress = state.dashboardStats.distributions.stress.High || 0;
        const prev = ((highStress / total) * 100).toFixed(1);
        document.getElementById('stat-stress-prev').innerText = `${prev}%`;
        
        renderAllCharts();
    } catch (e) {
        console.error('Error loading dashboard data', e);
    }
}

async function loadModelMetrics() {
    try {
        const res = await fetch(`${API_BASE_URL}/api/metrics`);
        if (!res.ok) throw new Error('Failed to fetch metrics');
        state.modelMetrics = await res.json();
    } catch (e) {
        console.error('Error loading model metrics', e);
    }
}

function renderAllCharts() {
    if (!state.dashboardStats) return;
    
    const stats = state.dashboardStats;
    
    // --- 1. Sleep Quality vs Stress Risk ---
    const sleepCtx = document.getElementById('sleepStressChart').getContext('2d');
    if (sleepStressChart) sleepStressChart.destroy();
    
    sleepStressChart = new Chart(sleepCtx, {
        type: 'bar',
        data: {
            labels: ['Low Stress', 'Medium Stress', 'High Stress'],
            datasets: [{
                label: 'Average Sleep Quality (1-10)',
                data: [
                    stats.insights.sleep_vs_stress.Low || 0,
                    stats.insights.sleep_vs_stress.Medium || 0,
                    stats.insights.sleep_vs_stress.High || 0
                ],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                borderRadius: 8,
                maxBarThickness: 45
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: '#1e293b', titleFont: { family: 'Outfit' } }
            },
            scales: {
                y: { min: 0, max: 10, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { ticks: { color: '#94a3b8' }, grid: { display: false } }
            }
        }
    });
    
    // --- 2. Work/Study Pressure vs Stress Risk ---
    const pressureCtx = document.getElementById('pressureStressChart').getContext('2d');
    if (pressureStressChart) pressureStressChart.destroy();
    
    pressureStressChart = new Chart(pressureCtx, {
        type: 'line',
        data: {
            labels: ['Low Stress', 'Medium Stress', 'High Stress'],
            datasets: [{
                label: 'Average Pressure Rating',
                data: [
                    stats.insights.pressure_vs_stress.Low || 0,
                    stats.insights.pressure_vs_stress.Medium || 0,
                    stats.insights.pressure_vs_stress.High || 0
                ],
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                fill: true,
                tension: 0.3,
                borderWidth: 3,
                pointBackgroundColor: '#6366f1'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: '#1e293b' }
            },
            scales: {
                y: { min: 0, max: 10, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { ticks: { color: '#94a3b8' }, grid: { display: false } }
            }
        }
    });
    
    // --- 3. Anxiety & Depression Risk Distribution ---
    const distCtx = document.getElementById('riskDistributionChart').getContext('2d');
    if (riskDistributionChart) riskDistributionChart.destroy();
    
    riskDistributionChart = new Chart(distCtx, {
        type: 'bar',
        data: {
            labels: ['Low Risk', 'Medium Risk', 'High Risk'],
            datasets: [
                {
                    label: 'Anxiety (GAD-7 Proxy)',
                    data: [
                        stats.distributions.anxiety.Low || 0,
                        stats.distributions.anxiety.Medium || 0,
                        stats.distributions.anxiety.High || 0
                    ],
                    backgroundColor: 'rgba(99, 102, 241, 0.8)',
                    borderRadius: 6
                },
                {
                    label: 'Depression (PHQ-9 Proxy)',
                    data: [
                        stats.distributions.depression.Low || 0,
                        stats.distributions.depression.Medium || 0,
                        stats.distributions.depression.High || 0
                    ],
                    backgroundColor: 'rgba(6, 182, 212, 0.8)',
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#94a3b8', font: { family: 'Inter', weight: 500 } } },
                tooltip: { backgroundColor: '#1e293b' }
            },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { ticks: { color: '#94a3b8' }, grid: { display: false } }
            }
        }
    });
    
    // --- 4. Physical Activity vs Depressive Score ---
    const actCtx = document.getElementById('activityDepressionChart').getContext('2d');
    if (activityDepressionChart) activityDepressionChart.destroy();
    
    const actLabels = ['Low (<30m)', 'Medium (30-90m)', 'High (90m+)'];
    const actData = [
        stats.insights.activity_vs_depression['Low (<30m)'] || 0,
        stats.insights.activity_vs_depression['Medium (30-90m)'] || 0,
        stats.insights.activity_vs_depression['High (90m+)'] || 0
    ];
    
    activityDepressionChart = new Chart(actCtx, {
        type: 'bar',
        data: {
            labels: actLabels,
            datasets: [{
                label: 'Mean PHQ-9 Score',
                data: actData,
                backgroundColor: ['#f43f5e', '#a855f7', '#10b981'],
                borderRadius: 8,
                maxBarThickness: 45
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { backgroundColor: '#1e293b' }
            },
            scales: {
                y: { min: 0, max: 27, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { ticks: { color: '#94a3b8' }, grid: { display: false } }
            }
        }
    });
}

// Offline fallback values
function loadOfflineMockData() {
    document.getElementById('stat-total-records').innerText = '2,500';
    document.getElementById('stat-avg-sleep').innerText = '6.8';
    document.getElementById('stat-stress-prev').innerText = '34.0%';
    document.getElementById('stat-pressure-avg').innerText = '5.4';
    
    state.dashboardStats = {
        total_samples: 2500,
        distributions: {
            anxiety: { Low: 154, Medium: 1784, High: 562 },
            depression: { Low: 84, Medium: 1584, High: 832 },
            stress: { Low: 825, Medium: 825, High: 850 }
        },
        insights: {
            sleep_vs_stress: { Low: 7.9, Medium: 6.5, High: 5.1 },
            pressure_vs_stress: { Low: 3.2, Medium: 5.6, High: 8.1 },
            activity_vs_depression: { 'Low (<30m)': 14.8, 'Medium (30-90m)': 8.2, 'High (90m+)': 4.1 }
        }
    };
    
    // Static offline metrics for Model Diagnostics
    state.modelMetrics = {
        stress: {
            best_algorithm: 'Logistic_Regression',
            classes: ['High', 'Low', 'Medium'],
            algorithms: {
                Logistic_Regression: { accuracy: 0.856, precision: 0.856, recall: 0.856, f1: 0.856, confusion_matrix: [[240, 10, 3], [5, 230, 15], [8, 12, 227]] },
                Random_Forest: { accuracy: 0.826, precision: 0.828, recall: 0.826, f1: 0.827, confusion_matrix: [[232, 14, 4], [8, 222, 20], [12, 15, 223]] },
                Decision_Tree: { accuracy: 0.806, precision: 0.807, recall: 0.806, f1: 0.807, confusion_matrix: [[225, 20, 5], [12, 218, 20], [15, 18, 217]] }
            }
        },
        anxiety: {
            best_algorithm: 'Decision_Tree',
            classes: ['High', 'Low', 'Medium'],
            algorithms: {
                Decision_Tree: { accuracy: 1.0, precision: 1.0, recall: 1.0, f1: 1.0, confusion_matrix: [[112, 0, 0], [0, 31, 0], [0, 0, 357]] },
                Random_Forest: { accuracy: 0.996, precision: 0.996, recall: 0.996, f1: 0.996, confusion_matrix: [[112, 0, 0], [0, 29, 2], [0, 0, 357]] },
                Logistic_Regression: { accuracy: 0.996, precision: 0.996, recall: 0.996, f1: 0.996, confusion_matrix: [[112, 0, 0], [0, 29, 2], [0, 0, 357]] }
            }
        },
        depression: {
            best_algorithm: 'Decision_Tree',
            classes: ['High', 'Low', 'Medium'],
            algorithms: {
                Decision_Tree: { accuracy: 1.0, precision: 1.0, recall: 1.0, f1: 1.0, confusion_matrix: [[166, 0, 0], [0, 17, 0], [0, 0, 317]] },
                Random_Forest: { accuracy: 0.996, precision: 0.996, recall: 0.996, f1: 0.996, confusion_matrix: [[166, 0, 0], [0, 15, 2], [0, 0, 317]] },
                Logistic_Regression: { accuracy: 0.996, precision: 0.996, recall: 0.996, f1: 0.996, confusion_matrix: [[166, 0, 0], [0, 15, 2], [0, 0, 317]] }
            }
        }
    };
    
    renderAllCharts();
}

// ==========================================================================
// AI Screener (Wizard) logic
// ==========================================================================
function setupWizard() {
    const btnNext = document.getElementById('btn-next');
    const btnBack = document.getElementById('btn-back');
    const formRangeInputs = document.querySelectorAll('.form-range');
    
    // Update live value displays on sliders
    formRangeInputs.forEach(range => {
        const valueDisplay = document.getElementById(`val-${range.name.replace(/_/g, '-').toLowerCase()}`);
        if (valueDisplay) {
            range.addEventListener('input', (e) => {
                valueDisplay.innerText = e.target.value;
            });
        }
    });
    
    btnNext.addEventListener('click', () => {
        if (state.currentWizardStep < 4) {
            navigateWizard(state.currentWizardStep + 1);
        } else {
            submitScreener();
        }
    });
    
    btnBack.addEventListener('click', () => {
        if (state.currentWizardStep > 1) {
            navigateWizard(state.currentWizardStep - 1);
        }
    });
    
    // Retake assessment button logic
    document.getElementById('btn-retake').addEventListener('click', resetWizard);
    
    // Switch to Wellness recommendations click logic
    document.getElementById('btn-view-recs').addEventListener('click', () => {
        document.getElementById('nav-wellness').click();
    });
}

function navigateWizard(step) {
    // Hide current step, show new step
    document.getElementById(`step-${state.currentWizardStep}`).classList.remove('active');
    document.getElementById(`step-${step}`).classList.add('active');
    
    // Update active state indicator headers
    const stepIndicators = document.querySelectorAll('.step-indicator-item');
    stepIndicators.forEach((indicator, idx) => {
        const stepNum = idx + 1;
        indicator.classList.remove('active', 'completed');
        if (stepNum === step) {
            indicator.classList.add('active');
        } else if (stepNum < step) {
            indicator.classList.add('completed');
        }
    });
    
    // Update progress bar
    const progressPercent = step * 25;
    document.getElementById('wizard-progress').style.width = `${progressPercent}%`;
    
    // Set navigation button texts
    const btnNext = document.getElementById('btn-next');
    const btnBack = document.getElementById('btn-back');
    
    btnBack.disabled = step === 1;
    
    if (step === 4) {
        btnNext.innerHTML = 'Run AI Diagnosis <i class="fa-solid fa-microchip"></i>';
    } else {
        btnNext.innerHTML = 'Next <i class="fa-solid fa-arrow-right"></i>';
    }
    
    state.currentWizardStep = step;
}

function resetWizard() {
    // Reset form inputs
    document.getElementById('assessment-form').reset();
    
    // Trigger input events to reset range values labels
    document.querySelectorAll('.form-range').forEach(range => {
        range.dispatchEvent(new Event('input'));
    });
    
    // Hide results, show form step 1
    document.getElementById('results-area').style.display = 'none';
    document.getElementById('assessment-form').style.display = 'block';
    document.getElementById('btn-next').style.display = 'inline-flex';
    document.getElementById('btn-back').style.display = 'inline-flex';
    
    navigateWizard(1);
}

function collectScreenerData() {
    const form = document.getElementById('assessment-form');
    const formData = new FormData(form);
    const data = {};
    
    // Profile & Lifestyle mapping
    data.Age = parseInt(formData.get('Age'));
    data.Gender = formData.get('Gender');
    data.Occupation = formData.get('Occupation');
    data.Family_History = formData.get('Family_History');
    data.Work_Study_Pressure = parseInt(formData.get('Work_Study_Pressure'));
    data.Financial_Stress = parseInt(formData.get('Financial_Stress'));
    data.Sleep_Duration = parseFloat(formData.get('Sleep_Duration'));
    data.Sleep_Quality = parseInt(formData.get('Sleep_Quality'));
    data.Physical_Activity = parseInt(formData.get('Physical_Activity'));
    data.Social_Interaction = formData.get('Social_Interaction');
    
    // Gather PHQ-9 answers (9 items, phq_0 to phq_8)
    const phqAnswers = [];
    for (let i = 0; i < 9; i++) {
        const val = form.querySelector(`input[name="phq_${i}"]:checked`).value;
        phqAnswers.push(parseInt(val));
    }
    data.PHQ9_Answers = phqAnswers;
    
    // Gather GAD-7 answers (7 items, gad_0 to gad_6)
    const gadAnswers = [];
    for (let i = 0; i < 7; i++) {
        const val = form.querySelector(`input[name="gad_${i}"]:checked`).value;
        gadAnswers.push(parseInt(val));
    }
    data.GAD7_Answers = gadAnswers;
    
    return data;
}

async function submitScreener() {
    const payload = collectScreenerData();
    
    // Hide Form steps and navigation buttons
    document.getElementById('assessment-form').style.display = 'none';
    document.getElementById('btn-next').style.display = 'none';
    document.getElementById('btn-back').style.display = 'none';
    
    // Show loading spinner
    const loader = document.getElementById('wizard-loader');
    loader.style.display = 'flex';
    
    // Scroll wizard header into view
    document.querySelector('.wizard-header').scrollIntoView({ behavior: 'smooth' });
    
    try {
        let result;
        if (state.apiConnected) {
            // Live prediction via Flask API
            const response = await fetch(`${API_BASE_URL}/api/predict`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!response.ok) throw new Error('API prediction execution failed');
            result = await response.json();
        } else {
            // Offline fallback simulation
            result = runOfflineSimulation(payload);
        }
        
        state.lastPredictionResult = result;
        
        // Wait 1.5 seconds to simulate complex neural processing
        setTimeout(() => {
            loader.style.display = 'none';
            displayAssessmentResults(result);
            renderPersonalRecommendations(result.recommendations);
        }, 1500);
        
    } catch (err) {
        console.error(err);
        loader.style.display = 'none';
        alert('An error occurred during risk analysis. Returning to screener.');
        resetWizard();
    }
}

function displayAssessmentResults(result) {
    const resultsArea = document.getElementById('results-area');
    resultsArea.style.display = 'block';
    
    const targets = ['stress', 'anxiety', 'depression'];
    
    targets.forEach(target => {
        const prediction = result.predictions[target];
        const probs = result.probabilities[target];
        
        // Target Card elements
        const card = document.getElementById(`card-${target}`);
        const valDisplay = document.getElementById(`val-${target}-level`);
        const progressBar = document.getElementById(`pb-${target}`);
        const breakdown = document.getElementById(`prob-${target}-breakdown`);
        
        // Clean card classes first
        card.classList.remove('risk-low', 'risk-medium', 'risk-high');
        
        // Map style base on predicted value
        if (prediction === 'Low') {
            card.classList.add('risk-low');
        } else if (prediction === 'Medium') {
            card.classList.add('risk-medium');
        } else if (prediction === 'High') {
            card.classList.add('risk-high');
        }
        
        valDisplay.innerText = prediction;
        
        // Compute probability of predicted class for gauge bar
        const probValue = probs[prediction] || 0.0;
        const percent = Math.round(probValue * 100);
        progressBar.style.width = `${percent}%`;
        
        // Detailed breakdown output text
        const sortedProbsText = Object.keys(probs)
            .map(cls => `${cls}: ${Math.round(probs[cls] * 100)}%`)
            .join(' | ');
        
        breakdown.innerText = `Likelihood: ${sortedProbsText}`;
    });
    
    // Raw Screener totals
    document.getElementById('score-phq9-val').innerText = `${result.screener_scores.phq9} / 27`;
    document.getElementById('score-gad7-val').innerText = `${result.screener_scores.gad7} / 21`;
    
    resultsArea.scrollIntoView({ behavior: 'smooth' });
}

function runOfflineSimulation(payload) {
    // Generate scores
    const phqScore = payload.PHQ9_Answers.reduce((a, b) => a + b, 0);
    const gadScore = payload.GAD7_Answers.reduce((a, b) => a + b, 0);
    
    // Categorize
    let depClass = 'Low';
    if (phqScore >= 15) depClass = 'High';
    else if (phqScore >= 5) depClass = 'Medium';
    
    let anxClass = 'Low';
    if (gadScore >= 15) anxClass = 'High';
    else if (gadScore >= 5) anxClass = 'Medium';
    
    // Stress scoring logic mimicking generator
    const rawStress = (payload.Work_Study_Pressure * 1.6 + 
                       payload.Financial_Stress * 1.4 + 
                       (10 - payload.Sleep_Quality) * 1.2 + 
                       (150 - payload.Physical_Activity) * 0.02);
                       
    let stressClass = 'Low';
    if (rawStress > 20) stressClass = 'High';
    else if (rawStress > 12) stressClass = 'Medium';
    
    // Probs mocks
    const getMocks = (cls) => {
        if (cls === 'High') return { High: 0.78, Medium: 0.18, Low: 0.04 };
        if (cls === 'Medium') return { High: 0.12, Medium: 0.75, Low: 0.13 };
        return { High: 0.02, Medium: 0.08, Low: 0.90 };
    };
    
    const probs = {
        stress: getMocks(stressClass),
        anxiety: getMocks(anxClass),
        depression: getMocks(depClass)
    };
    
    // Generate offline recs mimicking backend/app.py logic
    const predictions = { stress: stressClass, anxiety: anxClass, depression: depClass };
    const recs = [];
    
    if (depClass === 'High' || anxClass === 'High') {
        recs.append = {
            type: 'critical',
            title: 'Professional Consultation Encouraged (Offline)',
            text: 'Our screening suggests a high risk level for anxiety or depressive symptoms. We strongly recommend reaching out to a mental health professional, therapist, or primary care provider for a clinical evaluation.'
        };
    }
    
    if (stressClass === 'High') {
        recs.push({
            type: 'stress',
            title: 'Stress Reduction Strategies',
            text: 'Practice stress management techniques such as box breathing, progressive muscle relaxation, or mindfulness meditation. Setting clear work/study boundaries is also highly beneficial.'
        });
    } else if (stressClass === 'Medium') {
        recs.push({
            type: 'stress',
            title: 'Mindfulness & Pacing',
            text: 'Consider incorporating short micro-breaks (5-10 minutes) every hour during work/study to stretch and re-center yourself.'
        });
    }
    
    if (payload.Sleep_Quality < 6 || payload.Sleep_Duration < 6.5) {
        recs.push({
            type: 'sleep',
            title: 'Sleep Quality Optimization',
            text: 'Aim for a consistent sleep schedule. Reduce blue light exposure from screens 1-2 hours before bedtime, and keep your space dark.'
        });
    }
    
    if (payload.Physical_Activity < 30) {
        recs.push({
            type: 'exercise',
            title: 'Physical Movement Routine',
            text: 'Aim for at least 20-30 minutes of moderate physical activity daily. Movement helps release endorphins which lower stress hormones.'
        });
    }
    
    if (recs.length === 0) {
        recs.push({
            type: 'general',
            title: 'Maintain Your Healthy Balance',
            text: 'Great job! Your current lifestyle habits and questionnaire responses indicate a low risk profile.'
        });
    }
    
    return {
        predictions: { stress: stressClass, anxiety: anxClass, depression: depClass },
        probabilities: probs,
        screener_scores: { phq9: phqScore, gad7: gadScore },
        recommendations: recs
    };
}

// ==========================================================================
// Wellness Suggestions & Breathing Coach
// ==========================================================================
function renderPersonalRecommendations(recs) {
    const list = document.getElementById('recommendations-list');
    list.innerHTML = '';
    
    if (!recs || recs.length === 0) {
        list.innerHTML = `
            <div class="empty-recs-state">
                <i class="fa-solid fa-circle-info"></i>
                <p>Please take the <strong>AI Risk Assessment</strong> screener first to generate personalized self-care recommendations.</p>
                <button class="btn btn-secondary" onclick="document.getElementById('nav-assessment').click()">Go to Screener</button>
            </div>`;
        return;
    }
    
    recs.forEach(rec => {
        const item = document.createElement('div');
        item.className = `rec-item ${rec.type || 'general'}`;
        
        let icon = '<i class="fa-solid fa-circle-info"></i>';
        if (rec.type === 'critical') icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
        else if (rec.type === 'stress') icon = '<i class="fa-solid fa-wind"></i>';
        else if (rec.type === 'sleep') icon = '<i class="fa-solid fa-bed"></i>';
        else if (rec.type === 'exercise') icon = '<i class="fa-solid fa-person-running"></i>';
        else if (rec.type === 'work') icon = '<i class="fa-solid fa-business-time"></i>';
        
        item.innerHTML = `
            <div class="rec-title">${icon} ${rec.title}</div>
            <div class="rec-text">${rec.text}</div>
        `;
        
        list.appendChild(item);
    });
}

function setupBreathingCoach() {
    const btnToggle = document.getElementById('btn-breathing-toggle');
    const circle = document.getElementById('breathing-circle');
    const outerCircle = document.querySelector('.breathing-circle-outer');
    const textInst = document.getElementById('breathing-instruction');
    
    btnToggle.addEventListener('click', () => {
        if (state.breathingActive) {
            // Stop breathing exercise
            clearInterval(state.breathingTimer);
            state.breathingActive = false;
            btnToggle.innerHTML = '<i class="fa-solid fa-play"></i> Start Guided Breathing';
            textInst.innerText = 'Breathe';
            outerCircle.className = 'breathing-circle-outer';
        } else {
            // Start exercise
            state.breathingActive = true;
            btnToggle.innerHTML = '<i class="fa-solid fa-pause"></i> Pause Guided Breathing';
            runBreathingCycle(outerCircle, textInst);
        }
    });
}

function runBreathingCycle(outerCircle, textInst) {
    const cycle = () => {
        // Step 1: Inhale (4s)
        textInst.innerText = 'Inhale';
        outerCircle.className = 'breathing-circle-outer inhale';
        
        // Step 2: Hold (4s)
        setTimeout(() => {
            if (!state.breathingActive) return;
            textInst.innerText = 'Hold';
            outerCircle.className = 'breathing-circle-outer hold';
        }, 4000);
        
        // Step 3: Exhale (4s)
        setTimeout(() => {
            if (!state.breathingActive) return;
            textInst.innerText = 'Exhale';
            outerCircle.className = 'breathing-circle-outer exhale';
        }, 8000);
        
        // Step 4: Hold empty (4s)
        setTimeout(() => {
            if (!state.breathingActive) return;
            textInst.innerText = 'Hold';
            outerCircle.className = 'breathing-circle-outer';
        }, 12000);
    };
    
    cycle();
    state.breathingTimer = setInterval(cycle, 16000);
}

// ==========================================================================
// ML Model Diagnostics View
// ==========================================================================
function setupModelSelector() {
    const selector = document.getElementById('select-metric-target');
    selector.addEventListener('change', () => {
        if (state.modelMetrics) {
            updateModelMetricsView();
        }
    });
}

function updateModelMetricsView() {
    if (!state.modelMetrics) return;
    
    const target = document.getElementById('select-metric-target').value;
    const metricsData = state.modelMetrics[target];
    
    if (!metricsData) return;
    
    // 1. Render Algorithm Testing accuracy comparison bars
    const barsContainer = document.getElementById('algo-bars-container');
    barsContainer.innerHTML = '';
    
    const bestAlgo = metricsData.best_algorithm;
    const algos = metricsData.algorithms;
    
    Object.keys(algos).forEach(algoName => {
        const details = algos[algoName];
        const accPct = (details.accuracy * 100).toFixed(1);
        const isBest = algoName === bestAlgo;
        
        const row = document.createElement('div');
        row.className = `algo-bar-row ${isBest ? 'best' : ''}`;
        row.innerHTML = `
            <div class="algo-bar-label">
                <span>${algoName.replace(/_/g, ' ')} ${isBest ? '🏆' : ''}</span>
                <span>${accPct}%</span>
            </div>
            <div class="algo-bar-track">
                <div class="algo-bar-fill" style="width: ${accPct}%"></div>
            </div>
        `;
        barsContainer.appendChild(row);
    });
    
    // 2. Render report details for the best algorithm
    const bestMetrics = algos[bestAlgo];
    document.getElementById('md-accuracy').innerText = (bestMetrics.accuracy * 100).toFixed(1) + '%';
    document.getElementById('md-precision').innerText = (bestMetrics.precision * 100).toFixed(1) + '%';
    document.getElementById('md-recall').innerText = (bestMetrics.recall * 100).toFixed(1) + '%';
    document.getElementById('md-f1').innerText = (bestMetrics.f1 * 100).toFixed(1) + '%';
    
    // 3. Render 3x3 Confusion Matrix
    renderConfusionMatrix(metricsData.classes, bestMetrics.confusion_matrix);
}

function renderConfusionMatrix(classes, matrix) {
    const grid = document.getElementById('confusion-matrix-grid');
    grid.innerHTML = '';
    
    // Column headers row
    // Top-left empty header cell
    grid.appendChild(createCell('', 'matrix-cell label-axis'));
    classes.forEach(cls => {
        grid.appendChild(createCell(cls, 'matrix-cell label-axis'));
    });
    
    // Rows (Actual)
    for (let r = 0; r < 3; r++) {
        // Row label
        grid.appendChild(createCell(classes[r], 'matrix-cell label-axis'));
        
        for (let c = 0; c < 3; c++) {
            const val = matrix[r][c];
            const isDiagonal = r === c;
            const cellClass = `matrix-cell data-cell ${isDiagonal ? 'diagonal' : ''}`;
            grid.appendChild(createCell(val.toString(), cellClass));
        }
    }
}

function createCell(text, className) {
    const el = document.createElement('div');
    el.className = className;
    el.innerText = text;
    return el;
}
