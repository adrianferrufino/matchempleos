import type { Deal } from '@/lib/deals';
import { addDays, today } from '@/lib/schedule';

const nextWeek = addDays(today(), 7);
const terms = {
  starts_on: nextWeek,
  ends_on: nextWeek,
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  starts_at: '08:00:00',
  ends_at: '17:00:00',
  begins_at: `${nextWeek}T11:00:00Z`,
};

/** Carla ('2') eligió a Ana ('1'), y nadie propuso condiciones todavía. La sesión de mentira es la de Ana. */
export const deal: Deal = {
  id: 'negociacao',
  job_id: 'trabalho',
  worker_id: '1',
  employer_id: '2',
  status: 'open',
  respond_by: null,
  proposal_id: null,
  proposed_by: null,
  updated_at: '2027-01-02T12:00:00Z',
  finishes_at: null,
  cancelled_by: null,
  rate_until: null,
  other_name: 'Carla',
  proposals: null,
  jobs: {
    ...terms,
    id: 'trabalho',
    employer_id: '2',
    zone_id: 'gama',
    pay_unit: 'day',
    pay_cents: 18000,
    details: 'Dois quartos.',
    closed_at: null,
    created_at: '2027-01-02T12:00:00Z',
    notified_count: 1,
    slots: [],
    job_skills: [{ skill_id: 'pintura', level: 'basic', required: true }],
    job_addresses: null,
  },
};

/** Las mismas fechas, por R$ 200 en vez de R$ 180. */
export const proposal = {
  ...terms,
  id: 'proposta',
  pay_unit: 'day' as const,
  pay_cents: 20000,
  finishes_at: `${nextWeek}T20:00:00Z`,
};
