import { analyzeCapture } from '../../src/application/services/captureParser';

// 08/12/2026 é uma terça-feira.
const TODAY = '2026-12-08';

describe('captura rápida: leitura do texto', () => {
  it('reconhece "amanhã" e sugere tarefa', () => {
    expect(analyzeCapture('Pagar boleto amanhã', TODAY)).toEqual({ title: 'Pagar boleto', date: '2026-12-09', time: null, suggestion: 'task' });
  });

  it('reconhece dia da semana e horário e sugere compromisso', () => {
    expect(analyzeCapture('Dentista sexta às 14h', TODAY)).toEqual({ title: 'Dentista', date: '2026-12-11', time: '14:00', suggestion: 'appointment' });
  });

  it('entende horários como 9h30, 14:15 e "às 10"', () => {
    expect(analyzeCapture('Reunião com equipe 9h30', TODAY)).toMatchObject({ title: 'Reunião com equipe', time: '09:30', date: null, suggestion: 'appointment' });
    expect(analyzeCapture('Ligar para o banco 14:15', TODAY).time).toBe('14:15');
    expect(analyzeCapture('consulta hoje às 10', TODAY)).toMatchObject({ title: 'consulta', date: TODAY, time: '10:00' });
  });

  it('ignora horários inválidos', () => {
    expect(analyzeCapture('Algo às 25h', TODAY).time).toBeNull();
  });

  it('"terça" é hoje; "próxima terça" é a semana que vem', () => {
    expect(analyzeCapture('Comprar pão na terça', TODAY)).toMatchObject({ title: 'Comprar pão', date: TODAY });
    expect(analyzeCapture('Culto na próxima terça-feira', TODAY)).toMatchObject({ title: 'Culto', date: '2026-12-15' });
  });

  it('"dia N" vai para o próximo dia N', () => {
    expect(analyzeCapture('Pagar aluguel dia 5', TODAY)).toMatchObject({ title: 'Pagar aluguel', date: '2027-01-05' });
    expect(analyzeCapture('Pagar luz dia 20', TODAY).date).toBe('2026-12-20');
  });

  it('entende dd/mm e passa para o ano seguinte se a data já passou', () => {
    expect(analyzeCapture('Aniversário da Ana 25/12', TODAY)).toMatchObject({ title: 'Aniversário da Ana', date: '2026-12-25', suggestion: 'appointment' });
    expect(analyzeCapture('Renovar CNH 10/03', TODAY).date).toBe('2027-03-10');
    expect(analyzeCapture('Prova 31/02', TODAY).date).toBeNull();
  });

  it('sugere oração e mantém o texto', () => {
    expect(analyzeCapture('Orar pela saúde da minha mãe', TODAY)).toMatchObject({ title: 'Orar pela saúde da minha mãe', suggestion: 'prayer' });
  });

  it('texto comum fica como anotação, sem sugestão', () => {
    expect(analyzeCapture('Ideia para o blog', TODAY)).toEqual({ title: 'Ideia para o blog', date: null, time: null, suggestion: null });
    expect(analyzeCapture('   ', TODAY).suggestion).toBeNull();
  });

  it('usa só a primeira linha para data e título', () => {
    expect(analyzeCapture('Comprar presente amanhã\nalgo azul, dia 20', TODAY)).toMatchObject({ title: 'Comprar presente', date: '2026-12-09' });
  });
});
