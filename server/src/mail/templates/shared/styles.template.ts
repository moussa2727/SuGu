export const emailStyles = {
  container:
    'font-family:"Segoe UI", Tahoma, Geneva, Verdana, sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px;background-color:#ffffff;',
  card: 'background:white;border-radius:8px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.1);border:1px solid #e5e7eb;',
  header: 'background:#17a2b8;color:white;padding:30px 20px;text-align:center;',
  content: 'padding:30px 20px;background:white;',
  footer:
    'text-align:center;margin-top:30px;padding-top:20px;border-top:1px solid #e5e7eb;color:#666;font-size:12px;',
  button:
    'display:inline-block;padding:14px 28px;background:#17a2b8;color:white;text-decoration:none;border-radius:6px;font-weight:600;font-size:15px;',
  infoBox:
    'background:#d1ecf1;padding:25px;border-radius:8px;border-left:4px solid #17a2b8;margin:25px 0;',
  warningBox:
    'background:#fff3cd;padding:25px;border-radius:8px;border-left:4px solid #ffc107;margin:25px 0;',
  successBox:
    'background:#d4edda;padding:25px;border-radius:8px;border-left:4px solid #28a745;margin:25px 0;',
  errorBox:
    'background:#f8d7da;padding:25px;border-radius:8px;border-left:4px solid #dc3545;margin:25px 0;',
  watermark:
    'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%)rotate(-45deg);font-size:120px;color:rgba(23,162,184,0.05);font-weight:bold;pointer-events:none;z-index:1000;',
  title: 'color:#17a2b8;margin:0;font-size:24px;font-weight:600;',
  subtitle: 'color:#666;margin:0 0 20px 0;font-size:16px;',
  text: 'margin:0 0 15px 0;line-height:1.6;',
  link: 'color:#17a2b8;text-decoration:none;',
  table: 'width:100%;border-collapse:collapse;margin:20px 0;',
  tableHeader:
    'background:#17a2b8;color:white;padding:12px;text-align:left;font-weight:bold;',
  tableCell: 'padding:12px;border-bottom:1px solid #e5e7eb;',
  tableRowEven: 'background:#f8f9fa;',
  metricCard:
    'background:linear-gradient(135deg, #17a2b8 0%, #20c997 100%);color:white;padding:20px;border-radius:8px;text-align:center;margin:10px 0;',
  sectionTitle:
    'color:#17a2b8;font-size:18px;font-weight:600;margin-bottom:15px;border-bottom:2px solid #17a2b8;padding-bottom:10px;',
};

export const baseEmailTemplate = (
  content: string,
  title: string = 'LogiTrack',
): string => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    @charset "UTF-8";
    * {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    body {
      ${emailStyles.container}
    }
    .watermark {
      ${emailStyles.watermark}
    }
  </style>
</head>
<body>
  <div class="watermark">LOGITRACK</div>
  <div style="${emailStyles.card}">
    <div style="${emailStyles.header}">
      <h1 style="${emailStyles.title}">LogiTrack</h1>
    </div>
    <div style="${emailStyles.content}">
      ${content}
    </div>
    <div style="${emailStyles.footer}">
      <p style="margin:0;">Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
      <p style="margin:0;">Cordialement,<br><strong>L'équipe LogiTrack</strong></p>
    </div>
  </div>
</body>
</html>
`;
