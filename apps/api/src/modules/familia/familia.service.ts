import {
  CATEGORIA_PADRAO_LAZER,
  CATEGORIA_SISTEMA_COFRINHO,
  CATEGORIAS_PADRAO_DESPESA,
  CATEGORIAS_PADRAO_RECEITA,
} from '../../db/seeds/categorias-padrao.js';
import { TEMPLATES_PADRAO } from '../../db/seeds/templates-padrao.js';
import {
  NoopFamiliaLifecyclePublisher,
  type FamiliaLifecyclePublisher,
} from '../../shared/familia-lifecycle/familia-lifecycle.events.js';
import type { CategoriaRepository } from '../categoria/categoria.types.js';
import type { TemplateTransacaoRepository } from '../template-transacao/template-transacao.types.js';
import type { FamiliaRepository } from './familia.types.js';

interface CreateFamiliaInput {
  nome: string;
  usuarioId: string;
}

interface CreateFamiliaInviteInput {
  familiaId: string;
  usuarioId: string;
}

interface JoinFamiliaByInviteInput {
  codigo: string;
  usuarioId: string;
}

interface RequestFamiliaJoinInput {
  familiaId: string;
  usuarioId: string;
}

export class ForbiddenFamiliaInviteError extends Error {
  constructor() {
    super('Apenas admin pode gerar convite');
  }
}

export class InvalidFamiliaInviteCodeError extends Error {
  constructor() {
    super('Codigo de convite invalido ou expirado');
  }
}

export class FamiliaInviteAlreadyUsedError extends Error {
  constructor() {
    super('Convite ja utilizado');
  }
}

export class ForbiddenFamiliaJoinRequestListError extends Error {
  constructor() {
    super('Apenas admin pode listar solicitacoes');
  }
}

export class JoinRequestNotFoundError extends Error {
  constructor() {
    super('Solicitacao nao encontrada ou ja processada');
  }
}

export class ForbiddenFamiliaMemberRemovalError extends Error {
  constructor() {
    super('Apenas admin pode remover membro');
  }
}

export class SelfMemberRemovalError extends Error {
  constructor() {
    super('Admin nao pode remover a si mesmo');
  }
}

export class FamiliaMemberNotFoundError extends Error {
  constructor() {
    super('Membro nao encontrado na familia');
  }
}

export class ForbiddenActiveFamilySwitchError extends Error {
  constructor() {
    super('Usuario sem acesso a familia informada');
  }
}

export class ForbiddenFamiliaDeletionError extends Error {
  constructor() {
    super('Apenas admin pode excluir familia');
  }
}

export class FamiliaNotFoundError extends Error {
  constructor() {
    super('Familia nao encontrada');
  }
}

export class FamiliaService {
  constructor(
    private readonly familiaRepository: FamiliaRepository,
    private readonly categoriaRepository?: CategoriaRepository,
    private readonly templateTransacaoRepository?: TemplateTransacaoRepository,
    private readonly lifecycle: FamiliaLifecyclePublisher = new NoopFamiliaLifecyclePublisher(),
  ) {}

  async create(input: CreateFamiliaInput) {
    const familia = await this.familiaRepository.createWithAdminMembership({
      nome: input.nome,
      usuarioId: input.usuarioId,
    });

    if (this.categoriaRepository) {
      await Promise.all([
        ...CATEGORIAS_PADRAO_RECEITA.map((nome) =>
          this.categoriaRepository!.create({
            familiaId: familia.id,
            nome,
            tipo: 'receita',
            criadoPor: input.usuarioId,
          }),
        ),
        ...CATEGORIAS_PADRAO_DESPESA.map((nome) =>
          this.categoriaRepository!.create({
            familiaId: familia.id,
            nome,
            tipo: 'despesa',
            criadoPor: input.usuarioId,
            // O plano do mês acha a categoria de lazer pelo papel, não pelo nome.
            ...(nome === CATEGORIA_PADRAO_LAZER ? { papel: 'lazer' as const } : {}),
          }),
        ),
      ]);

      await this.categoriaRepository.create({
        familiaId: familia.id,
        nome: CATEGORIA_SISTEMA_COFRINHO,
        tipo: 'despesa',
        criadoPor: input.usuarioId,
        sistema: true,
      });

      // Criar templates padrão vinculados às categorias recém-criadas
      if (this.templateTransacaoRepository) {
        const categorias = await this.categoriaRepository.listByFamiliaId({
          familiaId: familia.id,
        });
        const catMap = new Map(categorias.map((c) => [`${c.nome}:${c.tipo}`, c.id]));

        await Promise.all(
          TEMPLATES_PADRAO.map((t) => {
            const categoriaId = catMap.get(`${t.categoria}:${t.tipo}`) ?? null;
            return this.templateTransacaoRepository!.create({
              familiaId: familia.id,
              nome: t.nome,
              tipo: t.tipo,
              categoriaId,
              ordem: t.ordem,
              criadoPor: input.usuarioId,
            });
          }),
        );
      }
    }

    return familia;
  }

