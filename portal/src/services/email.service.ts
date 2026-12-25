import nodemailer from 'nodemailer';
import { logger } from '@/lib/logger';
import db from '@/lib/db';

const getEmailConfig = async () => {
 try {
 const settings = await db.systemSetting.findMany({
 where: { category:"Communications" }
 });

 const config = {
 host: settings.find((s: any) => s.key ==="smtp_host")?.value || process.env.EMAIL_USER?.includes("gmail") ?"smtp.gmail.com" : undefined,
 port: parseInt(settings.find((s: any) => s.key ==="smtp_port")?.value ||"587"),
 user: settings.find((s: any) => s.key ==="smtp_user")?.value || process.env.EMAIL_USER,
 pass: settings.find((s: any) => s.key ==="smtp_pass")?.value || process.env.EMAIL_PASS,
 fromName: settings.find((s: any) => s.key ==="smtp_from_name")?.value ||"GL Bajaj T&P Cell"
 };

 return config;
 } catch (error) {
 logger.error("Failed to fetch email settings from DB, using env fallbacks:", error);
 return {
 host: process.env.EMAIL_USER?.includes("gmail") ?"smtp.gmail.com" : undefined,
 port: 587,
 user: process.env.EMAIL_USER,
 pass: process.env.EMAIL_PASS,
 fromName:"GL Bajaj T&P Cell"
 };
 }
};

const sendMailWithRetry = async (mailOptions: any, retries = 3, delay = 1000): Promise<boolean> => {
 const config = await getEmailConfig();

 if (!config.user || !config.pass) {
 logger.error('Cannot send email: SMTP credentials not configured');
 return false;
 }

 const transporter = nodemailer.createTransport({
 host: config.host,
 port: config.port,
 secure: config.port === 465, // true for 465, false for other ports
 auth: {
 user: config.user,
 pass: config.pass,
 },
 // Service optimization for known providers
 service: config.host?.includes("gmail") ?"gmail" : undefined
 });

 for (let i = 0; i < retries; i++) {
 try {
 await transporter.sendMail({
 ...mailOptions,
 from: `"${config.fromName}" <${config.user}>`
 });
 logger.info('Email sent successfully');
 return true;
 } catch (error) {
 logger.error(`Email attempt ${i + 1} failed:`, error);
 if (i < retries - 1) {
 await new Promise(res => setTimeout(res, delay));
 }
 }
 }
 return false;
};

/**
 * Sends an important ERP announcement or broadcast message to a user's email.
 */
export const sendBroadcastEmail = async (
  to: string,
  title: string,
  message: string,
  priority: 'INFO' | 'WARNING' | 'SUCCESS' = 'INFO'
): Promise<boolean> => {
  const badgeLabel =
    priority === 'WARNING' ? 'IMPORTANT NOTICE' : priority === 'SUCCESS' ? 'UPDATE' : 'ANNOUNCEMENT';
  const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeMessage = message
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e6ddd0; border-radius: 8px; overflow: hidden; background: #fdf7ef; color: #371908;">
      <div style="background: #512912; padding: 20px 24px; color: #fdf7ef;">
        <div style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #f5bb40; font-weight: 700;">
          GL Bajaj T&amp;P / CDC Portal · ${badgeLabel}
        </div>
        <h2 style="margin: 6px 0 0; font-size: 20px; font-weight: 700; color: #ffffff;">${safeTitle}</h2>
      </div>
      <div style="padding: 24px; background: #ffffff; font-size: 14px; line-height: 1.65; color: #371908;">
        ${safeMessage}
      </div>
      <div style="padding: 14px 24px; background: #f2ead8; font-size: 12px; color: #6b3a1f;">
        This message was also delivered to your in-app Updates inbox on the GL Bajaj T&amp;P Portal.
      </div>
    </div>
  `;

  return sendMailWithRetry({
    to,
    subject: `[GL Bajaj T&P] ${title}`,
    html,
  });
};

// ─── Helpers ───────────────────────────────────────────────────
const getSiteUrl = () => {
  const url = process.env.NEXT_PUBLIC_SITE_URL || 
              (process.env.NEXT_PUBLIC_VERCEL_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}` : 'http://localhost:3000');
  return url.replace(/\/$/, '');
};

const currentYear = () => new Date().getFullYear();

