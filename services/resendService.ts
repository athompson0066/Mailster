
import type { EmailData } from '../types';

/**
 * Service to handle bulk email sending via Resend API
 */

export interface SendEmailParams {
  apiKey: string;
  from: string;
  to: string[];
  subject: string;
  html: string;
  replyTo?: string;
}

export const sendBulkEmails = async (params: SendEmailParams) => {
  const { apiKey, from, to, subject, html, replyTo } = params;

  if (!apiKey) {
    throw new Error("Resend API Key is required.");
  }

  const results = {
    success: [] as string[],
    failed: [] as string[],
  };

  const chunks = [];
  for (let i = 0; i < to.length; i += 100) {
    chunks.push(to.slice(i, i + 100));
  }

  for (const chunk of chunks) {
    const batchData = chunk.map(recipient => ({
      from,
      to: recipient,
      subject,
      html,
      reply_to: replyTo,
    }));

    try {
      const response = await fetch('/api/send-emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ apiKey, batchData }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Proxy Batch Error:", errorData);
        chunk.forEach(email => results.failed.push(email));
      } else {
        const data = await response.json();
        chunk.forEach(email => results.success.push(email));
      }
    } catch (error) {
      console.error("Network error during bulk send:", error);
      chunk.forEach(email => results.failed.push(email));
    }
  }

  return results;
};
