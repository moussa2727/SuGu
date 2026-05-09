export interface CommissionReminderTemplateData {
  managerName: string;
  companyName: string;
  commissionAmount: number;
  periodStart: Date;
  periodEnd: Date;
  dueDate: Date;
  reminderType: 'reminder_1' | 'reminder_2' | 'urgent' | 'suspension';
  daysOverdue: number;
  frontendUrl: string;
}

export const commissionReminderTemplate = (
  data: CommissionReminderTemplateData,
): string => {
  const getSubject = () => {
    switch (data.reminderType) {
      case 'reminder_1':
        return `Rappel de commission - ${data.companyName}`;
      case 'reminder_2':
        return `Deuxième rappel de commission - ${data.companyName}`;
      case 'urgent':
        return `URGENT - Commission en retard - ${data.companyName}`;
      case 'suspension':
        return `SUSPENSION - Company désactivée - ${data.companyName}`;
      default:
        return `Commission - ${data.companyName}`;
    }
  };

  const getMessage = () => {
    switch (data.reminderType) {
      case 'reminder_1':
        return `Ceci est un rappel concernant une commission de ${data.commissionAmount}€ due pour la période du ${data.periodStart.toLocaleDateString('fr-FR')} au ${data.periodEnd.toLocaleDateString('fr-FR')}.`;
      case 'reminder_2':
        return `Ceci est le deuxième rappel concernant une commission de ${data.commissionAmount}€ due pour la période du ${data.periodStart.toLocaleDateString('fr-FR')} au ${data.periodEnd.toLocaleDateString('fr-FR')}.`;
      case 'urgent':
        return `URGENT : Votre commission de ${data.commissionAmount}€ doit être payée avant le ${data.dueDate.toLocaleDateString('fr-FR')} sous peine de suspension de votre company.`;
      case 'suspension':
        return `Votre company a été suspendue pour non-paiement de la commission de ${data.commissionAmount}€ (période: ${data.periodStart.toLocaleDateString('fr-FR')} - ${data.periodEnd.toLocaleDateString('fr-FR')}).`;
      default:
        return '';
    }
  };

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${getSubject()}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .content { margin-bottom: 20px; }
        .urgent { color: #dc3545; font-weight: bold; }
        .suspension { color: #6c757d; font-weight: bold; }
        .footer { font-size: 12px; color: #6c757d; border-top: 1px solid #dee2e6; padding-top: 20px; margin-top: 20px; }
        .button { display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>SuGu - Gestion des Commissions</h1>
            <p>Bonjour ${data.managerName},</p>
        </div>

        <div class="content">
            <p class="${data.reminderType === 'urgent' ? 'urgent' : data.reminderType === 'suspension' ? 'suspension' : ''}">
                ${getMessage()}
            </p>

            <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3>Détails de la commission :</h3>
                <ul>
                    <li><strong>Montant :</strong> ${data.commissionAmount}€</li>
                    <li><strong>Période :</strong> ${data.periodStart.toLocaleDateString('fr-FR')} - ${data.periodEnd.toLocaleDateString('fr-FR')}</li>
                    <li><strong>Date d'échéance :</strong> ${data.dueDate.toLocaleDateString('fr-FR')}</li>
                    ${data.daysOverdue > 0 ? `<li><strong>Jours de retard :</strong> ${data.daysOverdue}</li>` : ''}
                </ul>
            </div>

            ${
              data.reminderType !== 'suspension'
                ? `
            <p>Pour régler cette commission, veuillez vous connecter à votre espace manager :</p>
            <a href="${data.frontendUrl}/manager/commissions" class="button">Accéder à mes commissions</a>
            `
                : `
            <p>Votre company est désormais inactive. Pour la réactiver, veuillez contacter le support.</p>
            <a href="${data.frontendUrl}/contact" class="button">Contacter le support</a>
            `
            }

            <p>Cordialement,<br>L'équipe SuGu</p>
        </div>

        <div class="footer">
            <p>Cette notification a été envoyée automatiquement. Ne pas répondre à cet email.</p>
            <p>Si vous avez des questions, contactez-nous via <a href="${data.frontendUrl}/contact">notre formulaire de contact</a>.</p>
        </div>
    </div>
</body>
</html>
  `.trim();
};
