import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Banner, Button, SelectField, TextField } from '@condomifacil/ui';
import { ErroAoCarregar } from '../../compartilhado/componentes/Estados';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { errosPorCampo } from '../../compartilhado/utilitarios/erros-de-dados';
import { useChaveDeIdempotencia } from '../../compartilhado/utilitarios/idempotencia';
import { ErroApi } from '../../infraestrutura/api/erros';
import { usePausa } from '../acesso/hooks';
import { EMAIL_VALIDO } from '../acesso/validacao';
import { nomeDaUnidade } from '../contexto/papeis';
import { Formulario, Titulo } from './comum';
import {
  useBlocos,
  usePreCadastrar,
  useTodasAsUnidades,
  useVinculosDaUnidade,
  type Painel,
  type PreCadastro as Entrada,
} from './consultas';
import { TIPO_DE_VINCULO } from './rotulos';

type Tipo = Entrada['tipo'];

const TIPOS: { valor: Tipo; rotulo: string }[] = [
  { valor: 'morador', rotulo: 'Morador' },
  { valor: 'proprietario_nao_residente', rotulo: 'Proprietário não residente' },
  { valor: 'funcionario', rotulo: 'Funcionário' },
  { valor: 'sindico', rotulo: 'Síndico' },
  { valor: 'subsindico', rotulo: 'Subsíndico' },
  { valor: 'conselho_fiscal', rotulo: 'Conselho fiscal' },
];

const CAMPOS = [
  'tipo',
  'nome',
  'email',
  'unidade_id',
  'tipo_vinculo',
  'responsavel_vinculo_unidade_id',
  'setor',
  'empresa_nome',
] as const;
type Erros = Partial<Record<(typeof CAMPOS)[number], string>>;

