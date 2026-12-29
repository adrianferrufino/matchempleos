import { checkContact, deadlineOf, stateOf, termsOf } from '@/lib/deals';
import { newProposal } from '@/lib/job-draft';
import { dealOf } from '@/lib/jobs';
import { deal, proposal } from '@/testing/deal';

jest.mock('@/lib/supabase', () => ({}));

it('muestra las condiciones propuestas o, si no hay, las publicadas', () => {
  expect(termsOf(deal.jobs, null)).toEqual(deal.jobs);
  expect(termsOf(deal.jobs, proposal)).toMatchObject({ ...deal.jobs, pay_cents: 20000 });
});

it('dice en qué está la negociación para quien la mira', () => {
  const proposed = { ...deal, proposed_by: deal.worker_id };
  expect(stateOf(deal, deal.worker_id)).toBe('new');
  expect([deal.worker_id, deal.employer_id].map((id) => stateOf(proposed, id))).toEqual(['mine', 'theirs']);
  expect(stateOf({ ...proposed, status: 'agreed', finishes_at: proposal.finishes_at }, deal.worker_id)).toBe('agreed');
  expect(stateOf({ ...proposed, status: 'ended' }, deal.worker_id)).toBe('ended');
});

it('un acuerdo cumplido o cancelado se distingue de una negociación que terminó sin acuerdo', () => {
  const finishes_at = new Date(Date.now() - 1).toISOString();
  const finished = { ...deal, status: 'agreed' as const, finishes_at };
  expect(stateOf(finished, deal.worker_id)).toBe('finished');
  expect(stateOf({ ...finished, status: 'ended' }, deal.worker_id)).toBe('finished');
  expect(stateOf({ ...finished, status: 'ended', cancelled_by: deal.worker_id }, deal.worker_id)).toBe('cancelled');
});

it('el trabajo sigue ligado a su acuerdo cuando se cumple, y no cuando se cancela', () => {
  const ended = { ...deal, status: 'ended' as const };
  const past = new Date(Date.now() - 1).toISOString();
  expect(dealOf({ deals: [ended] })).toBeUndefined();
  expect(dealOf({ deals: [ended, { ...ended, id: 'feito', finishes_at: past }] })?.id).toBe('feito');
  expect(dealOf({ deals: [{ ...ended, finishes_at: past, cancelled_by: '1' }] })).toBeUndefined();
});

it('el plazo cuenta solo mientras se espera la respuesta', () => {
  const respond_by = new Date(Date.now() + 60_000).toISOString();
  expect(deadlineOf({ ...deal, respond_by })).toBe(respond_by);
  expect(deadlineOf({ ...deal, respond_by: new Date(Date.now() - 1).toISOString() })).toBeNull();
  expect(deadlineOf({ ...deal, respond_by, status: 'ended' })).toBeNull();
  expect(deadlineOf(deal)).toBeNull();
});

it('pide el teléfono a los dos, y la dirección solo a quien contrata', () => {
  const contact = { phone: '(61) 99999-8888', address: ' QI ' };
  expect(checkContact(contact, 'worker')).toEqual({});
  expect(checkContact(contact, 'employer')).toEqual({ address: 'contact.addressMissing' });
  expect(checkContact({ phone: '99999', address: 'QI 9, casa 12' }, 'employer')).toEqual({ phone: 'contact.phoneInvalid' });
});

it('una propuesta nueva empieza con las condiciones que valen, y con otro id', () => {
  expect(newProposal(deal.jobs)).toEqual({
    ...deal.jobs,
    id: expect.not.stringMatching(/^trabalho$/),
    starts_at: '08:00',
    ends_at: '17:00',
  });
});
