export const deliveryTemplate = () => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Votre colis est en route</title>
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
      background-color: #27ae60;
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
    .delivery-info {
      background-color: #d5f4e6;
      border-left: 4px solid #27ae60;
      padding: 20px;
      margin: 20px 0;
      text-align: center;
    }
    .delivery-info h3 {
      margin: 0 0 15px 0;
      color: #27ae60;
      font-size: 20px;
    }
    .delivery-icon {
      font-size: 48px;
      margin: 15px 0;
    }
    .tracking-info {
      background-color: #f8f9fa;
      border: 1px solid #dee2e6;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .tracking-info h4 {
      margin: 0 0 10px 0;
      color: #2c3e50;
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
      <p>Votre colis est en route</p>
    </div>
    
    <div class="content">
      <h2>Bonjour {{userName}},</h2>
      <p>Excellente nouvelle ! Votre commande a ete expediee et est en route.</p>
      
      <div class="delivery-info">
        <div class="delivery-icon"> delivery</div>
        <h3>Livraison en cours</h3>
        <p>Commande #{{orderNumber}}</p>
        <p>{{message}}</p>
      </div>
      
      <div class="tracking-info">
        <h4>Informations de suivi</h4>
        <p>Vous pouvez suivre votre colis en temps reel en vous connectant a votre compte.</p>
        <p>Les informations de suivi seront mises a jour des que le colis passera par les differentes etapes de livraison.</p>
      </div>
      
      <p>Merci de votre patience. Nous esperons que vous serez satisfait de votre commande.</p>
    </div>
    
    <div class="footer">
      <p>Cet email a ete envoye automatiquement.</p>
      <p>&copy; 2026 SuGu. Tous droits reserves.</p>
    </div>
  </div>
</body>
</html>
`;
