export const stockAlertTemplate = () => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Alerte de stock</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      margin: 0;
      padding: 0;
      background-color: #f5f5f5;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .header {
      background-color: #e67e22;
      color: white;
      padding: 30px 20px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      padding: 40px 30px;
    }
    .alert-box {
      background-color: #fef5e7;
      border: 2px solid #e67e22;
      border-radius: 8px;
      padding: 25px;
      margin: 20px 0;
      text-align: center;
    }
    .alert-icon {
      font-size: 48px;
      color: #e67e22;
      margin-bottom: 15px;
    }
    .alert-box h3 {
      margin: 0 0 15px 0;
      color: #e67e22;
      font-size: 20px;
    }
    .stock-info {
      background-color: #f8f9fa;
      border-left: 4px solid #e67e22;
      padding: 20px;
      margin: 20px 0;
    }
    .stock-info h4 {
      margin: 0 0 10px 0;
      color: #2c3e50;
    }
    .stock-level {
      font-size: 24px;
      font-weight: 600;
      color: #e74c3c;
      margin: 10px 0;
    }
    .action-buttons {
      text-align: center;
      margin: 30px 0;
    }
    .action-button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #e67e22;
      color: white;
      text-decoration: none;
      border-radius: 5px;
      font-weight: 600;
      margin: 0 10px;
    }
    .footer {
      background-color: #ecf0f1;
      padding: 20px 30px;
      text-align: center;
      color: #7f8c8d;
      font-size: 14px;
    }
    .footer p {
      margin: 5px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>SuGu</h1>
      <p>Alerte de stock</p>
    </div>
    
    <div class="content">
      <h2>Bonjour {{userName}},</h2>
      <p>Une alerte de stock a ete detectee pour vos produits.</p>
      
      <div class="alert-box">
        <div class="alert-icon">warning</div>
        <h3>Stock Critique</h3>
        <p>{{message}}</p>
      </div>
      
      <div class="stock-info">
        <h4>Details du stock</h4>
        <p><strong>Produit:</strong> {{productName}}</p>
        <p><strong>Stock actuel:</strong></p>
        <div class="stock-level">{{currentStock}} unite{{currentStock plural 's'}}</div>
        <p><strong>Seuil d'alerte:</strong> {{threshold}} unite{{threshold plural 's'}}</p>
      </div>
      
      <div class="action-buttons">
        <a href="#" class="action-button">Voir le produit</a>
        <a href="#" class="action-button">Reapprovisionner</a>
      </div>
      
      <p>Nous vous recommandons de reapprovisionner ce produit des que possible pour eviter toute rupture de stock.</p>
      <p>Une gestion proactive du stock vous permettra de maintenir un service optimal a vos clients.</p>
    </div>
    
    <div class="footer">
      <p>Cet email a ete envoye automatiquement.</p>
      <p>&copy; 2026 SuGu. Tous droits reserves.</p>
    </div>
  </div>
</body>
</html>
`;
