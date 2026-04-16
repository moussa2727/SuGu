// DeliveryPaymentStatus not implemented yet

import { PaymentStatus } from '@prisma/client';

export interface InvoiceTemplateData {
  invoiceId: string;
  invoiceNumber: string;
  date: Date;
  client: {
    name: string;
    email: string;
    address?: string;
    phone?: string;
  };
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
    siret?: string;
  };
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    vat?: number;
  }>;
  subtotal: number;
  vatTotal: number;
  total: number;
  paymentMethod?: string;
  paymentStatus: PaymentStatus;
  dueDate?: Date;
  notes?: string;
}

export const invoiceTemplate = (data: InvoiceTemplateData): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Facture - ${data.company.name}</title>
    <style>
        @charset "UTF-8";
        * {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #17a2b8;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #17a2b8;
            margin: 0;
            font-size: 32px;
            font-weight: 600;
        }
        .invoice-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
        }
        .invoice-number {
            font-size: 18px;
            font-weight: bold;
            color: #17a2b8;
        }
        .invoice-date {
            color: #666;
        }
        .parties {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
        }
        .party {
            flex: 1;
        }
        .party h3 {
            color: #17a2b8;
            margin-bottom: 10px;
        }
        .party p {
            margin: 5px 0;
        }
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
        }
        .items-table th {
            background: #17a2b8;
            color: white;
            padding: 12px;
            text-align: left;
            font-weight: bold;
        }
        .items-table td {
            padding: 12px;
            border-bottom: 1px solid #e5e7eb;
        }
        .items-table tr:nth-child(even) {
            background: #f8f9fa;
        }
        .totals {
            text-align: right;
            margin-bottom: 30px;
        }
        .total-row {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 5px;
        }
        .total-label {
            width: 150px;
            text-align: right;
            padding-right: 20px;
            font-weight: bold;
        }
        .total-value {
            width: 100px;
            text-align: right;
        }
        .grand-total {
            font-size: 18px;
            font-weight: bold;
            color: #17a2b8;
            border-top: 2px solid #17a2b8;
            padding-top: 10px;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
            font-size: 12px;
            color: #666;
        }
        .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 120px;
            color: rgba(23, 162, 184, 0.05);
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
            <h1>FACTURE</h1>
        </div>

        <div class="invoice-info">
            <div>
                <div class="invoice-number">Facture n°: ${data.invoiceNumber}</div>
                <div class="invoice-date">Date: ${data.date.toLocaleDateString('fr-FR')}</div>
            </div>
            <div>
                <div class="invoice-number">Référence: ${data.invoiceId}</div>
            </div>
        </div>

        <div class="parties">
            <div class="party">
                <h3>Facturé à:</h3>
                <p><strong>${data.client.name}</strong></p>
                ${data.client.email ? `<p>${data.client.email}</p>` : ''}
                ${data.client.phone ? `<p>${data.client.phone}</p>` : ''}
                ${data.client.address ? `<p>${data.client.address}</p>` : ''}
            </div>
            <div class="party">
                <h3>Émis par:</h3>
                <p><strong>${data.company.name}</strong></p>
                <p>${data.company.address}</p>
                <p>${data.company.phone}</p>
                <p>${data.company.email}</p>
                ${data.company.siret ? `<p>SIRET: ${data.company.siret}</p>` : ''}
            </div>
        </div>

        <table class="items-table">
            <thead>
                <tr>
                    <th>Description</th>
                    <th>Quantité</th>
                    <th>Prix unitaire</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
                ${data.items
                  .map(
                    (item) => `
                    <tr>
                        <td>${item.description}</td>
                        <td>${item.quantity}</td>
                        <td>${item.unitPrice.toFixed(2)} MAD</td>
                        <td>${item.totalPrice.toFixed(2)} MAD</td>
                    </tr>
                `,
                  )
                  .join('')}
            </tbody>
        </table>

        <div class="totals">
            <div class="total-row">
                <div class="total-label">Sous-total:</div>
                <div class="total-value">${data.subtotal.toFixed(2)} MAD</div>
            </div>
            <div class="total-row">
                <div class="total-label">TVA (20%):</div>
                <div class="total-value">${data.vatTotal.toFixed(2)} MAD</div>
            </div>
            <div class="total-row grand-total">
                <div class="total-label">Total:</div>
                <div class="total-value">${data.total.toFixed(2)} MAD</div>
            </div>
        </div>

        <div class="footer">
            <p>Merci de votre confiance dans ${data.company.name}</p>
            <p>Pour toute question, contactez-nous à ${data.company.email} ou ${data.company.phone}</p>
            <p>Ce document est une facture électronique valide</p>
            <p>Statut de paiement: ${data.paymentStatus}</p>
        </div>
    </div>
</body>
</html>
`;

// Template PDF pour Puppeteer (simplifié pour impression)
export const invoicePDFTemplate = (data: {
  invoiceNumber: string;
  dateEmission: Date;
  clientFirstName?: string;
  clientLastName?: string;
  clientEmail?: string;
  clientPhone?: string;
  montant: number;
  devise: string;
  transactionType?: string;
  transactionDatePaiement?: Date | null;
  details?: { description?: string };
}): string => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Facture ${data.invoiceNumber}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
    .header { text-align: center; border-bottom: 2px solid #007bff; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { color: #007bff; margin: 0; }
    .header p { margin: 5px 0; color: #666; }
    .invoice-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
    .invoice-info div { flex: 1; }
    .invoice-info h3 { margin-bottom: 10px; color: #007bff; }
    .invoice-info p { margin: 5px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background-color: #007bff; color: white; }
    .total { text-align: right; margin-top: 20px; font-size: 1.2em; font-weight: bold; }
    .status-paid { color: #28a745; font-weight: bold; }
    .footer { margin-top: 50px; text-align: center; color: #666; font-size: 0.9em; }
  </style>
</head>
<body>
  <div class="header">
    <h1>FACTURE</h1>
    <p>N° ${data.invoiceNumber}</p>
    <p>Date: ${new Date(data.dateEmission).toLocaleDateString('fr-FR')}</p>
  </div>

  <div class="invoice-info">
    <div>
      <h3>Client</h3>
      <p><strong>${data.clientFirstName || ''} ${data.clientLastName || ''}</strong></p>
      <p>${data.clientEmail || ''}</p>
      <p>${data.clientPhone || 'N/A'}</p>
    </div>
    <div>
      <h3>Détails</h3>
      <p><strong>Statut:</strong> <span class="status-paid">PAYÉE</span></p>
      <p><strong>Type:</strong> ${data.transactionType || 'Paiement'}</p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th>Type</th>
        <th>Montant</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>${data.details?.description || `Paiement ${data.transactionType || ''}`}</td>
        <td>${data.transactionType || '-'}</td>
        <td>${data.montant.toFixed(2)} ${data.devise}</td>
      </tr>
    </tbody>
  </table>

  <div class="total">
    Total: ${data.montant.toFixed(2)} ${data.devise}
  </div>

  <div class="footer">
    <p>Merci pour votre confiance !</p>
    <p>Date de paiement: ${data.transactionDatePaiement ? new Date(data.transactionDatePaiement).toLocaleDateString('fr-FR') : 'N/A'}</p>
  </div>
</body>
</html>
`;
