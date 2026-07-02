import nodemailer from 'nodemailer';
import { config, hasMailConfig } from '../config/index.js';

const createTransport = () => {
  if (!hasMailConfig()) return null;

  return nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: config.mail.secure,
    auth: {
      user: config.mail.user,
      pass: config.mail.pass
    }
  });
};

export const mailService = {
  async sendVerificationCode({ to, code }) {
    const transporter = createTransport();

    if (!transporter) {
      console.log(`[mail:dev] Código de verificación para ${to}: ${code}`);
      return { skipped: true };
    }

    return transporter.sendMail({
      from: config.mail.from,
      to,
      subject: 'Código de verificación de BildyApp',
      text: `Tu código de verificación es ${code}`,
      html: `<p>Tu código de verificación es <strong>${code}</strong>.</p>`
    });
  }
};
