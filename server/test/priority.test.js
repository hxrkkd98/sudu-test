import { expect } from 'chai';
import { computePriorityScore, daysUntil } from '../src/services/priority.service.js';

const NOW = new Date('2026-06-01T10:00:00Z');
const due = (days) => new Date(Date.UTC(2026, 5, 1 + days));

describe('Priority scoring (unit)', () => {
  it('counts whole UTC days until the due date', () => {
    expect(daysUntil(due(0), NOW)).to.equal(0);
    expect(daysUntil(due(5), NOW)).to.equal(5);
    expect(daysUntil(due(-2), NOW)).to.equal(-2);
  });

  it('ranks closer deadlines higher at the same quantity', () => {
    const soon = computePriorityScore({ quantity: 100, dueDate: due(1), status: 'Pending' }, NOW);
    const later = computePriorityScore({ quantity: 100, dueDate: due(20), status: 'Pending' }, NOW);
    expect(soon).to.be.greaterThan(later);
  });

  it('ranks bigger batches higher at the same deadline', () => {
    const big = computePriorityScore({ quantity: 10_000, dueDate: due(10), status: 'Pending' }, NOW);
    const small = computePriorityScore({ quantity: 10, dueDate: due(10), status: 'Pending' }, NOW);
    expect(big).to.be.greaterThan(small);
  });

  it('stays within 1–100 and maxes out for overdue, very large orders', () => {
    expect(computePriorityScore({ quantity: 1_000_000, dueDate: due(-5), status: 'In Progress' }, NOW)).to.equal(100);
    expect(computePriorityScore({ quantity: 1, dueDate: due(365), status: 'Pending' }, NOW)).to.equal(1);
  });

  it('returns null for completed orders', () => {
    expect(computePriorityScore({ quantity: 500, dueDate: due(1), status: 'Completed' }, NOW)).to.equal(null);
  });
});
