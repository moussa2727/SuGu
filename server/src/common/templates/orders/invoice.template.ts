// Facture générée après achat de manière automatique

export function generateInvoiceHTML(order: any): string {
  const date = new Date(order.createdAt).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Facture ${order.orderNumber}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background: #f5f5f0;
      padding: 40px 20px;
    }
    
    .invoice {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 24px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }
    
    /* Entête */
    .header {
      background: #2c3e2f;
      padding: 32px 40px;
      text-align: center;
    }
    
    .logo {
      font-size: 28px;
      font-weight: 500;
      letter-spacing: 2px;
      color: white;
      margin-bottom: 8px;
    }
    
    .logo span {
      font-weight: 300;
    }
    
    .subtitle {
      color: rgba(255, 255, 255, 0.7);
      font-size: 13px;
      letter-spacing: 1px;
    }
    
    .title {
      background: #e8e5dc;
      padding: 20px 40px;
      text-align: center;
      border-bottom: 1px solid #ddd8cc;
    }
    
    .title h1 {
      font-size: 24px;
      font-weight: 500;
      color: #2c3e2f;
      letter-spacing: 1px;
    }
    
    /* Corps */
    .content {
      padding: 32px 40px;
    }
    
    /* Infos */
    .info-section {
      display: flex;
      justify-content: space-between;
      margin-bottom: 32px;
      padding-bottom: 24px;
      border-bottom: 1px solid #e8e5dc;
    }
    
    .info-box {
      flex: 1;
    }
    
    .info-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #8b8b8b;
      margin-bottom: 8px;
    }
    
    .info-value {
      font-size: 14px;
      color: #2c3e2f;
      font-weight: 500;
    }
    
    .info-value.light {
      font-weight: 400;
      color: #555;
    }
    
    /* Tableau */
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 32px;
    }
    
    th {
      text-align: left;
      padding: 12px 0;
      border-bottom: 1px solid #e8e5dc;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #8b8b8b;
      font-weight: 500;
    }
    
    td {
      padding: 16px 0;
      border-bottom: 1px solid #f0eee8;
      font-size: 14px;
      color: #2c3e2f;
    }
    
    .product-name {
      font-weight: 500;
    }
    
    .supplier {
      color: #8b8b8b;
      font-size: 12px;
      margin-top: 4px;
    }
    
    .amount {
      text-align: right;
    }
    
    /* Total */
    .total-section {
      text-align: right;
      padding-top: 16px;
      border-top: 2px solid #e8e5dc;
    }
    
    .total-line {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 8px;
    }
    
    .total-label {
      font-size: 14px;
      color: #8b8b8b;
      width: 120px;
    }
    
    .total-amount {
      font-size: 24px;
      font-weight: 500;
      color: #2c3e2f;
      width: 140px;
      text-align: right;
    }
    
    /* Pied */
    .footer {
      background: #f8f7f4;
      padding: 24px 40px;
      text-align: center;
      border-top: 1px solid #e8e5dc;
      font-size: 11px;
      color: #8b8b8b;
    }
    
    @media (max-width: 600px) {
      .content { padding: 24px; }
      .header { padding: 24px; }
      .title { padding: 16px 24px; }
      .info-section { flex-direction: column; gap: 16px; }
      td, th { font-size: 12px; }
    }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div class="logo">SU<span>GU</span></div>
      <div class="subtitle">marketplace</div>
    </div>
    
    <div class="title">
      <h1>FACTURE</h1>
    </div>
    
    <div class="content">
      <div class="info-section">
        <div class="info-box">
          <div class="info-label">FACTURE N°</div>
          <div class="info-value">${escapeHtml(order.orderNumber)}</div>
        </div>
        <div class="info-box">
          <div class="info-label">DATE</div>
          <div class="info-value">${date}</div>
        </div>
        <div class="info-box">
          <div class="info-label">CLIENT</div>
          <div class="info-value">${escapeHtml(order.clientName)}</div>
          <div class="info-value light" style="font-size:12px;margin-top:4px">${escapeHtml(order.clientEmail)}</div>
        </div>
      </div>
      
      <table>
        <thead>
          <tr>
            <th>PRODUIT</th>
            <th>RÉF.</th>
            <th class="amount">QTÉ</th>
            <th class="amount">PRIX</th>
            <th class="amount">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${order.items
            .map(
              (item: any) => `
            <tr>
              <td>
                <div class="product-name">${escapeHtml(item.productName)}</div>
                <div class="supplier">${escapeHtml(item.companyName || 'Fournisseur')}</div>
              </td>
              <td>${escapeHtml(item.reference || '-')}</td>
              <td class="amount">${item.quantity}</td>
              <td class="amount">${item.unitPrice.toFixed(2)} €</td>
              <td class="amount">${(item.quantity * item.unitPrice).toFixed(2)} €</td>
            </tr>
          `,
            )
            .join('')}
        </tbody>
      </table>
      
      <div class="total-section">
        <div class="total-line">
          <span class="total-label">TOTAL TTC</span>
          <span class="total-amount">${order.totalAmount.toFixed(2)} €</span>
        </div>
      </div>
    </div>
    
    <div class="footer">
      SuGu Marketplace — Facture authentique<br>
      Conservée conformément à la réglementation
    </div>
  </div>
</body>
</html>`;

  function escapeHtml(str: string): string {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
