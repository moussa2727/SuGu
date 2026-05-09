import { baseTemplate } from '../shared/base.template';
import { emailStyles } from '../shared/styles.template';

export interface ResetPasswordTemplateData {
  firstName: string;
  resetLink: string;
}

export const resetPasswordTemplate = (
  data: ResetPasswordTemplateData,
): string => {
  const content = `
    <p style="${emailStyles.text}">Bonjour <strong>${data.firstName}</strong>,</p>
    <div style="margin:25px 0;line-height:1.8;">
      <p style="${emailStyles.text}">Nous avons reçu une demande de réinitialisation de votre mot de passe.</p>
      <div style="${emailStyles.warningBox}">
        <p style="margin:0 0 15px 0;">Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe :</p>
        <div style="text-align:center;">
          <a href="${data.resetLink}" style="${emailStyles.button}">Réinitialiser mon mot de passe</a>
        </div>
      </div>
      <p style="${emailStyles.text}">Ce lien est valable pendant 2 heures. Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.</p>
    </div>
  `;

  return baseTemplate({
    title: 'Réinitialisation de votre mot de passe',
    content,
  });
};
