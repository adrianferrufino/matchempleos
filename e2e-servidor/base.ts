/// <reference types="node" />
import { execSync } from 'node:child_process';

import { addDays, today } from '../src/lib/schedule';

/** Cambia la base local directamente. Solo para esperar sin esperar y para lo que hace quien administra la app. */
function query(sql: string) {
  execSync('npx supabase db query', { input: sql, stdio: ['pipe', 'ignore', 'inherit'] });
}

/** Como si el trabajo acordado hubiera empezado ayer. */
export const startJob = (dealId: string) =>
  query(`update public.proposals set starts_on = '${addDays(today(), -1)}'
    where id = (select proposal_id from public.negotiations where id = '${dealId}')`);

export const suspend = (userId: string) => query(`select private.suspend('${userId}')`);
