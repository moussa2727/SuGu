export interface OrderStatusTemplateData {
  userName: string;
  orderNumber: string;
  status: string;
  message: string;
}

export const orderStatusTemplate = (
  data: OrderStatusTemplateData,
): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mise à jour de commande</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #f5f7fb;
      color: #111827;
    }
    .container {
      max-width: 700px;
      margin: 0 auto;
      padding: 24px;
      box-sizing: border-box;
    }
    .card {
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
    }
    .header {
      padding: 28px 24px;
      background-color: #eef2ff;
      border-bottom: 1px solid #dbeafe;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      color: #1e3a8a;
    }
    .body {
      padding: 32px 24px;
    }
    .body h2 {
      margin-top: 0;
      color: #0f172a;
      font-size: 20px;
    }
    .body p {
      color: #475569;
      line-height: 1.7;
      margin: 14px 0;
    }
    .order-info {
      background-color: #f8fafc;
      border-left: 4px solid #2563eb;
      padding: 20px;
      border-radius: 12px;
      margin: 24px 0;
    }
    .order-info h3 {
      margin: 0 0 10px 0;
      color: #0f172a;
      font-size: 18px;
    }
    .status-badge {
      display: inline-flex;
      align-items: center;
      padding: 8px 14px;
      background-color: #2563eb;
      color: white;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      margin: 10px 0;
    }
    .footer {
      padding: 24px;
      background-color: #f8fafc;
      text-align: center;
      color: #64748b;
      font-size: 14px;
    }
    .footer p {
      margin: 4px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <h1>SuGu</h1>
      </div>
      <div class="body">
        <h2>Bonjour ${data.userName},</h2>
        <p>Nous vous informons d'une mise à jour concernant votre commande.</p>
        <div class="order-info">
          <h3>Commande #${data.orderNumber}</h3>
          <div class="status-badge">${data.status}</div>
          <p>${data.message}</p>
        </div>
        <p>Vous pouvez suivre l'évolution de votre commande en vous connectant à votre compte.</p>
        <p>Merci pour votre confiance.</p>
      </div>
      <div class="footer">
        <p>Cet email a été envoyé automatiquement.</p>
        <p>&copy; 2026 SuGu. Tous droits réservés.</p>
      </div>
    </div>
  </div>
</body>
</html>
`;
