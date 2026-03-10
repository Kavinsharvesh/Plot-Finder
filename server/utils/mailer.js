const nodemailer = require('nodemailer');

const createTransporter = () => {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) return null;

    return nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
    });
};

const sendMail = async ({ to, subject, html }) => {
    const transporter = createTransporter();
    const from = process.env.MAIL_FROM || process.env.SMTP_USER;

    if (!transporter || !from) {
        console.warn('SMTP not configured. Skipping email send.');
        return { skipped: true };
    }

    await transporter.sendMail({ from, to, subject, html });
    return { sent: true };
};

module.exports = { sendMail };