// ─── GL Bajaj Email Shell ─────────────────────────────────────
const brandShell = (content: string, previewText = '') => `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta http-equiv="X-UA-Compatible" content="IE=edge"/>
  <meta name="x-apple-disable-message-reformatting"/>
  <title>GL Bajaj T&amp;P Portal</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings>
    <o:PixelsPerInch>96</o:PixelsPerInch>
  </o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#F2EAD8;font-family:Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;color:#F2EAD8;font-size:1px;">
    ${previewText}&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌&nbsp;‌
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F2EAD8;min-height:100vh;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#FDF7EF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(81,41,18,0.12);">
          <tr>
            <td style="background-color:#3A1C0B;padding:0;">
              <div style="height:4px;background:linear-gradient(90deg,#512912,#E8A020);"></div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="padding:28px 40px 24px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="vertical-align:middle;">
                          <img src="${getSiteUrl()}/glbitm-logo.png" alt="GL Bajaj Logo" width="44" height="44" style="border-radius:10px;display:inline-block;background-color:#fff;border:1px solid rgba(255,255,255,0.1);object-fit:cover;" />
                        </td>
                        <td style="padding-left:13px;vertical-align:middle;">
                          <div style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:600;line-height:1.2;">GL Bajaj Institute</div>
                          <div style="color:rgba(232,160,32,0.65);font-family:Arial,sans-serif;font-size:10px;letter-spacing:2.5px;text-transform:uppercase;margin-top:2px;">Training &amp; Placement</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:40px 40px 32px;">
              ${content}
            </td>
          </tr>

          <tr>
            <td style="padding:0 40px;">
              <div style="height:1px;background-color:#E8D8C0;"></div>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 40px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td>
                    <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:12px;color:#7A5C42;line-height:1.6;">
                      GL Bajaj Institute of Technology &amp; Management<br/>
                      Plot No. 2, APJ Abdul Kalam Road, Knowledge Park 3<br/>
                      Greater Noida, Uttar Pradesh — 201306
                    </p>
                    <p style="margin:8px 0 0;font-family:Arial,sans-serif;font-size:11px;color:#9A7A60;">
                      <a href="https://www.glbitm.org" style="color:#C07A10;text-decoration:none;">www.glbitm.org</a>
                      &nbsp;·&nbsp;
                      <a href="mailto:tnp@glbitm.org" style="color:#C07A10;text-decoration:none;">tnp@glbitm.org</a>
                      &nbsp;·&nbsp;
                      <span>+91 99999 08292</span>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:16px;">
                    <p style="margin:0;font-family:Arial,sans-serif;font-size:10px;color:#B09070;line-height:1.5;">
                      This email was sent to you because you have an account on the GL Bajaj T&amp;P Portal.
                      If you did not expect this email, please contact
                      <a href="mailto:tnp@glbitm.org" style="color:#C07A10;text-decoration:none;">tnp@glbitm.org</a>
                      immediately.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#3A1C0B;padding:14px 40px;">
              <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;color:rgba(232,160,32,0.55);text-align:center;">
                © ${currentYear()} GL Bajaj Institute of Technology &amp; Management. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();

function btnPrimary(text: string, url: string) {
 return `
   <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;">
     <tr>
       <td style="background:linear-gradient(135deg,#E8A020,#C07A10);border-radius:8px;">
         <a href="${url}" style="display:inline-block;padding:14px 28px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#3A1C0B;text-decoration:none;letter-spacing:0.3px;border-radius:8px;">
           ${text}
         </a>
       </td>
     </tr>
   </table>`
}

function btnGhost(text: string, url: string) {
 return `
   <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 0;">
     <tr>
       <td style="border:2px solid #512912;border-radius:8px;">
         <a href="${url}" style="display:inline-block;padding:12px 24px;font-family:Arial,sans-serif;font-size:13px;font-weight:600;color:#512912;text-decoration:none;border-radius:6px;">
           ${text}
         </a>
       </td>
     </tr>
   </table>`
}

function credBox(rows: { label: string; value: string }[]) {
 const rowsHtml = rows.map(row => `
   <tr>
     <td style="padding:10px 20px;border-bottom:1px solid #E8D8C0;font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#7A5C42;text-transform:uppercase;letter-spacing:0.5px;width:35%;vertical-align:top;">
       ${row.label}
     </td>
     <td style="padding:10px 20px;border-bottom:1px solid #E8D8C0;font-family:'Courier New',monospace;font-size:13px;font-weight:700;color:#3A1C0B;vertical-align:top;">
       ${row.value}
     </td>
   </tr>`).join('')

 return `
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F2EAD8;border-radius:10px;margin:24px 0;border:1px solid #E8D8C0;overflow:hidden;">
     <tbody>${rowsHtml}</tbody>
   </table>`
}

function alertBox(text: string, type: 'warning' | 'info' | 'success' = 'warning') {
 const palette = {
 warning: { bg: '#FEF2E8', border: '#C07A10', text: '#7C2D12', icon: '⚠' },
 info: { bg: '#EFF6FF', border: '#3B82F6', text: '#1E3A5F', icon: 'ℹ' },
 success: { bg: '#F0FDF4', border: '#16A34A', text: '#14532D', icon: '✓' },
 }

 const tone = palette[type]

 return `
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;background-color:${tone.bg};border-radius:8px;border-left:4px solid ${tone.border};overflow:hidden;">
     <tr>
       <td style="padding:14px 18px;">
         <p style="margin:0;font-family:Arial,sans-serif;font-size:13px;color:${tone.text};line-height:1.6;">
           <strong>${tone.icon}&nbsp;&nbsp;</strong>${text}
         </p>
       </td>
     </tr>
   </table>`
}

function emailH2(text: string) {
 return `<h2 style="margin:0 0 10px;font-family:Georgia,serif;font-size:26px;font-weight:700;color:#3A1C0B;line-height:1.1;letter-spacing:-0.5px;">${text}</h2>`
}

function emailP(text: string) {
 return `<p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:15px;color:#5A3A22;line-height:1.75;">${text}</p>`
}

