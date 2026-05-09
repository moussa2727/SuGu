export interface StockAlertSummaryTemplateData {
  managerName?: string;
  products: Array<{
    name: string;
    reference?: string | null;
    stockQuantity: number;
  }>;
  companyName?: string;
}

export const stockAlertSummaryTemplate = (
  data: StockAlertSummaryTemplateData,
): string => `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Alerte stock</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #f5f7fb;
      color: #1f2937;
    }
    .container {
      width: 100%;
      max-width: 680px;
      margin: 0 auto;
      padding: 24px;
      box-sizing: border-box;
    }
    .card {
      background: #ffffff;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
    }
    .header {
      padding: 26px 24px;
      background-color: #eef2ff;
      border-bottom: 1px solid #dbeafe;
    }
    .header h1 {
      margin: 0;
      font-size: 22px;
      color: #1d4ed8;
    }
    .header p {
      margin: 8px 0 0;
      color: #475569;
      font-size: 14px;
    }
    .content {
      padding: 24px;
    }
    .intro {
      margin-bottom: 20px;
      color: #334155;
      line-height: 1.7;
    }
    .manager {
      margin-bottom: 20px;
      padding: 16px;
      border-left: 4px solid #2563eb;
      background: #eff6ff;
      color: #1e3a8a;
      border-radius: 10px;
    }
    .product-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 12px;
    }
    .product-table th,
    .product-table td {
      padding: 14px 12px;
      text-align: left;
      border-bottom: 1px solid #e2e8f0;
    }
    .product-table th {
      color: #0f172a;
      font-weight: 700;
      font-size: 13px;
    }
    .critical {
      color: #b91c1c;
      font-weight: 700;
    }
    .footer {
      padding: 24px;
      border-top: 1px solid #e2e8f0;
      background: #f8fafc;
      font-size: 13px;
      color: #475569;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <h1>Alerte de stock</h1>
        <p>Produits dont le stock est critique ou proche du seuil.</p>
      </div>
      <div class="content">
        <p class="intro">${data.managerName ? `Bonjour ${data.managerName},` : 'Bonjour,'} voici les articles dont le stock nécessite une attention urgente.</p>

        ${data.managerName ? `<div class="manager">Manager : <strong>${data.managerName}</strong>${data.companyName ? ` - ${data.companyName}` : ''}</div>` : ''}

        <table class="product-table">
          <thead>
            <tr>
              <th>Produit</th>
              <th>Référence</th>
              <th>Stock</th>
            </tr>
          </thead>
          <tbody>
            ${data.products
              .map(
                (product) => `
                  <tr>
                    <td>${product.name}</td>
                    <td>${product.reference || 'N/A'}</td>
                    <td class="critical">${product.stockQuantity} unités</td>
                  </tr>
                `,
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <div class="footer">
        <p>SuGu - Alerte stock automatique.</p>
        <p>Veuillez réapprovisionner rapidement pour éviter les ruptures.</p>
      </div>
    </div>
  </div>
</body>
</html>`;
