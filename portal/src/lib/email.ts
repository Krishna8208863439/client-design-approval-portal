import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.EMAIL_FROM ?? "noreply@example.com";

export async function sendDesignUploadedEmail(
  to: string,
  clientName: string,
  projectName: string,
  designTitle: string,
  designUrl: string
) {
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY.startsWith("re_your")) {
    console.log("[Email skipped - no real API key] Design uploaded to:", to);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: `New Design Available: ${designTitle}`,
    html: `
      <h2>Hi ${clientName},</h2>
      <p>A new design <strong>${designTitle}</strong> has been uploaded to project <strong>${projectName}</strong>.</p>
      <p>Please review it and provide your feedback.</p>
      <a href="${designUrl}" style="background:#4f46e5;color:white;padding:10px 20px;border-radius:5px;text-decoration:none;">
        View Design
      </a>
    `,
  });
}

export async function sendApprovalStatusEmail(
  to: string,
  designerName: string,
  designTitle: string,
  status: string,
  designUrl: string
) {
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY.startsWith("re_your")) {
    console.log("[Email skipped - no real API key] Status update to:", to);
    return;
  }

  const statusLabel = status === "APPROVED" ? "Approved ✅" : status === "REJECTED" ? "Rejected ❌" : "Revision Requested 🔄";

  await resend.emails.send({
    from: FROM,
    to,
    subject: `Design ${statusLabel}: ${designTitle}`,
    html: `
      <h2>Hi ${designerName},</h2>
      <p>Your design <strong>${designTitle}</strong> has been updated to status: <strong>${statusLabel}</strong>.</p>
      <a href="${designUrl}" style="background:#4f46e5;color:white;padding:10px 20px;border-radius:5px;text-decoration:none;">
        View Design
      </a>
    `,
  });
}

export async function sendCommentEmail(
  to: string,
  recipientName: string,
  commenterName: string,
  designTitle: string,
  comment: string,
  designUrl: string
) {
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY.startsWith("re_your")) {
    console.log("[Email skipped - no real API key] Comment notification to:", to);
    return;
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: `New comment on ${designTitle}`,
    html: `
      <h2>Hi ${recipientName},</h2>
      <p><strong>${commenterName}</strong> left a comment on <strong>${designTitle}</strong>:</p>
      <blockquote style="border-left:3px solid #4f46e5;padding-left:12px;color:#555;">${comment}</blockquote>
      <a href="${designUrl}" style="background:#4f46e5;color:white;padding:10px 20px;border-radius:5px;text-decoration:none;">
        View Design
      </a>
    `,
  });
}