function emailSmall(text: string) {
 return `<p style="margin:12px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#9A7A60;line-height:1.6;">${text}</p>`
}

function statStrip(stats: { val: string; label: string }[]) {
 const columns = stats.map(stat => `
   <td style="padding:20px 16px;text-align:center;border-right:1px solid rgba(255,255,255,0.07);">
     <div style="font-family:Georgia,serif;font-size:28px;font-weight:700;color:#F5BB40;line-height:1;">${stat.val}</div>
     <div style="font-family:Arial,sans-serif;font-size:11px;color:rgba(255,255,255,0.5);margin-top:5px;">${stat.label}</div>
   </td>`).join('')

 return `
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;background-color:#3A1C0B;border-radius:12px;overflow:hidden;">
     <tr>${columns}</tr>
   </table>`
}

// ─── Student Welcome Email ────────────────────────────────────
export const sendWelcomeEmail = async (
  email: string,
  name: string,
  password: string,
  magicToken?: string,
  roleLabel = 'Student'
) => {
  const firstName = (name || 'Student').trim().split(' ')[0];
  const isMagicLink = Boolean(magicToken);
  const loginUrl = magicToken
    ? `${getSiteUrl()}/api/auth/magic?token=${magicToken}`
    : `${getSiteUrl()}/login?e=${encodeURIComponent(email)}${password ? `&p=${encodeURIComponent(password)}` : ''}`;

  const credRows = [
    { label: 'Email', value: email },
    { label: 'Role', value: roleLabel },
    ...(!isMagicLink && password ? [{ label: 'Temp Password', value: password }] : []),
  ];

  const introText = isMagicLink
    ? `Your GL Bajaj T&amp;P Portal account has been created. Click the button below to create your password and access placement drives, training programmes, and your profile.`
    : `Your GL Bajaj T&amp;P Portal account has been created. Use the temporary credentials below to sign in and complete your password setup.`;

  const noticeText = isMagicLink
    ? 'This password setup link expires in 48 hours and can only be used once. Do not share this email with anyone.'
    : 'You will be prompted to set a new password immediately on your first sign-in. Do not share these credentials with anyone.';

  const ctaLabel = isMagicLink ? 'Create Your Password →' : 'Sign In & Set Password →';

  const content = `
  ${emailH2(`Welcome, ${firstName}!`)}
  ${emailP(introText)}

  ${credBox(credRows)}

  ${alertBox(noticeText, 'warning')}

  ${btnPrimary(ctaLabel, loginUrl)}

  ${emailSmall(`If you did not expect this email or believe your account was created in error, contact the T&amp;P office immediately at <a href="tel:+919999908292" style="color:#C07A10;">+91 99999 08292</a> or <a href="mailto:tnp@glbitm.org" style="color:#C07A10;">tnp@glbitm.org</a>.`)}
  `;

  return sendMailWithRetry({
    to: email,
    subject: 'Your GL Bajaj T&P Portal Account is Ready',
    html: brandShell(content, `Welcome ${name}! Your GL Bajaj T&P Portal account is ready.`),
  });
};

