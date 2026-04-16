export interface MetricsTemplateData {
  title: string;
  period: string;
  dateRange: {
    start: Date;
    end: Date;
  };
  user: {
    name: string;
    email: string;
    role: string;
  };
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
  metrics: {
    performance: {
      kpi: string;
      value: number;
      target: number;
      unit: string;
      trend: 'up' | 'down' | 'stable';
      change: number;
    }[];
    efficiency: {
      category: string;
      score: number;
      maxScore: number;
      description: string;
    }[];
    benchmarks: {
      metric: string;
      current: number;
      previous: number;
      target: number;
      industry: number;
    }[];
    alerts: Array<{
      type: 'warning' | 'critical' | 'info';
      message: string;
      metric: string;
      value: number;
      threshold: number;
    }>;
  };
  summary: {
    overallScore: number;
    improvements: string[];
    achievements: string[];
  };
}

export const metricsTemplate = (data: MetricsTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Métriques - ${data.title}</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #6f42c1;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #6f42c1;
            margin: 0;
            font-size: 32px;
            font-weight: 600;
        }
        .period-info {
            text-align: center;
            color: #666;
            font-size: 16px;
            margin-bottom: 30px;
        }
        .summary-score {
            text-align: center;
            margin-bottom: 40px;
        }
        .score-circle {
            width: 150px;
            height: 150px;
            border-radius: 50%;
            background: linear-gradient(135deg, #6f42c1 0%, #8b5cf6 100%);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px;
            font-size: 48px;
            font-weight: bold;
        }
        .score-label {
            font-size: 18px;
            color: #666;
        }
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        .metric-card {
            background: white;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
        }
        .metric-name {
            font-size: 14px;
            color: #666;
            margin-bottom: 10px;
        }
        .metric-value {
            font-size: 32px;
            font-weight: bold;
            color: #333;
            margin-bottom: 10px;
        }
        .metric-target {
            font-size: 12px;
            color: #666;
            margin-bottom: 10px;
        }
        .metric-trend {
            font-size: 14px;
            font-weight: bold;
        }
        .trend-up {
            color: #28a745;
        }
        .trend-down {
            color: #dc3545;
        }
        .trend-stable {
            color: #ffc107;
        }
        .efficiency-section {
            margin-bottom: 40px;
        }
        .efficiency-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
        }
        .efficiency-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
        }
        .efficiency-score {
            font-size: 24px;
            font-weight: bold;
            color: #6f42c1;
            margin-bottom: 10px;
        }
        .efficiency-label {
            font-size: 14px;
            color: #666;
            margin-bottom: 5px;
        }
        .efficiency-description {
            font-size: 12px;
            color: #999;
        }
        .benchmarks-section {
            margin-bottom: 40px;
        }
        .benchmark-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        .benchmark-table th,
        .benchmark-table td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #ddd;
        }
        .benchmark-table th {
            background: #6f42c1;
            color: white;
            font-weight: bold;
        }
        .alerts-section {
            margin-bottom: 40px;
        }
        .alert-card {
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .alert-warning {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            color: #856404;
        }
        .alert-critical {
            background: #f8d7da;
            border: 1px solid #f5c6cb;
            color: #721c24;
        }
        .alert-info {
            background: #d1ecf1;
            border: 1px solid #bee5eb;
            color: #0c5460;
        }
        .improvements-section {
            background: #d4edda;
            border: 1px solid #c3e6cb;
            border-radius: 5px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .improvements-section h3 {
            color: #155724;
            margin-top: 0;
        }
        .achievements-section {
            background: #cce5ff;
            border: 1px solid #b3d7ff;
            border-radius: 5px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .achievements-section h3 {
            color: #004085;
            margin-top: 0;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 12px;
            color: #666;
        }
        .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 120px;
            color: rgba(111, 66, 193, 0.05);
            font-weight: bold;
            pointer-events: none;
            z-index: 1000;
        }
    </style>
</head>
<body>
    <div class="watermark">LOGITRACK</div>
    <div class="container">
        <div class="header">
            <h1>Métriques de Performance</h1>
            <div class="period-info">
                ${data.period} - ${data.dateRange.start.toLocaleDateString('fr-FR')} au ${data.dateRange.end.toLocaleDateString('fr-FR')}
            </div>
        </div>

        <div class="summary-score">
            <div class="score-circle">${data.summary.overallScore}%</div>
            <div class="score-label">Score de Performance Global</div>
        </div>

        <div class="metrics-grid">
            ${data.metrics.performance
              .map(
                (metric) => `
                <div class="metric-card">
                    <div class="metric-name">${metric.kpi}</div>
                    <div class="metric-value">${metric.value} ${metric.unit}</div>
                    <div class="metric-target">Objectif: ${metric.target} ${metric.unit}</div>
                    <div class="metric-trend trend-${metric.trend}">
                        ${metric.trend === 'up' ? '↑' : metric.trend === 'down' ? '↓' : '→'} ${metric.change}%
                    </div>
                </div>
            `,
              )
              .join('')}
        </div>

        <div class="efficiency-section">
            <h2>Efficacité Opérationnelle</h2>
            <div class="efficiency-grid">
                ${data.metrics.efficiency
                  .map(
                    (efficiency) => `
                    <div class="efficiency-card">
                        <div class="efficiency-score">${efficiency.score}/${efficiency.maxScore}</div>
                        <div class="efficiency-label">${efficiency.category}</div>
                        <div class="efficiency-description">${efficiency.description}</div>
                    </div>
                `,
                  )
                  .join('')}
            </div>
        </div>

        <div class="benchmarks-section">
            <h2>Benchmarks</h2>
            <table class="benchmark-table">
                <thead>
                    <tr>
                        <th>Métrique</th>
                        <th>Actuel</th>
                        <th>Précédent</th>
                        <th>Objectif</th>
                        <th>Industrie</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.metrics.benchmarks
                      .map(
                        (benchmark) => `
                        <tr>
                            <td>${benchmark.metric}</td>
                            <td>${benchmark.current}</td>
                            <td>${benchmark.previous}</td>
                            <td>${benchmark.target}</td>
                            <td>${benchmark.industry}</td>
                        </tr>
                    `,
                      )
                      .join('')}
                </tbody>
            </table>
        </div>

        ${
          data.metrics.alerts.length > 0
            ? `
        <div class="alerts-section">
            <h2>Alertes</h2>
            ${data.metrics.alerts
              .map(
                (alert) => `
                <div class="alert-card alert-${alert.type}">
                    <span>${alert.type === 'warning' ? 'Attention' : alert.type === 'critical' ? 'Critique' : 'Info'}</span>
                    <div>
                        <strong>${alert.message}</strong><br>
                        <small>${alert.metric}: ${alert.value} (seuil: ${alert.threshold})</small>
                    </div>
                </div>
            `,
              )
              .join('')}
        </div>
        `
            : ''
        }

        <div class="improvements-section">
            <h3>Améliorations Recommandées</h3>
            <ul>
                ${data.summary.improvements.map((improvement) => `<li>${improvement}</li>`).join('')}
            </ul>
        </div>

        <div class="achievements-section">
            <h3>Réalisations</h3>
            <ul>
                ${data.summary.achievements.map((achievement) => `<li>${achievement}</li>`).join('')}
            </ul>
        </div>

        <div class="footer">
            <p>Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
            <p>Métriques LogiTrack - ${data.company.name}</p>
            <p>Pour toute question, contactez-nous à ${data.company.email}</p>
        </div>
    </div>
</body>
</html>
`;
