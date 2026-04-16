import { baseTemplate } from '../shared/base.template';
import { emailStyles } from '../shared/styles.template';

export interface WelcomeTemplateData {
  firstName: string;
  dashboardUrl: string;
}

export const welcomeTemplate = (data: WelcomeTemplateData): string => {
  const content = `
    <p style="${emailStyles.text}">Bonjour <strong>${data.firstName}</strong>,</p>
    <div style="margin:25px 0;line-height:1.8;">
      <p style="${emailStyles.text}">Bienvenue chez LogiTrack !</p>
      <p style="${emailStyles.text}">Nous sommes ravis de vous compter parmi nous. Votre inscription a été effectuée avec succès.</p>
      <div style="${emailStyles.infoBox}">
        <h3 style="margin-top:0;color:#17a2b8;">Pour commencer</h3>
        <ul style="margin:0;padding-left:20px;">
          <li style="margin-bottom:8px;">Accédez à votre tableau de bord</li>
          <li style="margin-bottom:8px;">Configurez votre profil</li>
          <li style="margin-bottom:8px;">Explorez nos fonctionnalités</li>
        </ul>
      </div>
    </div>
  `;

  return baseTemplate({
    title: 'Bienvenue chez LogiTrack',
    content,
    ctaText: 'Accéder à mon espace',
    ctaLink: data.dashboardUrl,
  });
};