// ─── Staff / Admin Portal Welcome Email ───────────────────────
export const sendStaffWelcomeEmail = async (params: {
  email: string;
  name: string;
  password: string;
  roleLabel: string;
  staffPost?: string | null;
  department?: string | null;
}) => {
  const firstName = (params.name || 'Team Member').trim().split(' ')[0];
  const loginUrl = `${getSiteUrl()}/login?e=${encodeURIComponent(params.email)}`;

  const credRows = [
    { label: 'Login Email', value: params.email },
    { label: 'Temp Password', value: params.password },
    { label: 'Access Role', value: params.roleLabel },
    ...(params.staffPost ? [{ label: 'Designation / Post', value: params.staffPost }] : []),
    ...(params.department ? [{ label: 'Department / Unit', value: params.department }] : []),
  ];

  const content = `
  ${emailH2(`Welcome to the T&amp;P Team, ${firstName}!`)}
  ${emailP(`An administrator has created your staff account on the GL Bajaj Training &amp; Placement Portal. You can sign in to the Admin workspace using the credentials below to access the modules assigned to your role.`)}

  ${credBox(credRows)}

  ${alertBox('For security, you will be required to change this temporary password on your first sign-in. Please keep your login credentials confidential.', 'warning')}

  ${btnPrimary('Open Admin Portal →', loginUrl)}

  ${emailSmall(`Need additional module permissions or assistance? Contact the Main T&amp;P Administrator at <a href="mailto:tnp@glbitm.org" style="color:#C07A10;">tnp@glbitm.org</a>.`)}
  `;

  return sendMailWithRetry({
    to: params.email,
    subject: 'Your GL Bajaj T&P Staff Account Credentials',
    html: brandShell(content, `Welcome ${params.name}! Your T&P staff account is ready.`),
  });
};

// ─── Trainer Welcome Email ────────────────────────────────────
export const sendTrainerWelcomeEmail = async (params: {
  email: string;
  name: string;
  password: string;
  trainerType?: string | null;
}) => {
  const firstName = (params.name || 'Trainer').trim().split(' ')[0];
  const loginUrl = `${getSiteUrl()}/login?e=${encodeURIComponent(params.email)}`;

  const credRows = [
    { label: 'Login Email', value: params.email },
    { label: 'Temp Password', value: params.password },
    { label: 'Portal Role', value: 'Trainer' },
    ...(params.trainerType ? [{ label: 'Training Track', value: params.trainerType }] : []),
  ];

  const content = `
  ${emailH2(`Welcome, ${firstName}!`)}
  ${emailP(`Your trainer account on the GL Bajaj CDC / T&amp;P Portal is ready. Sign in below to view your assigned student cohorts, check your session timetable, and mark live attendance.`)}

  ${credBox(credRows)}

  ${alertBox('For security, you will be asked to set your own password on your first sign-in. Do not share these credentials with anyone.', 'warning')}

  ${btnPrimary('Open Trainer Portal →', loginUrl)}

  ${emailSmall(`For scheduling or cohort updates, please reach out to the CDC / T&amp;P office at <a href="mailto:tnp@glbitm.org" style="color:#C07A10;">tnp@glbitm.org</a>.`)}
  `;

  return sendMailWithRetry({
    to: params.email,
    subject: 'Your GL Bajaj T&P Trainer Portal Account',
    html: brandShell(content, `Welcome ${params.name}! Your Trainer Portal account is ready.`),
  });
};

