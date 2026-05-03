// Types partagés pour tous les templates
export interface BaseTemplateData {
  title?: string;
  content: string;
  ctaText?: string;
  ctaLink?: string;
}

export interface EmailStyles {
  text: string;
  heading: string;
  infoBox: string;
  successBox: string;
  warningBox: string;
  errorBox: string;
  button: string;
  link: string;
}

export const emailStyles: EmailStyles = {
  text: 'font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;line-height:1.6;color:#333;',
  heading:
    'font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;font-size:18px;font-weight:600;color:#17a2b8;margin-bottom:15px;',
  infoBox:
    'background:#f0f9ff;padding:25px;border-radius:8px;border-left:4px solid #0ea5e9;margin:25px 0;',
  successBox:
    'background:#f0fdf4;padding:25px;border-radius:8px;border-left:4px solid #10b981;margin:25px 0;',
  warningBox:
    'background:#fffbeb;padding:25px;border-radius:8px;border-left:4px solid #f59e0b;margin:25px 0;',
  errorBox:
    'background:#fef2f2;padding:25px;border-radius:8px;border-left:4px solid #ef4444;margin:25px 0;',
  button:
    'display:inline-block;padding:14px 28px;background:#17a2b8;color:white;text-decoration:none;border-radius:6px;font-weight:600;font-size:15px;',
  link: 'color:#17a2b8;text-decoration:underline;',
};
