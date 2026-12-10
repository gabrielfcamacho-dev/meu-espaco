import { dueLabel, projectColor } from './labels';
import { Task } from './models';

const task = (overrides: Partial<Task>): Task => ({
  id: 1,
  title: 'T',
  status: 'todo',
  due_date: null,
  assignee_initials: null,
  project: null,
  ...overrides,
});

describe('labels', () => {
  it('rotula o prazo da tarefa', () => {
    const today = '2026-12-09';
    expect(dueLabel(task({ status: 'done', due_date: today }), today)).toBe('✓ Concluída');
    expect(dueLabel(task({}), today)).toBe('Sem prazo');
    expect(dueLabel(task({ due_date: '2026-12-09' }), today)).toBe('◷ Hoje');
    expect(dueLabel(task({ due_date: '2026-12-10' }), today)).toBe('◷ Amanhã');
    expect(dueLabel(task({ due_date: '2026-12-24' }), today)).toBe('◷ 24 dez');
  });

  it('usa violeta para cor desconhecida', () => {
    expect(projectColor({ color: 'green' })).toBe('green');
    expect(projectColor({ color: 'pink' })).toBe('violet');
    expect(projectColor(null)).toBe('violet');
  });
});
