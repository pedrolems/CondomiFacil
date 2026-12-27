// O que todo envio de ação tem em comum: chave de idempotência, erros, espera do 429, confirmação em
// diálogo e releitura dos dados do condomínio.
import { useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react-native';
import { Banner, Button, Dialog, lerData, SelectField, Text } from '@condomifacil/ui';
import { errosPorCampo } from '../../compartilhado/utilitarios/erros-de-dados';
import { useChaveDeIdempotencia } from '../../compartilhado/utilitarios/idempotencia';
import { ErroApi } from '../../infraestrutura/api/erros';
import { usePausa } from '../acesso/hooks';
import { conferirCom, useApi, useAtualizarDados, type Destino, type Esquema } from './consultas';

type Erros<C extends string> = { porCampo: Partial<Record<C, string>>; geral?: string };

/** POST em `caminho`, relativo ao prefixo do destino. */
export function useEnvio<C extends string = never, R = unknown>(
  destino: Destino,
  {
    esquema,
    campos = [],
    aoConcluir,
  }: { esquema: Esquema; campos?: readonly C[]; aoConcluir: (resposta: R) => void },
) {
  const { cliente, opcoes, base } = useApi(destino);
  const atualizar = useAtualizarDados(destino);
  const conferir = conferirCom(destino, esquema);
  const idempotencia = useChaveDeIdempotencia();
  const { pausado, pausar } = usePausa();
  const [erros, setErros] = useState<Erros<C>>({ porCampo: {} });

  const mutacao = useMutation({
    mutationFn: async ({ caminho, corpo }: { caminho: string; corpo: unknown }) =>
      conferir<R>(
        await cliente.requisitar(
          'POST',
          `${base}/${caminho}`,
          corpo,
          opcoes(undefined, idempotencia.chavePara([caminho, corpo])),
        ),
      ),
    // Aqui, e não no `mutate`: a releitura pode desmontar quem pediu.
    onSuccess: (resposta) => {
      idempotencia.concluir();
      aoConcluir(resposta);
      void atualizar();
    },
    onError: (e) => {
      if (e instanceof ErroApi && e.status === 429) pausar(e.esperarSegundos ?? 60);
      setErros(errosPorCampo(e, campos));
      if (e instanceof ErroApi && e.status === 409) void atualizar();
    },
  });

  return {
    erros: erros.porCampo,
    geral: erros.geral,
    pendente: mutacao.isPending,
    pausado,
    /** Validação local: mostra os erros e não envia. */
    recusar: (porCampo: Partial<Record<C, string>>) => {
      setErros({ porCampo });
      return Object.values(porCampo).some(Boolean);
    },
    enviar: (caminho: string, corpo: unknown) => {
      setErros({ porCampo: {} });
      mutacao.mutate({ caminho, corpo });
    },
  };
}

export function BotaoDeEnvio({
  envio,
  rotulo,
  onPress,
}: {
  envio: { geral?: string; pendente: boolean; pausado: boolean };
  rotulo: string;
  onPress: () => void;
}) {
  return (
    <>
      {envio.geral && <Banner tom="danger" texto={envio.geral} anunciar />}
      <Button
        rotulo={rotulo}
        carregando={envio.pendente}
        onPress={onPress}
        {...(envio.pausado
          ? ({
              desabilitado: true,
              motivoDesabilitado: 'Aguarde um pouco para tentar de novo.',
            } as const)
          : ({ desabilitado: false } as const))}
      />
    </>
  );
}

/** Botão que abre um diálogo; o conteúdo nasce limpo a cada abertura. */
export function AcaoEmDialogo({
  rotulo,
  nomeAcessivel,
  titulo,
  icone,
  variante = 'secundario',
  children,
}: {
  rotulo: string;
  nomeAcessivel?: string;
  titulo: string;
  icone?: LucideIcon;
  variante?: 'primario' | 'secundario' | 'texto';
  children: (fechar: () => void) => ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const fechar = () => setAberto(false);
  return (
    <>
      <Button
        rotulo={rotulo}
        nomeAcessivel={nomeAcessivel}
        icone={icone}
        variante={variante}
        onPress={() => setAberto(true)}
      />
      <Dialog titulo={titulo} visivel={aberto} aoFechar={fechar}>
        {aberto && children(fechar)}
        <Button rotulo="Voltar" variante="secundario" onPress={fechar} />
      </Dialog>
    </>
  );
}

/** Motivo em lista fechada; "Outro" nunca abre texto livre. */
export function Motivo({
  opcoes,
  valor,
  onChange,
  erro,
  obrigatorio,
}: {
  opcoes: Record<string, string>;
  valor: string;
  onChange: (valor: string) => void;
  erro?: string;
  obrigatorio?: boolean;
}) {
  return (
    <SelectField
      rotulo={obrigatorio ? 'Motivo' : 'Motivo (opcional)'}
      valor={obrigatorio && !valor ? null : valor}
      erro={erro}
      onChange={onChange}
      opcoes={[
        ...(obrigatorio ? [] : [{ valor: '', rotulo: 'Sem motivo' }]),
        ...Object.entries(opcoes).map(([v, rotulo]) => ({ valor: v, rotulo })),
      ]}
    />
  );
}

export const Efeito = ({ children }: { children: string }) => <Text>{children}</Text>;

/** Data digitada: `dia` em `aaaa-mm-dd` ou o erro do campo. */
export function conferirData(
  texto: string,
  regras: { hoje?: string; minimo?: string; antesDoMinimo?: string } = {},
): { dia: string; erro?: undefined } | { dia?: undefined; erro: string } {
  if (!texto) return { erro: 'Informe a data.' };
  const dia = lerData(texto);
  if (!dia) return { erro: 'Informe uma data válida, como 31/12/2026.' };
  if (regras.hoje && dia > regras.hoje) return { erro: 'A data não pode ser futura.' };
  if (regras.minimo && dia < regras.minimo) return { erro: regras.antesDoMinimo! };
  return { dia };
}
