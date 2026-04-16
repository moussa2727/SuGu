import { baseTemplate } from '../shared/base.template';
import { emailStyles } from '../shared/styles.template';

export interface ReportTemplateData {
  reportId: string;
  reportType: 'avis' | 'service' | 'utilisateur' | 'contenu';
  reportedBy: string;
  reportedItem: string;
  reportReason: string;
  reportDate: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  dashboardUrl: string;
  description?: string;
}

export const reportTemplate = (data: ReportTemplateData): string => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '#dc3545';
      case 'high':
        return '#fd7e14';
      case 'medium':
        return '#ffc107';
      case 'low':
        return '#28a745';
      default:
        return '#6c757d';
    }
  };

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'Critique';
      case 'high':
        return 'Élevée';
      case 'medium':
        return 'Moyenne';
      case 'low':
        return 'Faible';
      default:
        return 'Inconnue';
    }
  };

  const severityColor = getSeverityColor(data.severity);
  const severityLabel = getSeverityLabel(data.severity);

  const content = `
    <p style="${emailStyles.text}">Bonjour,</p>
    <div style="margin:25px 0;line-height:1.8;">
      <p style="${emailStyles.text}">Un nouveau signalement a été soumis et nécessite votre intervention.</p>
      
      <div style="background:#f8d7da;padding:25px;border-radius:8px;border-left:4px solid ${severityColor};margin:25px 0;">
        <h3 style="margin-top:0;color:${severityColor};">Signalement ${severityLabel}</h3>
        <p style="margin:0 0 10px 0;"><strong>ID du signalement:</strong> ${data.reportId}</p>
        <p style="margin:0 0 10px 0;"><strong>Type:</strong> ${data.reportType}</p>
        <p style="margin:0 0 10px 0;"><strong>Signalé par:</strong> ${data.reportedBy}</p>
        <p style="margin:0 0 10px 0;"><strong>Élément signalé:</strong> ${data.reportedItem}</p>
        <p style="margin:0 0 10px 0;"><strong>Date:</strong> ${data.reportDate.toLocaleDateString('fr-FR')}</p>
        <p style="margin:0;"><strong>Raison:</strong> ${data.reportReason}</p>
      </div>

      ${
        data.description
          ? `
        <div style="${emailStyles.infoBox}">
          <h3 style="margin-top:0;color:#17a2b8;">Description détaillée</h3>
          <p style="margin:0;font-style:italic;">${data.description}</p>
        </div>
      `
          : ''
      }

      <div style="${emailStyles.sectionTitle}">Statistiques du signalement</div>
      <table style="${emailStyles.table}">
        <thead>
          <tr>
            <th style="${emailStyles.tableHeader}">Métrique</th>
            <th style="${emailStyles.tableHeader}">Valeur</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="${emailStyles.tableCell}">Priorité</td>
            <td style="${emailStyles.tableCell}"><span style="color:${severityColor};font-weight:bold;">${severityLabel}</span></td>
          </tr>
          <tr style="${emailStyles.tableRowEven}">
            <td style="${emailStyles.tableCell}">Type de contenu</td>
            <td style="${emailStyles.tableCell}">${data.reportType}</td>
          </tr>
          <tr>
            <td style="${emailStyles.tableCell}">Temps de réponse attendu</td>
            <td style="${emailStyles.tableCell}">${data.severity === 'critical' ? '< 1 heure' : data.severity === 'high' ? '< 4 heures' : '< 24 heures'}</td>
          </tr>
        </tbody>
      </table>

      <div style="${emailStyles.sectionTitle}">Actions immédiates</div>
      <ul style="${emailStyles.text}">
        <li style="margin-bottom:8px;">${data.severity === 'critical' ? 'Intervention immédiate requise' : 'Evaluation prioritaire'}</li>
        <li style="margin-bottom:8px;">Vérifier le contenu signalé</li>
        <li style="margin-bottom:8px;">Appliquer les mesures de modération</li>
        <li style="margin-bottom:8px;">Documenter l'action prise</li>
      </ul>
    </div>
  `;

  return baseTemplate({
    title: `Signalement ${severityLabel} - LogiTrack`,
    content,
    ctaText: 'Gérer le signalement',
    ctaLink: data.dashboardUrl,
  });
};
