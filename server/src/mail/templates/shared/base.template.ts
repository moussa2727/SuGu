export interface BaseTemplateData {
  title?: string;
  content: string;
  ctaText?: string;
  ctaLink?: string;
}

export const baseTemplate = (data: BaseTemplateData): string => {
  const ctaSection =
    data.ctaText && data.ctaLink
      ? `
    <div style="text-align:center;margin-top:30px;">
      <a href="${data.ctaLink}" style="display:inline-block;padding:14px 28px;background:#17a2b8;color:white;text-decoration:none;border-radius:6px;font-weight:600;font-size:15px;">${data.ctaText}</a>
    </div>
  `
      : '';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.title || 'LogiTrack'}</title>
  <style>
    @charset "UTF-8";
    * {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    body {
      font-family:"Segoe UI", Tahoma, Geneva, Verdana, sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px;background-color:#ffffff;
    }
    .watermark {
      position:fixed;top:50%;left:50%;transform:translate(-50%,-50%)rotate(-45deg);font-size:120px;color:rgba(23,162,184,0.05);font-weight:bold;pointer-events:none;z-index:1000;
    }
  </style>
</head>
<body>
  <div class="watermark">LOGITRACK</div>
  <div style="background:white;border-radius:8px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.1);border:1px solid #e5e7eb;">
    <div style="background:#17a2b8;color:white;padding:30px 20px;text-align:center;">
      <h1 style="color:#17a2b8;margin:0;font-size:24px;font-weight:600;">LogiTrack</h1>
    </div>
    <div style="padding:30px 20px;background:white;">
      ${data.content}
      ${ctaSection}
      <div style="text-align:center;margin-top:30px;padding-top:20px;border-top:1px solid #e5e7eb;color:#666;font-size:12px;">
        <p style="margin:0;">Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
        <p style="margin:0;">Cordialement,<br><strong>L'équipe LogiTrack</strong></p>
      </div>
    </div>
  </div>
</body>
</html>`;
};
