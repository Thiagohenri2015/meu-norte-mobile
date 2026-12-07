const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function greeting(moment: Date, userName = ''): string {
  const hour = moment.getHours();
  const salute = hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
  return userName ? `${salute}, ${userName}` : salute;
}

/** Ex.: "Segunda-feira, 7 de dezembro". Sem depender do Intl do aparelho. */
export function longDate(moment: Date): string {
  return `${WEEKDAYS[moment.getDay()]}, ${moment.getDate()} de ${MONTHS[moment.getMonth()]}`;
}
