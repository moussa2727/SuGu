export interface ReportTemplateData {
  title: string;
  type: string;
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
  sections: Array<{
    title: string;
    content: string;
    data?: Record<string, unknown>;
    charts?: Array<{
      title: string;
      type: string;
      data: Record<string, unknown>;
    }>;
  }>;
  summary: {
    keyFindings: string[];
    recommendations: string[];
    nextSteps: string[];
  };
  metadata: {
    generatedAt: Date;
    generatedBy: string;
    format: string;
    pages: number;
  };
}

export const reportTemplate = (data: ReportTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${data.title} - ${data.company.name}</title>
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
            max-width: 1000px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #28a745;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #28a745;
            margin: 0;
            font-size: 32px;
            font-weight: 600;
        }
        .report-info {
            text-align: center;
            color: #666;
            font-size: 16px;
            margin-bottom: 30px;
        }
        .section {
            margin-bottom: 40px;
            page-break-inside: avoid;
        }
        .section h2 {
            color: #28a745;
            border-bottom: 1px solid #28a745;
            padding-bottom: 10px;
            margin-bottom: 20px;
            font-size: 24px;
        }
        .section h3 {
            color: #333;
            margin-bottom: 15px;
            font-size: 18px;
        }
        .content-box {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 5px;
            margin-bottom: 20px;
        }
        .chart-placeholder {
            height: 300px;
            background: #e9ecef;
            border-radius: 5px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #666;
            margin-bottom: 20px;
        }
        .summary-section {
            background: #d4edda;
            border: 1px solid #c3e6cb;
            border-radius: 5px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .summary-section h3 {
            color: #155724;
            margin-top: 0;
        }
        .summary-section ul {
            margin: 0;
            padding-left: 20px;
        }
        .summary-section li {
            margin-bottom: 10px;
        }
        .recommendations {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 5px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .recommendations h3 {
            color: #856404;
            margin-top: 0;
        }
        .next-steps {
            background: #d1ecf1;
            border: 1px solid #bee5eb;
            border-radius: 5px;
            padding: 20px;
            margin-bottom: 20px;
        }
        .next-steps h3 {
            color: #0c5460;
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
            color: rgba(40, 167, 69, 0.05);
            font-weight: bold;
            pointer-events: none;
            z-index: 1000;
        }
        .page-break {
            page-break-before: always;
        }
    </style>
</head>
<body>
    <div class="watermark">LOGITRACK</div>
    <div class="container">
        <div class="header">
            <h1>${data.title}</h1>
            <div class="report-info">
                ${data.type} - ${data.period}<br>
                ${data.dateRange.start.toLocaleDateString('fr-FR')} au ${data.dateRange.end.toLocaleDateString('fr-FR')}
            </div>
        </div>

        <div class="section">
            <h2>Vue d'Ensemble</h2>
            <div class="content-box">
                <p>Ce rapport présente une analyse détaillée des performances pour la période du ${data.dateRange.start.toLocaleDateString('fr-FR')} au ${data.dateRange.end.toLocaleDateString('fr-FR')}.</p>
                <p>Les données ont été collectées et analysées par l'équipe LogiTrack pour fournir des informations précieuses sur les tendances et les performances.</p>
            </div>
        </div>

        ${data.sections
          .map(
            (section) => `
        <div class="section">
            <h2>${section.title}</h2>
            <div class="content-box">
                ${section.content}
            </div>
            ${
              section.charts
                ? section.charts
                    .map(
                      (chart) => `
                <div class="chart-placeholder">
                    ${chart.title}
                </div>
            `,
                    )
                    .join('')
                : ''
            }
        </div>
        `,
          )
          .join('')}

        <div class="summary-section">
            <h3>Conclusions Clés</h3>
            <ul>
                ${data.summary.keyFindings.map((finding) => `<li>${finding}</li>`).join('')}
            </ul>
        </div>

        <div class="recommendations">
            <h3>Recommandations</h3>
            <ul>
                ${data.summary.recommendations.map((rec) => `<li>${rec}</li>`).join('')}
            </ul>
        </div>

        <div class="next-steps">
            <h3>Prochaines Étapes</h3>
            <ul>
                ${data.summary.nextSteps.map((step) => `<li>${step}</li>`).join('')}
            </ul>
        </div>

        <div class="footer">
            <p>Généré le ${data.metadata.generatedAt.toLocaleDateString('fr-FR')} à ${data.metadata.generatedAt.toLocaleTimeString('fr-FR')}</p>
            <p>Généré par: ${data.metadata.generatedBy}</p>
            <p>Format: ${data.metadata.format} | Pages: ${data.metadata.pages}</p>
            <p>Rapport LogiTrack - ${data.company.name}</p>
            <p>Pour toute question, contactez-nous à ${data.company.email}</p>
        </div>
    </div>
</body>
</html>
`;
