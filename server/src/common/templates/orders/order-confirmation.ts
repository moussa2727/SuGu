export interface OrderConfirmationTemplateData {
  clientName?: string;
  orderNumber: string;
  totalAmount: number;
  orderUrl?: string;
  companyName?: string;
}

export const orderConfirmationTemplate = (
  data: OrderConfirmationTemplateData,
): string => `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmation de commande #${data.orderNumber}</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #f4f7fb;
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
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
      box-shadow: 0 8px 30px rgba(15, 23, 42, 0.06);
    }
    .header {
      background-color: #1e293b;
      color: #ffffff;
      padding: 28px 24px;
      text-align: left;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      letter-spacing: 0.01em;
    }
    .header p {
      margin: 8px 0 0;
      color: #cbd5e1;
      font-size: 14px;
    }
    .body {
      padding: 28px 24px 32px;
    }
    .body h2 {
      margin: 0 0 16px;
      font-size: 20px;
      color: #0f172a;
    }
    .summary {
      display: grid;
      gap: 14px;
      margin: 24px 0;
    }
    .summary-item {
      display: flex;
      justify-content: space-between;
      background: #f8fafc;
      padding: 16px 18px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
    }
    .summary-item span {
      color: #475569;
      font-size: 14px;
    }
    .summary-item strong {
      color: #0f172a;
      font-weight: 600;
    }
    .cta {
      margin-top: 32px;
      text-align: center;
    }
    .cta a {
      display: inline-block;
      padding: 14px 28px;
      border-radius: 10px;
      background-color: #2563eb;
      color: #ffffff;
      text-decoration: none;
      font-weight: 600;
    }
    .footer {
      margin-top: 30px;
      color: #64748b;
      font-size: 13px;
      line-height: 1.7;
      text-align: center;
    }
    .invoice-note {
      margin-top: 18px;
      color: #b91c1c;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <h1>Commande confirmée</h1>
        <p>Merci pour votre achat chez ${data.companyName ?? 'SuGu'}.</p>
      </div>
      <div class="body">
        <h2>Bonjour ${data.clientName || 'client'},</h2>
        <p>Votre commande <strong>#${data.orderNumber}</strong> a bien été enregistrée.</p>
        <div class="summary">
          <div class="summary-item">
            <span>Montant total</span>
            <strong>${data.totalAmount} MAD</strong>
          </div>
          <div class="summary-item">
            <span>Référence de commande</span>
            <strong>${data.orderNumber}</strong>
          </div>
        </div>

        ${data.orderUrl ? `<div class="cta"><a href="${data.orderUrl}">Voir le détail de votre commande</a></div>` : ''}

        <p class="invoice-note">Nous préparons votre facture au format HTML. Vous la recevrez dans une seconde notification.</p>
      </div>
    </div>
    <div class="footer">
      <p>SuGu - Service de commandes</p>
      <p>Si vous avez des questions, contactez-nous via votre espace client.</p>
    </div>
  </div>
</body>
</html>`;
