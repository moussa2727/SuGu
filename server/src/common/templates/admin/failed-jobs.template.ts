export interface FailedJobsAlertData {
  date: string;
  totalFailed: number;
  byQueue: Record<string, number>;
  jobs: Array<{
    jobId: string;
    queueName: string;
    attemptsMade: number;
    failedAt: string;
    error?: string;
  }>;
  companyName: string;
  frontendUrl: string;
}

export const failedJobsAlertTemplate = (data: FailedJobsAlertData): string => {
  const queueList = Object.entries(data.byQueue)
    .map(
      ([queue, count]) => `<li><strong>${queue}:</strong> ${count} job(s)</li>`,
    )
    .join('');

  const jobList = data.jobs
    .slice(0, 10) // Limiter à 10 jobs dans l'email
    .map(
      (job) => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${job.jobId}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${job.queueName}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${job.attemptsMade}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${job.failedAt}</td>
        <td style="padding: 8px; border: 1px solid #ddd; max-width: 300px; overflow: hidden; text-overflow: ellipsis;">${job.error || 'N/A'}</td>
      </tr>
    `,
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Alerte Jobs Échoués</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
    <h1 style="color: white; margin: 0; font-size: 24px;">🚨 Alerte Système</h1>
    <p style="color: #e0e0e0; margin: 10px 0 0 0;">${data.companyName} - Backend</p>
  </div>
  
  <div style="background: #fff; padding: 30px; border: 1px solid #ddd; border-top: none;">
    <h2 style="color: #dc3545; margin-top: 0;">Jobs Échoués - ${data.date}</h2>
    
    <div style="background: #f8d7da; border: 1px solid #f5c6cb; border-radius: 5px; padding: 15px; margin: 20px 0;">
      <p style="margin: 0; font-size: 18px;">
        <strong>⚠️ Total des échecs :</strong> 
        <span style="color: #dc3545; font-size: 24px;">${data.totalFailed}</span> job(s)
      </p>
    </div>
    
    <h3 style="color: #495057; margin-top: 25px;">Répartition par Queue :</h3>
    <ul style="background: #f8f9fa; padding: 15px 30px; border-radius: 5px;">
      ${queueList}
    </ul>
    
    <h3 style="color: #495057; margin-top: 25px;">Détails des Jobs (10 premiers) :</h3>
    <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
      <thead>
        <tr style="background: #495057; color: white;">
          <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Job ID</th>
          <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Queue</th>
          <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Tentatives</th>
          <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Échec</th>
          <th style="padding: 10px; text-align: left; border: 1px solid #ddd;">Erreur</th>
        </tr>
      </thead>
      <tbody>
        ${jobList}
      </tbody>
    </table>
    
    ${data.jobs.length > 10 ? `<p style="color: #6c757d; font-style: italic; margin-top: 10px;">... et ${data.jobs.length - 10} autre(s) job(s)</p>` : ''}
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="${data.frontendUrl}/admin" 
         style="display: inline-block; background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
        Accéder au Dashboard Admin
      </a>
    </div>
  </div>
  
  <div style="background: #f8f9fa; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; border: 1px solid #ddd; border-top: none; font-size: 12px; color: #6c757d;">
    <p>Cet email a été généré automatiquement par le système de monitoring des jobs.</p>
    <p>© ${new Date().getFullYear()} ${data.companyName} - Tous droits réservés</p>
  </div>
</body>
</html>
`;
};
