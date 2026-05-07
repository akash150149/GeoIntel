const { Resend } = require('resend');
require('dotenv').config();

async function sendEmail(htmlContent) {
  console.log('Sending email...');

  if (!process.env.RESEND_API_KEY || !process.env.RECIPIENT_EMAIL) {
    console.warn('RESEND_API_KEY or RECIPIENT_EMAIL is missing. Email will not be sent.');
    return;
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  try {
    const data = await resend.emails.send({
      from: 'UPSC News Aggregator <onboarding@resend.dev>', // Resend provides this default testing domain
      to: [process.env.RECIPIENT_EMAIL],
      subject: `UPSC Daily Brief - ${today}`,
      html: htmlContent,
    });

    console.log('Email sent successfully!', data);
  } catch (error) {
    console.error('Failed to send email:', error);
  }
}

module.exports = { sendEmail };
