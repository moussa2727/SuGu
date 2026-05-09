export interface FailedJobsSimpleData {
  date: string;
  totalFailed: number;
  byQueue: Record<string, number>;
  jobs: Array<{
    jobId: string;
    queueName: string;
    attemptsMade: number;
    failedAt: string;
    error: string;
  }>;
  companyName?: string;
  frontendUrl?: string;
  maskString?: (str: string, maxLength: number) => string;
}

export const failedJobsSimpleTemplate = (
  data: FailedJobsSimpleData,
): string => {
  const maskString =
    data.maskString ||
    ((str: string, maxLength: number = 30) => {
      if (!str) return '';
      if (str.length <= maxLength) return str;
      return `${str.substring(0, maxLength)}...`;
    });

  return `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8">
        <title>Rapport d'erreurs des jobs</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
          .container { max-width: 800px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 8px; }
          .header { background-color: #e74c3c; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .summary { background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .queue-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0; }
          .queue-item { background-color: #f8f9fa; padding: 15px; border-radius: 5px; }
          .job-details { margin: 20px 0; }
          .job-item { background-color: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #e74c3c; }
          .error { color: #e74c3c; font-family: monospace; background-color: #f8f9fa; padding: 10px; border-radius: 3px; }
          .footer { text-align: center; color: #7f8c8d; font-size: 12px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Alerte: Jobs en Échec</h1>
            <p>Rapport du ${data.date}</p>
          </div>
          
          <div class="summary">
            <h2>Résumé</h2>
            <p><strong>Total des jobs échoués:</strong> ${data.totalFailed}</p>
          </div>

          <div class="queue-stats">
            <h2>Statistiques par Queue</h2>
            ${Object.entries(data.byQueue)
              .map(
                ([queue, count]) => `
              <div class="queue-item">
                <h3>${queue}</h3>
                <p><strong>Échecs:</strong> ${count}</p>
              </div>
            `,
              )
              .join('')}
          </div>

          <div class="job-details">
            <h2>Détails des Jobs Échoués</h2>
            ${data.jobs
              .map(
                (job) => `
              <div class="job-item">
                <h3>Job ID: ${maskString(job.jobId, 8)}</h3>
                <p><strong>Queue:</strong> ${job.queueName}</p>
                <p><strong>Tentatives:</strong> ${job.attemptsMade}</p>
                <p><strong>Date d'échec:</strong> ${job.failedAt}</p>
                <p><strong>Erreur:</strong></p>
                <div class="error">${maskString(job.error, 100)}</div>
              </div>
            `,
              )
              .join('')}
          </div>

          <div class="footer">
            <p>Cet email a été généré automatiquement par le système de monitoring SuGu</p>
            ${data.frontendUrl ? `<p><a href="${data.frontendUrl}">Accéder au dashboard</a></p>` : ''}
          </div>
        </div>
      </body>
      </html>
    `;
};
