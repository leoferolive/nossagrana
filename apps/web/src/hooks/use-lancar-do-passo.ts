import type { PlanoMesItem } from '@nossagrana/types';
import { useRef, useState } from 'react';

import { porQuantidade, type DadosDoPasso } from '@/components/plano/passos';
import { novaChaveIdempotencia } from '@/services/idempotencia';
import { templateTransacaoService } from '@/services/template-transacao.service';
import { useAvisoStore } from '@/stores/aviso.store';
import { useTransacaoStore } from '@/stores/transacao.store';
import { decimalParaCentavos, digitadoParaDecimal } from '@/utils/valor-monetario';

interface Opcoes {
  familiaId: string;
  mes: string;
  dados: DadosDoPasso;
  pendentes: PlanoMesItem[];
}

interface ItemPreenchido {
  templateId: string;
  valor: string;
}

const MENSAGEM_DE_FALHA =
  'Não foi possível lançar. Os valores continuam nos campos; tente de novo.';

/** Os campos com valor maior que zero, e os ids dos que têm texto que não é valor. */
const lerCampos = (pendentes: PlanoMesItem[], valores: Record<string, string>) => {
  const preenchidos: ItemPreenchido[] = [];
  const invalidos = new Set<string>();
  for (const { templateId } of pendentes) {
    const digitado = valores[templateId]?.trim() ?? '';
    if (digitado === '') continue;
    const valor = digitadoParaDecimal(digitado);
    if (valor === null) invalidos.add(templateId);
    else if (decimalParaCentavos(valor) > 0) preenchidos.push({ templateId, valor });
  }
  return { preenchidos, invalidos };
};

/**
 * Os valores digitados num passo e o lançamento em lote. Só os campos com valor maior que zero
 * vão; o botão fica travado durante a gravação (um `ref` além do estado, porque dois toques no
 * mesmo instante passariam pela checagem de estado) e cada envio leva uma chave de idempotência
 * nova. No sucesso, sinaliza a mudança (o plano recarrega) e avisa; na falha, os valores ficam.
 */
export const useLancarDoPasso = ({ familiaId, mes, dados, pendentes }: Opcoes) => {
  const [valores, setValores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const travado = useRef(false);
  const { preenchidos, invalidos } = lerCampos(pendentes, valores);
  const totalEmCentavos = preenchidos.reduce((s, item) => s + decimalParaCentavos(item.valor), 0);

  const lancar = async () => {
    if (travado.current || preenchidos.length === 0 || invalidos.size > 0) return;
    travado.current = true;
    setEnviando(true);
    setErro(null);
    try {
      await templateTransacaoService.aplicar(
        familiaId,
        { mesReferencia: mes, itens: preenchidos },
        novaChaveIdempotencia(),
      );
      // Só o que foi enviado sai: o que a pessoa digitou durante a gravação continua nos campos.
      setValores((atuais) => {
        const restantes = { ...atuais };
        for (const { templateId } of preenchidos) delete restantes[templateId];
        return restantes;
      });
      useTransacaoStore.getState().sinalizarMudanca();
      const mensagem = `${preenchidos.length} ${porQuantidade(preenchidos.length, dados.avisoLancado)}`;
      useAvisoStore.getState().mostrar({ mensagem });
    } catch {
      setErro(MENSAGEM_DE_FALHA);
    } finally {
      travado.current = false;
      setEnviando(false);
    }
  };

  return {
    valores,
    setValor: (templateId: string, valor: string) =>
      setValores((anteriores) => ({ ...anteriores, [templateId]: valor })),
    invalidos,
    quantidadePreenchida: preenchidos.length,
    totalEmCentavos,
    enviando,
    erro,
    lancar,
  };
};
