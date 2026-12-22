import { describe, expect, it } from 'vitest';

import { InMemoryReferenciaOwnershipRepository } from './referencia-ownership.repository.js';
import {
  ReferenciaInvalidaError,
  ReferenciaOwnershipValidator,
} from './referencia-ownership.validator.js';

const FAMILIA_A = 'familia-a';
const FAMILIA_B = 'familia-b';

function setup() {
  const repository = new InMemoryReferenciaOwnershipRepository();
  repository.addMembro({ id: 'ana', familiaId: FAMILIA_A });
  repository.addMembro({ id: 'bia', familiaId: FAMILIA_B });
  return new ReferenciaOwnershipValidator(repository);
}

describe('ReferenciaOwnershipValidator — membro da família', () => {
  it('aceita um membro da própria família', async () => {
    await expect(
      setup().validar({ familiaId: FAMILIA_A, membro: { id: 'ana', exigirAtiva: true } }),
    ).resolves.toBeUndefined();
  });

  it('rejeita quem é membro só de outra família, sem revelar que existe', async () => {
    const erro = await setup()
      .validar({ familiaId: FAMILIA_A, membro: { id: 'bia', exigirAtiva: true } })
      .catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ReferenciaInvalidaError);
    expect(erro).toMatchObject({ entidade: 'membro', motivo: 'nao_encontrada' });
    expect((erro as Error).message).toContain('"bia"');
    expect((erro as Error).message).toContain(FAMILIA_A);
  });

  it('rejeita um id que não é membro de nenhuma família', async () => {
    await expect(
      setup().validar({ familiaId: FAMILIA_A, membro: { id: 'ninguem', exigirAtiva: true } }),
    ).rejects.toMatchObject({ entidade: 'membro' });
  });
});
