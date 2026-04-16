export interface ReviewTemplateData {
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
  reviews: {
    totalReviews: number;
    averageRating: number;
    ratingDistribution: {
      5: number;
      4: number;
      3: number;
      2: number;
      1: number;
    };
    categories: Array<{
      name: string;
      averageRating: number;
      reviewCount: number;
    }>;
    recentReviews: Array<{
      id: string;
      customerName: string;
      rating: number;
      comment: string;
      date: Date;
      service: string;
      helpful: number;
      verified: boolean;
    }>;
    trends: {
      ratingTrend: 'up' | 'down' | 'stable';
      reviewVolumeTrend: 'up' | 'down' | 'stable';
      averageResponseTime: number;
    };
  };
  summary: {
    topRatedServices: Array<{
      service: string;
      rating: number;
      reviews: number;
    }>;
    improvements: string[];
    achievements: string[];
  };
}

export const reviewTemplate = (data: ReviewTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Avis - ${data.title}</title>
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
            border-bottom: 2px solid #ffc107;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #ffc107;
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
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        .summary-card {
            background: linear-gradient(135deg, #ffc107 0%, #ffca28 100%);
            color: #333;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
        }
        .summary-card h3 {
            margin: 0 0 10px 0;
            font-size: 16px;
            font-weight: 500;
        }
        .summary-value {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .summary-label {
            font-size: 12px;
            opacity: 0.9;
        }
        .rating-stars {
            font-size: 24px;
            color: #ffc107;
            margin-bottom: 10px;
        }
        .rating-distribution {
            margin-bottom: 40px;
        }
        .rating-bar {
            display: flex;
            align-items: center;
            margin-bottom: 10px;
        }
        .rating-label {
            width: 60px;
            font-weight: bold;
        }
        .rating-progress {
            flex: 1;
            height: 20px;
            background: #e9ecef;
            border-radius: 10px;
            overflow: hidden;
            margin: 0 10px;
        }
        .rating-fill {
            height: 100%;
            background: #17a2b8;
            transition: width 0.3s ease;
        }
        .rating-count {
            width: 50px;
            text-align: right;
            font-weight: bold;
        }
        .category-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
        }
        .category-table th {
            background: #17a2b8;
            color: white;
            padding: 12px;
            text-align: left;
            font-weight: bold;
        }
        .category-table td {
            padding: 12px;
            border-bottom: 1px solid #e5e7eb;
        }
        .category-table tr:nth-child(even) {
            background: #f8f9fa;
        }
        .recent-reviews {
            margin-bottom: 30px;
        }
        .review-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 15px;
            border-left: 4px solid #17a2b8;
        }
        .review-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
        }
        .reviewer-name {
            font-weight: bold;
            color: #17a2b8;
        }
        .review-rating {
            color: #ffc107;
            font-size: 16px;
        }
        .review-date {
            color: #666;
            font-size: 12px;
        }
        .review-content {
            margin-bottom: 10px;
            line-height: 1.6;
        }
        .review-category {
            display: inline-block;
            background: #17a2b8;
            color: white;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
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
            <h1>Rapport d'Avis</h1>
            <p>${data.title}</p>
            <p>Période: ${data.period}</p>
            <p>${data.dateRange.start.toLocaleDateString('fr-FR')} - ${data.dateRange.end.toLocaleDateString('fr-FR')}</p>
        </div>

        <div class="section">
            <h2 class="section-title">Vue d'ensemble</h2>
            <div class="metrics-grid">
                <div class="metric-card">
                    <div class="metric-value">${data.reviews.totalReviews}</div>
                    <div class="metric-label">Total des avis</div>
                </div>
                <div class="metric-card">
                    <div class="metric-value">${data.reviews.averageRating.toFixed(1)}</div>
                    <div class="metric-label">Note moyenne</div>
                </div>
                <div class="metric-card">
                    <div class="metric-value">${data.reviews.categories.length}</div>
                    <div class="metric-label">Catégories</div>
                </div>
                <div class="metric-card">
                    <div class="metric-value">${data.reviews.recentReviews.length}</div>
                    <div class="metric-label">Avis récents</div>
                </div>
            </div>
        </div>

        <div class="section">
            <h2 class="section-title">� Distribution des notes</h2>
            <div class="rating-distribution">
                ${[5, 4, 3, 2, 1]
                  .map(
                    (rating) => `
                    <div class="rating-bar">
                        <div class="rating-label">${rating} ⭐</div>
                        <div class="rating-progress">
                            <div class="rating-fill" style="width: ${(data.reviews.ratingDistribution[rating as keyof typeof data.reviews.ratingDistribution] / data.reviews.totalReviews) * 100}%"></div>
                        </div>
                        <div class="rating-count">${data.reviews.ratingDistribution[rating as keyof typeof data.reviews.ratingDistribution]}</div>
                    </div>
                `,
                  )
                  .join('')}
            </div>
        </div>

        <div class="section">
            <h2 class="section-title">Avis par catégorie</h2>
            <table class="category-table">
                <thead>
                    <tr>
                        <th>Catégorie</th>
                        <th>Nombre d'avis</th>
                        <th>Note moyenne</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.reviews.categories
                      .map(
                        (category) => `
                        <tr>
                            <td>${category.name}</td>
                            <td>${category.reviewCount}</td>
                            <td>${category.averageRating.toFixed(1)} / 5</td>
                        </tr>
                    `,
                      )
                      .join('')}
                </tbody>
            </table>
        </div>

        <div class="section">
            <h2 class="section-title">Avis récents</h2>
            <div class="recent-reviews">
                ${data.reviews.recentReviews
                  .slice(0, 5)
                  .map(
                    (review) => `
                    <div class="review-card">
                        <div class="review-header">
                            <div>
                                <div class="reviewer-name">${review.customerName}</div>
                                <div class="review-date">${review.date.toLocaleDateString('fr-FR')}</div>
                            </div>
                            <div>
                                <div class="review-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</div>
                            </div>
                        </div>
                        <div class="review-content">${review.comment}</div>
                        <div class="review-category">${review.service}</div>
                    </div>
                `,
                  )
                  .join('')}
            </div>
        </div>

        <div class="section">
            <h2 class="section-title">Tendances</h2>
            <div class="trends-grid">
                <div class="trend-card">
                    <div class="trend-value trend-${data.reviews.trends.ratingTrend}">
                        ${
                          data.reviews.trends.ratingTrend === 'up'
                            ? '↑ Amélioration'
                            : data.reviews.trends.ratingTrend === 'down'
                              ? '↓ Baisse'
                              : '→ Stable'
                        }
                    </div>
                    <div class="trend-label">Tendance des notes</div>
                </div>
                <div class="trend-card">
                    <div class="trend-value trend-${data.reviews.trends.reviewVolumeTrend}">
                        ${
                          data.reviews.trends.reviewVolumeTrend === 'up'
                            ? '↑ Augmentation'
                            : data.reviews.trends.reviewVolumeTrend === 'down'
                              ? '↓ Diminution'
                              : '→ Stable'
                        }
                    </div>
                    <div class="trend-label">Volume d'avis</div>
                </div>
            </div>
        </div>

        <div class="improvements">
            <h3>Points d'Amélioration</h3>
            <ul>
                ${data.summary.improvements.map((improvement) => `<li>${improvement}</li>`).join('')}
            </ul>
        </div>

        <div class="achievements">
            <h3>Réalisations</h3>
            <ul>
                ${data.summary.achievements.map((achievement) => `<li>${achievement}</li>`).join('')}
            </ul>
        </div>

        <div class="footer">
            <p>Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
            <p>Avis LogiTrack - ${data.company.name}</p>
            <p>Pour toute question, contactez-nous à ${data.company.email}</p>
        </div>
    </div>
</body>
</html>
`;
