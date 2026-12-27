// Cadastro do contrato de locação com o inquilino e os dependentes (RN-CD-04, 20).
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Trash2 } from 'lucide-react-native';
import { space } from '@condomifacil/design-tokens';
import { Button, DateField, Dialog, lerData, Text, TextField } from '@condomifacil/ui';
import { useAvisar } from '../../compartilhado/provedores/AvisosProvider';
import { formatarData, hojeNoFuso } from '../../compartilhado/utilitarios/datas';
import { EMAIL_VALIDO } from '../acesso/validacao';
import { BotaoDeEnvio, conferirData, Efeito, useEnvio } from './acoes';
import { Formulario, Titulo } from './comum';
import type { Painel } from './consultas';

const MAXIMO_DE_DEPENDENTES = 19;
type Pessoa = { nome: string; email: string };
type Dependente = Pessoa & { id: number };

export function NovoContrato({ painel, unidadeId }: { painel: Painel; unidadeId: string }) {
  const router = useRouter();
  const avisar = useAvisar();
  const hoje = hojeNoFuso(painel.fuso);
  const [inquilino, setInquilino] = useState<Pessoa>({ nome: '', email: '' });
  const [inicio, setInicio] = useState(formatarData(hoje));
  const [fim, setFim] = useState('');
  const [dependentes, setDependentes] = useState<Dependente[]>([]);
  const [confirmando, setConfirmando] = useState(false);
  const proximo = useRef(0);
  const campos = [
    'inquilino.nome',
    'inquilino.email',
    'inicio_contratual',
    'fim_contratual',
    ...dependentes.flatMap((_, i) => [`dependentes.${i}.nome`, `dependentes.${i}.email`]),
  ];
  const envio = useEnvio<string>(painel, {
    esquema: 'ContratoLocacaoAdministradora',
    campos,
    aoConcluir: () => {
      avisar('Contrato cadastrado. Quem ainda não ativou a conta receberá o convite por e-mail.');
      router.replace(`/condominios/${painel.condominioId}/unidades/${unidadeId}`);
    },
  });
  const erros = envio.erros;

  const corpo = () => {
    const locais: Record<string, string | undefined> = {};
    const vistos = new Set<string>();
    const conferirPessoa = (p: Pessoa, prefixo: string) => {
      if (!p.nome.trim()) locais[`${prefixo}.nome`] = 'Campo obrigatório.';
      const email = p.email.trim().toLowerCase();
      if (!EMAIL_VALIDO.test(email)) {
        locais[`${prefixo}.email`] = 'Informe um e-mail válido, como nome@email.com.';
      } else if (vistos.has(email)) {
        locais[`${prefixo}.email`] = 'Este e-mail já está neste contrato.';
      }
      vistos.add(email);
      return { nome: p.nome.trim(), email: p.email.trim() };
    };
    const pessoa = conferirPessoa(inquilino, 'inquilino');
    const outros = dependentes.map((d, i) => conferirPessoa(d, `dependentes.${i}`));
    const i = conferirData(inicio, { hoje });
    locais.inicio_contratual = i.erro;
    const f = fim ? lerData(fim) : null;
    if (fim) {
      locais.fim_contratual = !f
        ? conferirData(fim).erro
        : i.dia && f < i.dia
          ? 'A data de fim do contrato não pode ser anterior à de início.'
          : f < hoje
            ? 'A data de fim do contrato não pode estar no passado.'
            : undefined;
    }
    if (envio.recusar(locais)) return null;
    return {
      inquilino: pessoa,
      inicio_contratual: i.dia!,
      ...(f && { fim_contratual: f }),
      ...(outros.length && { dependentes: outros }),
    };
  };

  const mudar = (id: number, parte: Partial<Pessoa>) =>
    setDependentes((ds) => ds.map((d) => (d.id === id ? { ...d, ...parte } : d)));
  const campoDeEmail = { keyboardType: 'email-address', autoCapitalize: 'none' } as const;

  return (
    <>
      <Titulo texto="Cadastrar inquilino" />
      <Formulario>
        <TextField
          rotulo="Nome do inquilino"
          valor={inquilino.nome}
          onChangeText={(nome) => setInquilino((p) => ({ ...p, nome }))}
          erro={erros['inquilino.nome']}
        />
        <TextField
          rotulo="E-mail do inquilino"
          valor={inquilino.email}
          onChangeText={(email) => setInquilino((p) => ({ ...p, email }))}
          erro={erros['inquilino.email']}
          {...campoDeEmail}
        />
        <DateField
          rotulo="Início do contrato"
          valor={inicio}
          onChange={setInicio}
          erro={erros.inicio_contratual}
        />
        <DateField
          rotulo="Fim do contrato"
          ajuda="Em branco: prazo indeterminado."
          valor={fim}
          onChange={setFim}
          erro={erros.fim_contratual}
        />
        <Text variante="titleSm" accessibilityRole="header" aria-level={2}>
          Dependentes
        </Text>
        {dependentes.map((d, i) => (
          <View key={d.id} style={{ gap: space[2] }}>
            <TextField
              rotulo={`Nome do dependente ${i + 1}`}
              valor={d.nome}
              onChangeText={(nome) => mudar(d.id, { nome })}
              erro={erros[`dependentes.${i}.nome`]}
            />
            <TextField
              rotulo={`E-mail do dependente ${i + 1}`}
              valor={d.email}
              onChangeText={(email) => mudar(d.id, { email })}
              erro={erros[`dependentes.${i}.email`]}
              {...campoDeEmail}
            />
            <Button
              rotulo={`Remover dependente ${i + 1}`}
              icone={Trash2}
              variante="texto"
              onPress={() => {
                setDependentes((ds) => ds.filter((x) => x.id !== d.id));
                envio.recusar({});
              }}
            />
          </View>
        ))}
        <Button
          rotulo="Adicionar dependente"
          icone={Plus}
          variante="secundario"
          onPress={() =>
            setDependentes((ds) => [...ds, { id: (proximo.current += 1), nome: '', email: '' }])
          }
          {...(dependentes.length >= MAXIMO_DE_DEPENDENTES
            ? ({
                desabilitado: true,
                motivoDesabilitado: 'O máximo é de 20 pessoas: o inquilino e 19 dependentes.',
              } as const)
            : ({ desabilitado: false } as const))}
        />
        <Button rotulo="Cadastrar contrato" onPress={() => corpo() && setConfirmando(true)} />
        {/* Erro da API sem campo na tela aparece mesmo com o diálogo fechado. */}
        <Dialog
          titulo="Cadastrar o contrato?"
          visivel={confirmando}
          aoFechar={() => setConfirmando(false)}
        >
          <Efeito>{`${inquilino.nome.trim()} passa a ser o morador habilitado da unidade. Se o proprietário mora nela, passa a proprietário não residente. Inquilino na carência perde o acesso na hora.`}</Efeito>
          <BotaoDeEnvio
            envio={envio}
            rotulo="Confirmar cadastro"
            onPress={() => {
              const c = corpo();
              if (c)
                envio.enviar(`unidades/${encodeURIComponent(unidadeId)}/contratos-de-locacao`, c);
              else setConfirmando(false);
            }}
          />
          <Button rotulo="Voltar" variante="secundario" onPress={() => setConfirmando(false)} />
        </Dialog>
      </Formulario>
    </>
  );
}
