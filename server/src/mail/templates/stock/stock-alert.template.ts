export interface StockAlertTemplateData {
  productName: string;
  productReference: string;
  currentStock: number;
  threshold: number;
  managerName?: string;
}

export const stockAlertTemplate = (data: StockAlertTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Alerte Stock Bas - ${data.productName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
      min-height: 100vh;
    }
    .container { 
      max-width: 600px; 
      margin: 0 auto; 
      background: white; 
      border-radius: 16px; 
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .header {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .header h1 { font-size: 28px; margin-bottom: 8px; }
    .header p { opacity: 0.9; font-size: 16px; }
    .content { padding: 30px; }
    .alert-badge {
      display: inline-block;
      background: #fef2f2;
      color: #dc2626;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 20px;
      border: 1px solid #fecaca;
    }
    .product-card {
      background: #f8fafc;
      border: 2px solid #e2e8f0;
      border-radius: 12px;
      padding: 24px;
      margin: 20px 0;
    }
    .product-name {
      font-size: 22px;
      font-weight: 700;
      color: #1e293b;
      margin-bottom: 16px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #e2e8f0;
    }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #64748b; font-weight: 500; }
    .detail-value { font-weight: 600; color: #334155; }
    .stock-critical { color: #dc2626; font-size: 24px; }
    .threshold { color: #f59e0b; }
    .cta-section {
      background: #f0fdf4;
      border: 2px solid #86efac;
      border-radius: 12px;
      padding: 20px;
      margin-top: 24px;
      text-align: center;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      text-decoration: none;
      padding: 14px 32px;
      border-radius: 8px;
      font-weight: 600;
      margin-top: 12px;
    }
    .footer {
      background: #f1f5f9;
      padding: 20px;
      text-align: center;
      color: #64748b;
      font-size: 14px;
    }
    .manager-info {
      background: #eff6ff;
      border-left: 4px solid #3b82f6;
      padding: 12px 16px;
      margin-bottom: 20px;
      border-radius: 0 8px 8px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚠️ Alerte Stock</h1>
      <p>Action requise pour votre inventaire</p>
    </div>
    
    <div class="content">
      <div class="alert-badge">STOCK CRITIQUE</div>
      
      ${data.managerName ? `<div class="manager-info"> Manager: <strong>${data.managerName}</strong></div>` : ''}
      
      <div class="product-card">
        <div class="product-name">${data.productName}</div>
        
        <div class="detail-row">
          <span class="detail-label">Référence:</span>
          <span class="detail-value">${data.productReference || 'N/A'}</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Stock Actuel:</span>
          <span class="detail-value stock-critical">${data.currentStock} unités</span>
        </div>
        
        <div class="detail-row">
          <span class="detail-label">Seuil Minimum:</span>
          <span class="detail-value threshold">${data.threshold} unités</span>
        </div>
      </div>
      
      <div class="cta-section">
        <p style="margin-bottom: 8px; color: #166534; font-weight: 600;">Veuillez réapprovisionner ce produit dès que possible.</p>
        <p style="color: #15803d; font-size: 14px;">Accédez à votre tableau de bord pour gérer les stocks.</p>
      </div>
    </div>
    
    <div class="footer">
      <p>Cet email a été envoyé automatiquement par SuGu</p>
      <p style="margin-top: 8px;">© 2026 SuGu - Gestion de Stock Intelligente</p>
    </div>
  </div>
</body>
</html>
`;
