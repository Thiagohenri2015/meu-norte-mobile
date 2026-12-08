export { longDate } from './dates';

export function greeting(moment: Date, userName = ''): string {
  const hour = moment.getHours();
  const salute = hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
  return userName ? `${salute}, ${userName}` : salute;
}
