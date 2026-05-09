import { SystemTemplateData } from './types';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const systemTemplate = (_data: SystemTemplateData) => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Notification systeme</title>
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
      background-color: #34495e;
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
    .notification-box {
      background-color: #ecf0f1;
      border-left: 4px solid #34495e;
      padding: 25px;
      margin: 20px 0;
    }
    .notification-box h3 {
      margin: 0 0 15px 0;
      color: #34495e;
      font-size: 20px;
    }
    .notification-icon {
      font-size: 36px;
      color: #34495e;
      margin-bottom: 15px;
    }
    .message-content {
      background-color: #ffffff;
      border: 1px solid #dee2e6;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
      line-height: 1.6;
    }
    .action-required {
      background-color: #fff3cd;
      border: 1px solid #ffeaa7;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .action-required h4 {
      margin: 0 0 10px 0;
      color: #856404;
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
      <p>Notification systeme</p>
    </div>
    
    <div class="content">
      <h2>Bonjour {{userName}},</h2>
      
      <div class="notification-box">
        <div class="notification-icon">notifications</div>
        <h3>{{title}}</h3>
      </div>
      
      <div class="message-content">
        <p>{{message}}</p>
      </div>
      
      {{#if actionRequired}}
      <div class="action-required">
        <h4>Action requise</h4>
        <p>{{actionRequired}}</p>
      </div>
      {{/if}}
      
      <p>Cette notification vous a ete envoyee pour vous informer d'un evenement important concernant votre compte ou vos activites sur la plateforme.</p>
      
      {{#if hasSupportLink}}
      <p>Si vous avez des questions ou besoin d'assistance, n'hesitez pas a contacter notre equipe de support.</p>
      {{/if}}
    </div>
    
    <div class="footer">
      <p>Cet email a ete envoye automatiquement.</p>
      <p>&copy; 2026 SuGu. Tous droits reserves.</p>
    </div>
  </div>
</body>
</html>
`;