  async createInvite(input: CreateFamiliaInviteInput) {
    const isAdmin = await this.familiaRepository.isUserAdmin({
      familiaId: input.familiaId,
      usuarioId: input.usuarioId,
    });

    if (!isAdmin) {
      throw new ForbiddenFamiliaInviteError();
    }

    const convite = await this.familiaRepository.createInvite({
      familiaId: input.familiaId,
      criadoPor: input.usuarioId,
    });
    // Família excluída entre a checagem de escopo e o INSERT (#66): sem convite.
    if (!convite) throw new FamiliaNotFoundError();
    return convite;
  }

  async joinByInvite(input: JoinFamiliaByInviteInput) {
    const resultado = await this.familiaRepository.joinByInvite({
      codigo: input.codigo,
      usuarioId: input.usuarioId,
    });

    if ('familia' in resultado) {
      return resultado.familia;
    }

    if (resultado.status === 'usado') {
      throw new FamiliaInviteAlreadyUsedError();
    }

    throw new InvalidFamiliaInviteCodeError();
  }

  async requestJoin(input: RequestFamiliaJoinInput) {
    const solicitacao = await this.familiaRepository.requestJoin({
      familiaId: input.familiaId,
      usuarioId: input.usuarioId,
    });
    if (!solicitacao) throw new FamiliaNotFoundError();
    return solicitacao;
  }

  async listPendingJoinRequests(input: { familiaId: string; usuarioId: string }) {
    const isAdmin = await this.familiaRepository.isUserAdmin({
      familiaId: input.familiaId,
      usuarioId: input.usuarioId,
    });

    if (!isAdmin) {
      throw new ForbiddenFamiliaJoinRequestListError();
    }

    return this.familiaRepository.listPendingJoinRequests({
      familiaId: input.familiaId,
    });
  }

  async reviewJoinRequest(input: {
    solicitacaoId: string;
    familiaId: string;
    usuarioId: string;
    acao: 'aprovar' | 'rejeitar';
  }) {
    const isAdmin = await this.familiaRepository.isUserAdmin({
      familiaId: input.familiaId,
      usuarioId: input.usuarioId,
    });

    if (!isAdmin) {
      throw new ForbiddenFamiliaJoinRequestListError();
    }

    const reviewed = await this.familiaRepository.reviewJoinRequest({
      solicitacaoId: input.solicitacaoId,
      familiaId: input.familiaId,
      adminId: input.usuarioId,
      acao: input.acao,
    });

    if (!reviewed) {
      throw new JoinRequestNotFoundError();
    }

    return reviewed;
  }

  async listMembers(input: { familiaId: string }) {
    return this.familiaRepository.listMembers({
      familiaId: input.familiaId,
    });
  }

  async removeMember(input: { familiaId: string; usuarioId: string; actorId: string }) {
    const isAdmin = await this.familiaRepository.isUserAdmin({
      familiaId: input.familiaId,
      usuarioId: input.actorId,
    });

    if (!isAdmin) {
      throw new ForbiddenFamiliaMemberRemovalError();
    }

    if (input.usuarioId === input.actorId) {
      throw new SelfMemberRemovalError();
    }

    const removed = await this.familiaRepository.removeMember({
      familiaId: input.familiaId,
      usuarioId: input.usuarioId,
    });

    if (!removed) {
      throw new FamiliaMemberNotFoundError();
    }

    // Só depois do commit: falha antes dele nunca fecha sockets (#119).
    this.lifecycle.membroRemovido(input.familiaId, input.usuarioId);
  }

  async switchActiveFamily(input: { familiaId: string; usuarioId: string }) {
    const hasMembership = await this.familiaRepository.hasMembership({
      familiaId: input.familiaId,
      usuarioId: input.usuarioId,
    });

    if (!hasMembership) {
      throw new ForbiddenActiveFamilySwitchError();
    }

    return {
      familiaIdAtiva: input.familiaId,
    };
  }

  async deleteFamily(input: { familiaId: string; usuarioId: string }) {
    const isAdmin = await this.familiaRepository.isUserAdmin({
      familiaId: input.familiaId,
      usuarioId: input.usuarioId,
    });

    if (!isAdmin) {
      throw new ForbiddenFamiliaDeletionError();
    }

    const deleted = await this.familiaRepository.deleteFamily({
      familiaId: input.familiaId,
    });

    if (!deleted) {
      throw new FamiliaNotFoundError();
    }

    // Só depois do commit: falha antes dele nunca fecha sockets (#66).
    this.lifecycle.familiaExcluida(input.familiaId);
  }

  async listMinhas(input: { usuarioId: string }) {
    return this.familiaRepository.listFamiliasByUsuarioId({
      usuarioId: input.usuarioId,
    });
  }

  async buscarPorNome(input: { nome: string }) {
    return this.familiaRepository.buscarPorNome(input.nome);
  }
}
