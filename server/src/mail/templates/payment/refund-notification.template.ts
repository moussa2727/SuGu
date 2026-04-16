import { baseTemplate } from '../shared/base.template';
import { emailStyles } from '../shared/styles.template';

export interface RefundNotificationTemplateData {
  firstName: string;
  amount: number;
  currency: string;
  refundId: string;
  processedDate: Date;
  estimatedArrival: string;
  dashboardUrl: string;
}

export const refundNotificationTemplate = (
  data: RefundNotificationTemplateData,
): string => {
  const content = `
    <p style="${emailStyles.text}">Bonjour <strong>${data.firstName}</strong>,</p>
    <div style="margin:25px 0;line-height:1.8;">
      <p style="${emailStyles.text}">Votre remboursement de <strong>${data.amount} ${data.currency}</strong> a été traité avec succès.</p>
      
      <div style="${emailStyles.infoBox}">
        <h3 style="margin-top:0;color:#ffc107;">Détails du remboursement</h3>
        <p><strong>Numéro de remboursement:</strong> ${data.refundId}</p>
        <p><strong>Date de traitement:</strong> ${data.processedDate.toLocaleDateString('fr-FR')}</p>
        <p><strong>Arrivée estimée:</strong> ${data.estimatedArrival}</p>
      </div>
      
      <p style="${emailStyles.text}">Le montant apparaîtra sur votre compte dans <strong>3-5 jours ouvrables</strong>.</p>
      
      <p style="${emailStyles.text}">Pour toute question, n'hésitez pas à nous contacter.</p>
    </div>
  `;

  return baseTemplate({
    title: 'Remboursement traité',
    content,
    ctaText: 'Accéder à mon espace',
    ctaLink: data.dashboardUrl,
  });
};
