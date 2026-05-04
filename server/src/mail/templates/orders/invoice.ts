import { InvoiceTemplateData } from './types';

export const invoiceTemplate = (data: InvoiceTemplateData): string => {
  const itemsRows = data.items
    .map(
      (item) => `
        <tr>
          <td>${item.productName}</td>
          <td class="text-center">${item.quantity}</td>
          <td class="text-right">${item.unitPrice} MAD</td>
          <td class="text-right">${item.subtotal} MAD</td>
        </tr>
      `,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Facture ${data.invoiceNumber}</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      margin: 0;
      padding: 20px;
      background-color: #f5f7fb;
      line-height: 1.6;
      color: #111827;
    }
    .invoice-container {
      max-width: 800px;
      margin: 0 auto;
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
    }
    .invoice-header {
      background-color: #1e293b;
      color: white;
      padding: 30px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .company-info h1 {
      margin: 0 0 5px 0;
      font-size: 28px;
      font-weight: 700;
    }
    .company-info p {
      margin: 0;
      opacity: 0.85;
    }
    .invoice-details {
      text-align: right;
    }
    .invoice-details h2 {
      margin: 0 0 5px 0;
      font-size: 22px;
      font-weight: 700;
    }
    .invoice-details p {
      margin: 0;
      opacity: 0.85;
    }
    .invoice-body {
      padding: 36px;
    }
    .section-title {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 14px;
      border-bottom: 2px solid #c7d2fe;
      padding-bottom: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 22px;
      margin-bottom: 32px;
    }
    .info-box {
      background-color: #f8fafc;
      padding: 20px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
    }
    .info-box h4 {
      margin: 0 0 10px 0;
      color: #2563eb;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .info-box p {
      margin: 6px 0;
      color: #334155;
      font-size: 14px;
    }
    .invoice-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
    }
    .invoice-table th,
    .invoice-table td {
      padding: 14px 14px;
      border-bottom: 1px solid #e2e8f0;
    }
    .invoice-table th {
      background-color: #e0e7ff;
      color: #1e293b;
      font-size: 13px;
      font-weight: 700;
      text-align: left;
    }
    .invoice-table td {
      color: #334155;
      font-size: 14px;
    }
    .invoice-table .text-right {
      text-align: right;
    }
    .invoice-table .text-center {
      text-align: center;
    }
    .totals-section {
      margin-left: auto;
      width: 320px;
      background-color: #f8fafc;
      padding: 24px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 12px;
      font-size: 14px;
      color: #111827;
    }
    .total-row.final {
      font-size: 16px;
      font-weight: 700;
      border-top: 2px solid #c7d2fe;
      padding-top: 14px;
      margin-top: 16px;
    }
    .invoice-footer {
      background-color: #eef2ff;
      padding: 22px 30px;
      text-align: center;
      color: #475569;
      font-size: 13px;
    }
    .invoice-footer p {
      margin: 8px 0;
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <div class="invoice-header">
      <div class="company-info">
        <h1>SuGu</h1>
        <p>Votre plateforme e-commerce de confiance</p>
      </div>
      <div class="invoice-details">
        <h2>FACTURE</h2>
        <p>${data.invoiceNumber}</p>
        <p>${data.date.toLocaleDateString('fr-FR')}</p>
      </div>
    </div>
    <div class="invoice-body">
      <div class="section-title">Informations client</div>
      <div class="info-grid">
        <div class="info-box">
          <h4>Client</h4>
          <p><strong>${data.clientName}</strong></p>
          <p>${data.clientEmail}</p>
          <p>${data.clientPhone ?? ''}</p>
        </div>
        <div class="info-box">
          <h4>Commande</h4>
          <p><strong>Numéro :</strong> ${data.orderNumber}</p>
          <p><strong>Date :</strong> ${data.orderDate.toLocaleDateString('fr-FR')}</p>
        </div>
      </div>
      <div class="section-title">Détails des articles</div>
      <table class="invoice-table">
        <thead>
          <tr>
            <th>Produit</th>
            <th class="text-center">Quantité</th>
            <th class="text-right">Prix unitaire</th>
            <th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>
      <div class="totals-section">
        <div class="total-row">
          <span>Sous-total :</span>
          <span>${data.subtotal} MAD</span>
        </div>
        <div class="total-row">
          <span>Livraison :</span>
          <span>${data.shippingCost} MAD</span>
        </div>
        <div class="total-row">
          <span>Taxes :</span>
          <span>${data.taxAmount} MAD</span>
        </div>
        ${data.discount ? `<div class="total-row" style="color: #b91c1c;"><span>Remise :</span><span>-${data.discount} MAD</span></div>` : ''}
        <div class="total-row final">
          <span>TOTAL :</span>
          <span>${data.total} MAD</span>
        </div>
      </div>
    </div>
    <div class="invoice-footer">
      <p>Merci de votre confiance !</p>
      <p>Cette facture a été générée automatiquement et est valide sans signature.</p>
      <p>&copy; 2026 SuGu. Tous droits réservés.</p>
    </div>
  </div>
</body>
</html>`;
};
