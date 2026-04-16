export interface DashboardTemplateData {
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
    totalUsers: number;
    activeUsers: number;
    totalRevenue: number;
    totalOrders: number;
    totalDeliveries: number;
    completedDeliveries: number;
    averageDeliveryTime: number;
    revenueGrowth: number;
    userGrowth: number;
    topServices: Array<{
      name: string;
      count: number;
      revenue: number;
    }>;
    recentActivity: Array<{
      type: string;
      description: string;
      timestamp: Date;
      user: string;
    }>;
  };
  charts: {
    revenueChart: Array<{
      date: string;
      revenue: number;
      orders: number;
    }>;
    userGrowthChart: Array<{
      date: string;
      users: number;
      activeUsers: number;
    }>;
    deliveryPerformanceChart: Array<{
      date: string;
      averageTime: number;
      completedRate: number;
    }>;
  };
}

export const dashboardTemplate = (data: DashboardTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tableau de Bord - ${data.title}</title>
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
            border-bottom: 2px solid #17a2b8;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #17a2b8;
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
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .metric-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
        }
        .metric-card h3 {
            margin: 0 0 10px 0;
            font-size: 24px;
            font-weight: 600;
        }
        .metric-value {
            font-size: 32px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .metric-label {
            font-size: 14px;
            opacity: 0.9;
        }
        .metric-change {
            font-size: 12px;
            margin-top: 5px;
        }
        .metric-change.positive {
            color: #d4edda;
        }
        .metric-change.negative {
            color: #f8d7da;
        }
        .charts-section {
            margin-top: 40px;
        }
        .chart-container {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            margin-bottom: 20px;
        }
        .chart-title {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 15px;
            color: #333;
        }
        .revenue-chart {
            height: 400px;
        }
        .top-services {
            margin-top: 30px;
        }
        .service-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 5px;
            margin-bottom: 10px;
        }
        .service-name {
            font-weight: 500;
            color: #333;
        }
        .service-stats {
            display: flex;
            gap: 15px;
            align-items: center;
            font-size: 14px;
            color: #666;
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
            color: rgba(23, 162, 184, 0.05);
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
            <h1>Tableau de Bord</h1>
            <div class="period-info">
                ${data.period} - ${data.dateRange.start.toLocaleDateString('fr-FR')} au ${data.dateRange.end.toLocaleDateString('fr-FR')}
            </div>
        </div>

        <div class="metrics-grid">
            <div class="metric-card">
                <h3>Utilisateurs</h3>
                <div class="metric-value">${data.metrics.totalUsers.toLocaleString()}</div>
                <div class="metric-label">Total</div>
                <div class="metric-change positive">+${data.metrics.userGrowth}%</div>
            </div>
            <div class="metric-card">
                <h3>Utilisateurs Actifs</h3>
                <div class="metric-value">${data.metrics.activeUsers.toLocaleString()}</div>
                <div class="metric-label">Actifs</div>
                <div class="metric-change positive">+${data.metrics.userGrowth}%</div>
            </div>
            <div class="metric-card">
                <h3>Revenu Total</h3>
                <div class="metric-value">${data.metrics.totalRevenue.toLocaleString()} MAD</div>
                <div class="metric-label">Total</div>
                <div class="metric-change positive">+${data.metrics.revenueGrowth}%</div>
            </div>
            <div class="metric-card">
                <h3>Commandes</h3>
                <div class="value">${data.metrics.totalOrders.toLocaleString()}</div>
                <div class="metric-label">Total</div>
                <div class="metric-change positive">+${data.metrics.totalOrders}%</div>
            </div>
            <div class="metric-card">
                <h3>Livraisons</h3>
                <div class="value">${data.metrics.totalDeliveries.toLocaleString()}</div>
                <div class="metric-label">Total</div>
                <div class="metric-change positive">+${data.metrics.totalDeliveries}%</div>
            </div>
            <div class="metric-card">
                <h3>Livraisons Complétées</h3>
                <div class="value">${data.metrics.completedDeliveries.toLocaleString()}</div>
                <div class="metric-label">Complétées</div>
                <div class="metric-change positive">+${data.metrics.completedDeliveries}%</div>
            </div>
            <div class="metric-card">
                <h3>Temps Moyen</h3>
                <div class="value">${data.metrics.averageDeliveryTime} min</div>
                <div class="metric-label">Minutes</div>
                <div class="metric-change ${data.metrics.averageDeliveryTime >= 0 ? 'positive' : 'negative'}">
                    ${data.metrics.averageDeliveryTime >= 0 ? '+' : ''}${data.metrics.averageDeliveryTime}%
                </div>
            </div>
        </div>

        <div class="charts-section">
            <div class="chart-container">
                <h3 class="chart-title">Evolution du Revenu</h3>
                <div class="revenue-chart">
                    <!-- Le graphique sera généré côté client -->
                    <div style="height: 400px; display: flex; align-items: center; justify-content: center;">
                        <div style="text-align: center; color: #666;">
                            Graphique du revenu pour la période ${data.period}
                        </div>
                    </div>
                </div>
            </div>

            <div class="chart-container">
                <h3 class="chart-title">Croissance des Utilisateurs</h3>
                <div class="revenue-chart">
                    <div style="height: 400px; display: flex; align-items: center; justify-content: center;">
                        <div style="text-align: center; color: #666;">
                            Graphique de croissance des utilisateurs pour la période ${data.period}
                        </div>
                    </div>
                </div>
            </div>

            <div class="chart-container">
                <h3 class="chart-title">Performance des Livraisons</h3>
                <div class="revenue-chart">
                    <div style="height: 400px; display: flex; align-items: center; justify-content: center;">
                        <div style="text-align: center; color: #666;">
                            Graphique de performance des livraisons pour la période ${data.period}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="top-services">
            <h3>Services Populaires</h3>
            ${data.metrics.topServices
              .map(
                (service) => `
                <div class="service-item">
                    <span class="service-name">${service.name}</span>
                    <div class="service-stats">
                        <span>${service.count} commandes</span>
                        <span>${service.revenue.toLocaleString()} MAD</span>
                    </div>
                </div>
            `,
              )
              .join('')}
        </div>

        <div class="recent-activity">
            <h3>Activité Récente</h3>
            ${data.metrics.recentActivity
              .map(
                (activity) => `
                <div class="activity-item">
                    <span style="color: #666;">${activity.timestamp.toLocaleDateString('fr-FR')}</span>
                    <span style="color: #333;">${activity.user}</span>
                    <span style="color: #17a2b8;">${activity.type}</span>
                    <span>${activity.description}</span>
                </div>
            `,
              )
              .join('')}
        </div>

        <div class="footer">
            <p>Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
            <p>Tableau de bord LogiTrack - ${data.company.name}</p>
            <p>Pour toute question, contactez-nous à ${data.company.email}</p>
        </div>
    </div>
</body>
</html>
`;
