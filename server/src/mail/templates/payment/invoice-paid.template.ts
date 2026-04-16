export interface InvoicePaidTemplateData {
  invoiceNumber: string;
  invoiceId: string;
  customerName: string;
  amount: number;
  currency: string;
  date: Date;
  pdfUrl?: string;
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
  };
}

export const invoicePaidTemplate = (data: InvoicePaidTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Facture payée - ${data.company.name}</title>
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
        .details ul {
            list-style: none;
            padding: 0;
            margin: 0;
        }
        .details li {
            padding: 5px 0;
            border-bottom: 1px solid #dee2e6;
        }
        .details li:last-child {
            border-bottom: none;
        }
        .download-btn {
            display: inline-block;
            background: #28a745;
            color: white;
            padding: 10px 20px;
            text-decoration: none;
            border-radius: 5px;
            margin-top: 10px;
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
        <h1>Facture payée</h1>
    </div>

    <div class="content">
        <div class="success-icon">✓</div>
        <p>Bonjour ${data.customerName || 'Client'},</p>
        <p>Votre facture <strong>#${data.invoiceNumber}</strong> a été payée avec succès.</p>
        
        <div class="details">
            <h3>Détails de la facture:</h3>
            <ul>
                <li><strong>Numéro:</strong> ${data.invoiceNumber}</li>
                <li><strong>Montant:</strong> ${data.amount} ${data.currency}</li>
                <li><strong>Date:</strong> ${data.date.toLocaleDateString('fr-FR')}</li>
                <li><strong>Statut:</strong> <span style="color: #28a745; font-weight: bold;">Payé</span></li>
                <li><strong>ID Facture:</strong> ${data.invoiceId}</li>
            </ul>
        </div>

        ${
          data.pdfUrl
            ? `
        <div style="text-align: center; margin: 20px 0;">
            <a href="${data.pdfUrl}" class="download-btn">
                Télécharger la facture (PDF)
            </a>
        </div>
        `
            : ''
        }
    </div>

    <div class="footer">
        <p>Merci pour votre confiance dans ${data.company.name}</p>
        <p>Pour toute question, contactez-nous à ${data.company.email} ou ${data.company.phone}</p>
        <p>Ce document est une facture électronique valide</p>
    </div>
</body>
</html>
`;