// ─── Corporate Recruiter / HR Welcome Email ───────────────────
export const sendRecruiterWelcomeEmail = async (params: {
  email: string;
  name: string;
  password: string;
  companyName?: string | null;
  designation?: string | null;
}) => {
  const firstName = (params.name || 'Partner').trim().split(' ')[0];
  const loginUrl = `${getSiteUrl()}/login?e=${encodeURIComponent(params.email)}`;
  const companySuffix = params.companyName ? ` for <strong>${params.companyName}</strong>` : '';

  const credRows = [
    { label: 'Portal Email', value: params.email },
    { label: 'Temp Password', value: params.password },
    { label: 'Account Type', value: 'Corporate Recruiter' },
    ...(params.companyName ? [{ label: 'Organization', value: params.companyName }] : []),
    ...(params.designation ? [{ label: 'Designation', value: params.designation }] : []),
  ];

  const content = `
  ${emailH2(`Welcome, ${firstName}!`)}
  ${emailP(`Thank you for partnering with GL Bajaj Institute of Technology &amp; Management. Your recruiter portal account${companySuffix} has been provisioned. Sign in to review your scheduled campus drives, shortlisted candidates, interview slots, and share feedback with our placement team.`)}

  ${credBox(credRows)}

  ${alertBox('For security, you will be asked to change this temporary password upon your first sign-in. Please keep these credentials confidential.', 'warning')}

  ${btnPrimary('Access Recruiter Portal →', loginUrl)}

  ${emailSmall(`Our Corporate Relations team is happy to assist you at <a href="mailto:tnp@glbitm.org" style="color:#C07A10;">tnp@glbitm.org</a> or <a href="tel:+919999908292" style="color:#C07A10;">+91 99999 08292</a>.`)}
  `;

  return sendMailWithRetry({
    to: params.email,
    subject: params.companyName
      ? `GL Bajaj T&P Recruiter Portal Access — ${params.companyName}`
      : 'GL Bajaj T&P Recruiter Portal Access',
    html: brandShell(content, `Your recruiter portal account for GL Bajaj T&P is ready.`),
  });
};

// ─── Placement Coordinator Welcome / Promotion Email ──────────
export const sendCoordinatorWelcomeEmail = async (params: {
  email: string;
  name: string;
  password?: string | null;
  coordinatorRole?: string | null;
  driveCount?: number;
}) => {
  const firstName = (params.name || 'Coordinator').trim().split(' ')[0];
  const isNewAccount = Boolean(params.password);
  const loginUrl = `${getSiteUrl()}/login?e=${encodeURIComponent(params.email)}`;
  const roleTitle = params.coordinatorRole || 'Drive Coordinator';

  const credRows = [
    { label: 'Login Email', value: params.email },
    { label: 'Coordinator Role', value: roleTitle },
    ...(isNewAccount && params.password ? [{ label: 'Temp Password', value: params.password }] : []),
    ...(params.driveCount && params.driveCount > 0 ? [{ label: 'Assigned Drives', value: String(params.driveCount) }] : []),
  ];

  const intro = isNewAccount
    ? `You have been designated as a <strong>${roleTitle}</strong> at GL Bajaj T&amp;P Cell. Sign in with the temporary credentials below to unlock your <strong>Coordinator Desk</strong> and assist with drive operations, candidate pipelines, and panel rosters.`
    : `Congratulations! You have been appointed as a <strong>${roleTitle}</strong> at GL Bajaj T&amp;P Cell. The <strong>Coordinator Desk</strong> is now unlocked in your existing student portal.`;

  const content = `
  ${emailH2(`Welcome Aboard, ${firstName}!`)}
  ${emailP(intro)}

  ${credBox(credRows)}

  ${isNewAccount ? alertBox('You will be asked to set a new password immediately on your first sign-in. Do not share these credentials with anyone.', 'warning') : alertBox('Please handle all student and recruiter drive information responsibly in accordance with T&amp;P Cell guidelines.', 'info')}

  ${btnPrimary(isNewAccount ? 'Sign In to Coordinator Desk →' : 'Open Coordinator Desk →', isNewAccount ? loginUrl : `${getSiteUrl()}/student/coordinator`)}

  ${emailSmall(`For drive coordination queries, reach out to the T&amp;P office at <a href="mailto:tnp@glbitm.org" style="color:#C07A10;">tnp@glbitm.org</a>.`)}
  `;

  return sendMailWithRetry({
    to: params.email,
    subject: `Appointed as ${roleTitle} — GL Bajaj T&P Cell`,
    html: brandShell(content, `You have been appointed as ${roleTitle} at GL Bajaj T&P Cell.`),
  });
};

