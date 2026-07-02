import { IncomingWebhook } from '@slack/webhook';
import { config } from '../config/index.js';

const webhook = config.slack.webhookUrl ? new IncomingWebhook(config.slack.webhookUrl) : null;

export const loggerService = {
  info(message, metadata = {}) {
    console.log(message, metadata);
  },

  error(message, metadata = {}) {
    console.error(message, metadata);
  },

  async notifyHttp5xx({ error, req }) {
    if (!webhook) return;

    try {
      await webhook.send({
        text: `BildyApp API 5XX\nFecha: ${new Date().toISOString()}\nMétodo: ${req.method}\nRuta: ${req.originalUrl}\nMensaje: ${error.message}\nStack: ${error.stack ?? 'sin stack'}`
      });
    } catch (slackError) {
      console.error('No se pudo enviar el error a Slack:', slackError.message);
    }
  }
};
