export interface AdminAlertSimpleData {
  title: string;
  body: string;
  priority?: 'low' | 'normal' | 'high';
  metadata?: Record<string, unknown>;
  userEmail?: string;
  userName?: string;
  maskEmail?: (email: string) => string;
  maskString?: (str: string, maxLength: number) => string;
}

export const adminAlertSimpleTemplate = (
  data: AdminAlertSimpleData,
): string => {
  const maskEmail = data.maskEmail || ((email: string) => email);
  return `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>Alerte Admin</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 8px; }
          .header { background-color: #e74c3c; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { padding: 20px; }
          .metadata { background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin-top: 20px; }
          .footer { text-align: center; color: #7f8c8d; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Alerte Administrateur</h1>
          </div>
          <div class="content">
            <h2>${data.title}</h2>
            <p>${data.body}</p>
            ${data.userName ? `<p><strong>Utilisateur:</strong> ${data.userName}</p>` : ''}
            ${data.userEmail ? `<p><strong>Email:</strong> ${maskEmail(data.userEmail)}</p>` : ''}
            ${
              data.metadata
                ? `
              <div class="metadata">
                <h3>Métadonnées:</h3>
                <pre>${JSON.stringify(data.metadata, null, 2)}</pre>
              </div>
            `
                : ''
            }
          </div>
          <div class="footer">
            <p>Cet email a été envoyé automatiquement depuis SuGu</p>
          </div>
        </div>
      </body>
      </html>
    `;
};