export function PreCadastro({ painel }: { painel: Painel }) {
  const router = useRouter();
  const avisar = useAvisar();
  const cadastrar = usePreCadastrar(painel);
  const idempotencia = useChaveDeIdempotencia();
  const { pausado, pausar } = usePausa();
  const [tipo, setTipo] = useState<Tipo | null>(null);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [unidade, setUnidade] = useState<string | null>(null);
  const [vinculo, setVinculo] = useState<Entrada['tipo_vinculo']>(null);
  const [responsavel, setResponsavel] = useState<string | null>(null);
  const [setor, setSetor] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [geral, setGeral] = useState<string>();

  const comUnidade = tipo === 'morador' || tipo === 'proprietario_nao_residente';
  const dependente = tipo === 'morador' && vinculo === 'dependente';
  const unidades = useTodasAsUnidades(painel, comUnidade);
  const blocos = useBlocos(painel);
  const pessoas = useVinculosDaUnidade(painel, dependente ? unidade : null);
  const responsaveis = (pessoas.data ?? []).flatMap((p) =>
    p.unidades
      .filter((u) => u.unidade_id === unidade && u.tipo_vinculo !== 'dependente')
      .map((u) => ({
        valor: u.vinculo_unidade_id,
        rotulo: `${p.nome} · ${TIPO_DE_VINCULO[u.tipo_vinculo]}`,
      })),
  );
  const falhaDeLista = (comUnidade && unidades.error) || (dependente && pessoas.error);

  const enviar = () => {
    const locais: Erros = {};
    const obrigatorio = 'Campo obrigatório.';
    if (!tipo) locais.tipo = obrigatorio;
    if (!nome.trim()) locais.nome = obrigatorio;
    if (!EMAIL_VALIDO.test(email.trim())) {
      locais.email = 'Informe um e-mail válido, como nome@email.com.';
    }
    if (comUnidade && !unidade) locais.unidade_id = obrigatorio;
    if (tipo === 'morador' && !vinculo) locais.tipo_vinculo = obrigatorio;
    if (dependente && !responsavel) locais.responsavel_vinculo_unidade_id = obrigatorio;
    if (tipo === 'funcionario' && !setor.trim()) locais.setor = obrigatorio;
    setErros(locais);
    setGeral(undefined);
    if (!tipo || Object.keys(locais).length) return;

    // Só os campos que valem para o tipo (contrato `PreCadastroAdministradora`).
    const corpo: Entrada = {
      nome: nome.trim(),
      email: email.trim(),
      tipo,
      ...(comUnidade && { unidade_id: unidade }),
      ...(tipo === 'morador' && { tipo_vinculo: vinculo }),
      ...(dependente && { responsavel_vinculo_unidade_id: responsavel }),
      ...(tipo === 'funcionario' && { setor: setor.trim(), empresa_nome: empresa.trim() || null }),
    };
    cadastrar.mutate(
      { corpo, chave: idempotencia.chavePara(corpo) },
      {
        onSuccess: () => {
          idempotencia.concluir();
          avisar(
            'Pessoa cadastrada. Se ela ainda não ativou a conta, receberá o convite por e-mail.',
          );
          router.replace(`/condominios/${painel.condominioId}/pessoas`);
        },
        onError: (e) => {
          if (e instanceof ErroApi && e.status === 429) pausar(e.esperarSegundos ?? 60);
          const r = errosPorCampo(e, CAMPOS);
          setErros(r.porCampo);
          setGeral(r.geral);
        },
      },
    );
  };

  return (
    <>
      <Titulo texto="Cadastrar pessoa" />
      <Formulario>
        {geral && <Banner tom="danger" texto={geral} anunciar />}
        <SelectField
          rotulo="Tipo de pessoa"
          valor={tipo}
          opcoes={TIPOS}
          erro={erros.tipo}
          onChange={(v) => {
            setTipo(v as Tipo);
            setErros({});
            setGeral(undefined);
          }}
        />
        <TextField rotulo="Nome" valor={nome} onChangeText={setNome} erro={erros.nome} />
        <TextField
          rotulo="E-mail"
          valor={email}
          onChangeText={setEmail}
          erro={erros.email}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {falhaDeLista ? (
          <ErroAoCarregar
            erro={falhaDeLista}
            aoTentar={() => void (unidades.error ? unidades : pessoas).refetch()}
          />
        ) : null}
        {comUnidade && (
          <SelectField
            rotulo="Unidade"
            comBusca
            valor={unidade}
            erro={erros.unidade_id}
            ajuda={unidades.isLoading ? 'Carregando unidades…' : undefined}
            opcoes={(unidades.data ?? []).map((u) => ({
              valor: u.id,
              rotulo: nomeDaUnidade({
                identificacao: u.identificacao,
                bloco_nome: blocos.data?.find((b) => b.id === u.bloco_id)?.nome,
              }),
            }))}
            onChange={(v) => {
              setUnidade(v);
              setResponsavel(null);
            }}
          />
        )}
        {tipo === 'morador' && (
          <SelectField
            rotulo="Vínculo com a unidade"
            valor={vinculo ?? null}
            erro={erros.tipo_vinculo}
            ajuda="O inquilino entra pelo contrato de locação."
            opcoes={[
              { valor: 'proprietario_representante', rotulo: 'Proprietário' },
              { valor: 'dependente', rotulo: 'Dependente' },
            ]}
            onChange={(v) => setVinculo(v as Entrada['tipo_vinculo'])}
          />
        )}
        {dependente && (
          <SelectField
            rotulo="Morador responsável"
            valor={responsavel}
            opcoes={responsaveis}
            onChange={setResponsavel}
            erro={erros.responsavel_vinculo_unidade_id}
            ajuda={unidade ? undefined : 'Escolha a unidade primeiro.'}
          />
        )}
        {tipo === 'funcionario' && (
          <>
            <TextField
              rotulo="Setor"
              ajuda="Por exemplo: portaria ou limpeza."
              valor={setor}
              onChangeText={setSetor}
              erro={erros.setor}
              autoCapitalize="none"
            />
            <TextField
              rotulo="Empresa (só para terceirizado)"
              valor={empresa}
              onChangeText={setEmpresa}
              erro={erros.empresa_nome}
            />
          </>
        )}
        <Button
          rotulo="Cadastrar"
          carregando={cadastrar.isPending}
          onPress={enviar}
          {...(pausado
            ? ({
                desabilitado: true,
                motivoDesabilitado: 'Aguarde um pouco para tentar de novo.',
              } as const)
            : ({ desabilitado: false } as const))}
        />
      </Formulario>
    </>
  );
}
