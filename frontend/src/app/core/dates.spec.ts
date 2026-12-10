import { addDays, fromNow, greeting, longDay, shortDay, weekRange } from './dates';

describe('dates', () => {
  it('soma dias atravessando o mês', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
  });

  it('semana vai de domingo a sábado', () => {
    expect(weekRange('2026-12-09')).toEqual({ start: '2026-12-06', end: '2026-12-12' });
    expect(weekRange('2026-12-06')).toEqual({ start: '2026-12-06', end: '2026-12-12' });
    expect(weekRange('2026-12-12')).toEqual({ start: '2026-12-06', end: '2026-12-12' });
  });

  it('formata datas em português', () => {
    expect(longDay('2026-12-09')).toBe('Quarta-feira, 9 de dezembro');
    expect(shortDay('2026-12-09')).toBe('09 dez');
  });

  it('descreve quanto falta para um horário', () => {
    const now = new Date('2026-12-09T10:00:00-03:00').getTime();
    expect(fromNow('2026-12-09T10:25:00-03:00', now)).toBe('em 25 minutos');
    expect(fromNow('2026-12-09T12:00:00-03:00', now)).toBe('em 2 horas');
  });

  it('saúda conforme a hora no fuso do painel', () => {
    const zone = 'America/Sao_Paulo';
    expect(greeting(zone, new Date('2026-12-09T08:00:00-03:00'))).toBe('Bom dia');
    expect(greeting(zone, new Date('2026-12-09T14:00:00-03:00'))).toBe('Boa tarde');
    expect(greeting(zone, new Date('2026-12-09T21:00:00-03:00'))).toBe('Boa noite');
  });
});
