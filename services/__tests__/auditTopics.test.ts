import { expect, test } from 'bun:test';
import type { AuditListing } from '../../types';
import { AUDIT_TOPICS, latestTopicAudits } from '../auditTopics';

function report(number: number, title: string, summary: string): AuditListing {
  return {
    boeId: `BOE-A-2026-${number}`, title, timestamp: number,
    audit: { nivel_transparencia: 40, resumen_ciudadano: summary, banderas_rojas: [] },
  };
}

test('orders topic matches by audit date and distinguishes office rent from housing', () => {
  const housing = AUDIT_TOPICS.find(topic => topic.slug === 'vivienda')!;
  const newer = report(3, 'Plan de vivienda pública', 'Un plan de inversión');
  const older = report(2, 'Nuevas ayudas', 'Ayuda para el alquiler de viviendas');
  const unrelated = report(4, 'Subvención a una asociación', 'Incluye el alquiler de sus oficinas');
  expect(latestTopicAudits([older, unrelated, newer], housing)).toEqual([newer, older]);
});
