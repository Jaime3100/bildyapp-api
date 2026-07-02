import { EventEmitter } from 'node:events';

class NotificationService extends EventEmitter {}

export const notificationService = new NotificationService();

notificationService.on('user:registered', ({ userId, email }) => {
  console.log(`[event:user:registered] userId=${userId} email=${email}`);
});

notificationService.on('user:verified', ({ userId, email }) => {
  console.log(`[event:user:verified] userId=${userId} email=${email}`);
});

notificationService.on('user:invited', ({ invitedBy, userId, email, company }) => {
  console.log(`[event:user:invited] invitedBy=${invitedBy} userId=${userId} email=${email} company=${company}`);
});

notificationService.on('user:deleted', ({ userId, soft }) => {
  console.log(`[event:user:deleted] userId=${userId} soft=${soft}`);
});