// ─── Admin Password Reset Email (Magic Link) ────────────
export const sendAdminPasswordResetEmail = async (email: string, name: string, magicToken: string) => {
  const loginUrl = `${getSiteUrl()}/api/auth/magic?token=${magicToken}`;

  const content = `
  ${emailH2('Secure Password Reset')}
  ${emailP(`Dear ${name.split(' ')[0]}, an administrator has initialized a secure password reset for your GL Bajaj T&P Portal account. Use the button below to sign in and set your new password.`)}

  ${credBox([
    { label: 'Account Email', value: email },
  ])}

  ${alertBox('This login link is valid for 48 hours and can only be used once. You will be asked to set a new password immediately upon entry.', 'warning')}

  ${btnPrimary('Secure One-Click Login →', loginUrl)}
  `;

  return sendMailWithRetry({
  to: email,
  subject: 'Secure Password Reset — GL Bajaj T&P Portal',
  html: brandShell(content, 'A secure password reset has been initialized for your account.')
 });
};

// ─── Password Reset Email ──────────────────────────────────────
export const sendPasswordResetEmail = async (email: string, name: string, otp: string) => {
 const digits = otp.split('').map(digit => `
 <span style="display:inline-block;width:44px;height:52px;background-color:#F2EAD8;border:2px solid #C07A10;border-radius:8px;margin:0 4px;font-family:Georgia,serif;font-size:26px;font-weight:700;color:#3A1C0B;text-align:center;line-height:52px;">${digit}</span>
 `).join('')

 const content = `
 ${emailH2('Reset Your Password')}
 ${emailP(`Hi ${name.split(' ')[0]}, we received a password reset request for your GL Bajaj T&P Portal account. Enter the verification code below to continue.`)}

 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;background-color:#FDF7EF;border:1px solid #E8D8C0;border-radius:12px;overflow:hidden;">
   <tr>
     <td style="padding:28px;text-align:center;">
       <p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:11px;font-weight:700;color:#7A5C42;letter-spacing:2px;text-transform:uppercase;">Your Verification Code</p>
       <div style="text-align:center;">${digits}</div>
       <p style="margin:16px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#9A7A60;">
         This code expires in <strong style="color:#3A1C0B;">10 minutes</strong>
       </p>
     </td>
   </tr>
 </table>

 ${alertBox('If you did not request a password reset, ignore this email. Your password will not change. Contact the T&P office if you are concerned about account security.', 'warning')}

 ${btnPrimary('Go to Password Reset →', `${getSiteUrl()}/forgot-password`)}

 ${emailSmall('For security: this code is single-use and will expire after it is used or after 10 minutes, whichever comes first.')}
 `;

 return sendMailWithRetry({
 to: email,
 subject: `${otp} is your GL Bajaj T&P verification code`,
 html: brandShell(content, `Your verification code is ${otp}. Expires in 10 minutes.`)
 });
};

export const sendPasswordChangedEmail = async (email: string, name: string) => {
 const loginUrl = `${getSiteUrl()}/login`;

 const content = `
 ${emailH2('Password Updated')}
 ${emailP(`Hi ${name.split(' ')[0]}, your GL Bajaj T&P Portal password was successfully changed at ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST.`)}

 ${alertBox('If you did not make this change, contact the T&P office immediately. Your account may have been compromised.', 'warning')}

 ${btnPrimary('Sign In With New Password →', loginUrl)}
 ${btnGhost('Contact T&P Office', 'mailto:tnp@glbitm.org')}
 `;

 return sendMailWithRetry({
 to: email,
 subject: 'Your GL Bajaj T&P Portal password has been changed',
 html: brandShell(content, 'Your password was successfully updated.')
 });
};

export const sendSecurityAlertEmail = async (params: {
 ip: string
 uniqueEmails: number
 userAgent?: string
}) => {
 const content = `
 ${emailH2('Security Alert')}
 ${emailP('The GL Bajaj T&P Portal detected a credential stuffing pattern and blocked the source automatically.')}

 ${credBox([
 { label: 'Alert Type', value: 'Credential Stuffing' },
 { label: 'IP Address', value: params.ip },
 { label: 'Unique Emails', value: String(params.uniqueEmails) },
 { label: 'User Agent', value: params.userAgent || 'Unknown' },
 ])}

 ${alertBox('The IP has been blocked for 24 hours. Review audit logs for additional details and determine whether further action is required.', 'warning')}
 `;

 return sendMailWithRetry({
 to: process.env.EMAIL_USER,
 subject: 'Security Alert — Credential Stuffing Detected',
 html: brandShell(content, 'Credential stuffing was detected and blocked automatically.')
 });
};
