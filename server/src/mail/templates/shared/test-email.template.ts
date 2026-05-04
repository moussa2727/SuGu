export interface TestEmailTemplateData {
  sentAt: string;
  host: string;
  port: number;
  secure: boolean;
  fromEmail: string;
}

export const testEmailTemplate = (
  data: TestEmailTemplateData,
): string => `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Test configuration EMAIL</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background-color: #f8fafc;
      color: #111827;
    }
    .container {
      max-width: 640px;
      margin: 0 auto;
      padding: 24px;
    }
    .card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 13px 28px rgba(15, 23, 42, 0.08);
    }
    .header {
      background: #e0f2fe;
      padding: 24px;
      border-bottom: 1px solid #bae6fd;
    }
    .header h1 {
      margin: 0;
      font-size: 22px;
      color: #0f172a;
    }
    .body {
      padding: 24px;
    }
    .body p {
      margin: 0 0 12px;
      line-height: 1.7;
      color: #475569;
      font-size: 15px;
    }
    .details {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 18px;
      margin-top: 18px;
    }
    .details p {
      margin: 8px 0;
      font-size: 14px;
      color: #334155;
    }
    .footer {
      background: #f1f5f9;
      padding: 20px;
      text-align: center;
      color: #64748b;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div class="header">
        <h1>Test de configuration EMAIL</h1>
      </div>
      <div class="body">
        <p>Ce courriel confirme que votre configuration EMAIL fonctionne correctement.</p>
        <div class="details">
          <p><strong>Envoyé le :</strong> ${data.sentAt}</p>
          <p><strong>Hôte :</strong> ${data.host}:${data.port}</p>
          <p><strong>Connexion sécurisée :</strong> ${data.secure ? 'Oui' : 'Non'}</p>
          <p><strong>Expéditeur :</strong> ${data.fromEmail}</p>
        </div>
      </div>
      <div class="footer">
        <p>SuGu - Vérification de service</p>
      </div>
    </div>
  </div>
</body>
</html>`;
