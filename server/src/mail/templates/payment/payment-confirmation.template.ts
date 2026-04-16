export interface PaymentConfirmationTemplateData {
  amount: number;
  currency: string;
  user: {
    firstName: string;
    email: string;
  };
  paymentIntentId: string;
  metadata?: {
    deliveryId?: string;
    subscriptionId?: string;
  };
}

export const paymentConfirmationTemplate = (
  data: PaymentConfirmationTemplateData,
): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Confirmation de paiement - LogiTrack</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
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
        }
        .content {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
        }
        .success-icon {
            color: #28a745;
            font-size: 48px;
            text-align: center;
            margin-bottom: 20px;
        }
        .details {
            background: white;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            border-left: 4px solid #28a745;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 0.9em;
            margin-top: 30px;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Confirmation de paiement</h1>
    </div>

    <div class="content">
        <div class="success-icon">✓</div>
        <p>Bonjour,</p>
        <p>Votre paiement de <strong>${data.amount} ${data.currency}</strong> a été confirmé avec succès.</p>
        
        <div class="details">
            <h3>Détails de la transaction:</h3>
            <ul>
                <li><strong>Montant:</strong> ${data.amount} ${data.currency}</li>
                <li><strong>Date:</strong> ${new Date().toLocaleDateString('fr-FR')}</li>
                <li><strong>Statut:</strong> <span style="color: #28a745; font-weight: bold;">Payé</span></li>
                <li><strong>ID Transaction:</strong> ${data.paymentIntentId}</li>
                ${data.metadata?.deliveryId ? `<li><strong>Livraison:</strong> #${data.metadata.deliveryId}</li>` : ''}
                ${data.metadata?.subscriptionId ? `<li><strong>Abonnement:</strong> #${data.metadata.subscriptionId}</li>` : ''}
            </ul>
        </div>
    </div>

    <div class="footer">
        <p>Merci pour votre confiance dans LogiTrack!</p>
        <p>Pour toute question, contactez notre support.</p>
    </div>
</body>
</html>
`;
