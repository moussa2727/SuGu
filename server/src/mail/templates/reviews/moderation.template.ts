import { baseTemplate } from '../shared/base.template';
import { emailStyles } from '../shared/styles.template';

export interface ModerationTemplateData {
  reviewId: string;
  reviewerName: string;
  moderationReason: string;
  moderationDate: Date;
  dashboardUrl: string;
  reviewContent?: string;
  originalRating?: number;
}

export const moderationTemplate = (data: ModerationTemplateData): string => {
  const content = `
    <p style="${emailStyles.text}">Bonjour,</p>
    <div style="margin:25px 0;line-height:1.8;">
      <p style="${emailStyles.text}">Un avis a été modéré et nécessite votre attention.</p>
      
      <div style="${emailStyles.warningBox}">
        <h3 style="margin-top:0;color:#17a2b8;">Détails de la modération</h3>
        <p style="margin:0 0 10px 0;"><strong>ID de l'avis:</strong> ${data.reviewId}</p>
        <p style="margin:0 0 10px 0;"><strong>Auteur:</strong> ${data.reviewerName}</p>
        <p style="margin:0 0 10px 0;"><strong>Date de modération:</strong> ${data.moderationDate.toLocaleDateString('fr-FR')}</p>
        <p style="margin:0 0 10px 0;"><strong>Raison:</strong> ${data.moderationReason}</p>
        ${data.originalRating ? `<p style="margin:0 0 10px 0;"><strong>Note originale:</strong> ${data.originalRating}/5</p>` : ''}
      </div>

      ${
        data.reviewContent
          ? `
        <div style="${emailStyles.infoBox}">
          <h3 style="margin-top:0;color:#17a2b8;">Contenu de l'avis</h3>
          <p style="margin:0;font-style:italic;">"${data.reviewContent}"</p>
        </div>
      `
          : ''
      }

      <div style="${emailStyles.sectionTitle}">Actions recommandées</div>
      <ul style="${emailStyles.text}">
        <li style="margin-bottom:8px;">Vérifier le contenu signalé</li>
        <li style="margin-bottom:8px;">Contacter l'auteur si nécessaire</li>
        <li style="margin-bottom:8px;">Appliquer les sanctions appropriées</li>
        <li style="margin-bottom:8px;">Mettre à jour les politiques de modération</li>
      </ul>
    </div>
  `;

  return baseTemplate({
    title: "Modération d'avis - LogiTrack",
    content,
    ctaText: "Voir l'avis modéré",
    ctaLink: data.dashboardUrl,
  });
};
