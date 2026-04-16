export interface ReceiptTemplateData {
  receiptNumber: string;
  transactionId: string;
  date: Date;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: string;
  client: {
    name: string;
    email: string;
  };
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
  description: string;
  metadata?: Record<string, unknown>;
}

export const receiptTemplate = (data: ReceiptTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reçu de paiement - ${data.company.name}</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #28a745;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #28a745;
            margin: 0;
            font-size: 24px;
        }
        .success-icon {
            font-size: 48px;
            color: #28a745;
            margin-bottom: 10px;
        }
        .company-info, .transaction-info {
            margin-bottom: 20px;
        }
        .info-box {
            padding: 15px;
            background: #f8f9fa;
            border-radius: 5px;
            margin-bottom: 15px;
        }
        .info-box h3 {
            margin: 0 0 10px 0;
            color: #28a745;
        }
        .amount {
            font-size: 32px;
            font-weight: bold;
            color: #28a745;
            text-align: center;
            margin: 20px 0;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 12px;
            color: #666;
        }
        .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 80px;
            color: rgba(40, 167, 69, 0.05);
            font-weight: bold;
            pointer-events: none;
            z-index: 1000;
        }
    </style>
</head>
<body>
    <div class="watermark">LOGITRACK</div>
    <div class="container">
        <div class="header">
            <div class="success-icon">OK</div>
            <h1>Reçu de paiement</h1>
            <p>Merci pour votre paiement!</p>
        </div>

        <div class="transaction-info">
            <div class="info-box">
                <h3>Transaction</h3>
                <p><strong>Numéro de reçu:</strong> ${data.receiptNumber}</p>
                <p><strong>ID Transaction:</strong> ${data.transactionId}</p>
                <p><strong>Date:</strong> ${data.date.toLocaleDateString('fr-FR')}</p>
                <p><strong>Statut:</strong> <span style="color: #28a745;">${data.status}</span></p>
            </div>
        </div>

        <div class="amount">
            ${data.amount.toFixed(2)} ${data.currency}
        </div>

        <div class="info-box">
            <h3>Détails du paiement</h3>
            <p><strong>Méthode:</strong> ${data.paymentMethod}</p>
            <p><strong>Description:</strong> ${data.description}</p>
        </div>

        <div class="company-info">
            <div class="info-box">
                <h3>${data.company.name}</h3>
                <p><strong>Adresse:</strong> ${data.company.address}</p>
                <p><strong>Téléphone:</strong> ${data.company.phone}</p>
                <p><strong>Email:</strong> ${data.company.email}</p>
            </div>
            <div class="info-box">
                <h3>Client</h3>
                <p><strong>Nom:</strong> ${data.client.name}</p>
                <p><strong>Email:</strong> ${data.client.email}</p>
            </div>
        </div>

        <div class="footer">
            <p>Ce reçu confirme que votre paiement a été traité avec succès.</p>
            <p>Pour toute question, contactez-nous à ${data.company.email}</p>
            <p>${data.company.name} - ${data.company.phone}</p>
        </div>
    </div>
</body>
</html>
`;
