export interface RefundTemplateData {
  refundId: string;
  originalTransactionId: string;
  date: Date;
  amount: number;
  currency: string;
  refundReason: string;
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
  originalAmount: number;
  processedDate: Date;
  estimatedArrival: string;
}

export const refundTemplate = (data: RefundTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Avis de remboursement - ${data.company.name}</title>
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
            border-bottom: 2px solid #ffc107;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #ffc107;
            margin: 0;
            font-size: 24px;
        }
        .refund-icon {
            font-size: 48px;
            color: #ffc107;
            margin-bottom: 10px;
        }
        .company-info, .refund-info, .original-info {
            margin-bottom: 20px;
        }
        .info-box {
            padding: 15px;
            background: #fff8e1;
            border-radius: 5px;
            margin-bottom: 15px;
        }
        .info-box h3 {
            margin: 0 0 10px 0;
            color: #ffc107;
        }
        .amount {
            font-size: 32px;
            font-weight: bold;
            color: #ffc107;
            text-align: center;
            margin: 20px 0;
        }
        .status {
            text-align: center;
            padding: 10px;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
        }
        .status.processing {
            background: #fff3cd;
            color: #856404;
            border: 1px solid #ffeaa7;
        }
        .status.completed {
            background: #d4edda;
            color: #155724;
            border: 1px solid #c3e6cb;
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
            color: rgba(255, 193, 7, 0.05);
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
            <div class="refund-icon">MAD</div>
            <h1>Avis de remboursement</h1>
            <p>Votre demande de remboursement a été traitée</p>
        </div>

        <div class="refund-info">
            <div class="info-box">
                <h3>Remboursement</h3>
                <p><strong>Numéro de remboursement:</strong> ${data.refundId}</p>
                <p><strong>Transaction originale:</strong> ${data.originalTransactionId}</p>
                <p><strong>Date:</strong> ${data.date.toLocaleDateString('fr-FR')}</p>
                <p><strong>Raison:</strong> ${data.refundReason}</p>
            </div>
        </div>

        <div class="amount">
            ${data.amount.toFixed(2)} ${data.currency}
        </div>

        <div class="status ${data.status.toLowerCase()}">
            ${data.status === 'COMPLETED' ? 'Terminé' : 'En cours'} ${data.status === 'COMPLETED' ? 'Remboursement effectué' : 'Remboursement en cours'}
        </div>

        ${
          data.status === 'COMPLETED'
            ? `
        <div class="info-box">
            <h3>Informations de virement</h3>
            <p><strong>Date de traitement:</strong> ${data.processedDate.toLocaleDateString('fr-FR')}</p>
            <p><strong>Arrivée estimée:</strong> ${data.estimatedArrival}</p>
        </div>
        `
            : ''
        }

        <div class="original-info">
            <div class="info-box">
                <h3>Transaction originale</h3>
                <p><strong>Montant original:</strong> ${data.originalAmount.toFixed(2)} ${data.currency}</p>
                <p><strong>Date de paiement:</strong> ${data.date.toLocaleDateString('fr-FR')}</p>
            </div>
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
            <p>Ce remboursement a été traité conformément à notre politique de remboursement.</p>
            <p>Le montant apparaîtra sur votre compte dans 3-5 jours ouvrables.</p>
            <p>Pour toute question, contactez-nous à ${data.company.email}</p>
            <p>${data.company.name} - ${data.company.phone}</p>
        </div>
    </div>
</body>
</html>
`;
