/* Síndico e subsíndico — aba Gestão: fluxos 4.2, 4.4, 8.3, 9.2, 10.1, 11.1, 11.2 e 13.2.
   O subsíndico usa as mesmas telas: no dia a dia com funções limitadas (RN-CD-27), na substituição com todas as do síndico. */
'use strict';

const GES = ['sindico', 'subsindico'];
const R = n => CUR.p + '/' + n;
const isSub = () => CUR.p === 'subsindico';
const plena = () => { atualizarSubstituicao(); return !(S.autogestao.ativa && S.autogestao.semGestor) && (isSub() ? subAtua() : !saiu('Síndico')); };
const julgaveis = () => (S.governanca.julgador ? S.julgar : []).filter(j => !j.atribuicaoEncerrada).filter(j => isSub() ? !saiu('Subsínd') && (j.contraSindico || subAtua()) : !saiu('Síndico') && !j.contraSindico);
const semMandato = () => saiu(isSub() ? 'Subsínd' : 'Síndico');
const soSindico = (titulo, back) => ({ tab: 'gestao', top: { title: titulo, back: R(back || 'gestao') },
  body: empty('lock', !isSub() && saiu('Síndico') ? 'Seu mandato de síndico foi encerrado.' : 'Esta função é do síndico. Você passa a ter acesso quando a substituição pelo subsíndico estiver ativa.') });

def(GES, 'gestao', 'Gestão', 'Gestão', () => {
  if (semMandato()) return { tab: 'gestao', top: { title: 'Gestão' }, body: empty('lock', 'Seu mandato foi encerrado.') };
  const abertas = julgaveis().filter(j => !['Validada', 'Negada', 'Encerrada'].includes(j.estado)).length;
  const manut = S.chamados.filter(c => c.tipo === 'manutencao' && c.estado !== 'Concluído');
  const fora = S.chamados.filter(c => c.fora && c.estado !== 'Concluído');
  const pend = S.rascunhos.filter(r => r.estado === 'Aguardando o síndico').length;   // RN-CO-05
  const baixas = avalTodas().filter(a => a.nota <= 2 && a.dias <= 30).length;   // RN-CH-18
  const todos = [
    ['scale', isSub() && !subAtua() ? 'Reclamações contra o síndico' : 'Reclamações para julgar', 'julgar', abertas ? badge(String(abertas), 'warning') : ''],
    ['wrench', 'Chamados de manutenção', 'manutencao', manut.some(c => c.fora) ? badge('Fora do prazo', 'danger') : badge(String(manut.length), 'info')],
    ['spray-can', 'Limpeza: fila do setor', 'limpeza-painel', fora.filter(c => c.tipo === 'limpeza').length ? badge('Fora do prazo', 'danger') : ''],
    ['star', 'Avaliações do atendimento', 'avaliacoes', baixas ? badge(baixas + (baixas > 1 ? ' avaliações baixas' : ' avaliação baixa'), 'warning') : ''],
    ['megaphone', plena() ? 'Comunicados' : 'Comunicados e sugestões', 'comunicados', !isSub() && pend ? badge(pend + ' sugestão', 'accent') : ''],
    ['vote', 'Reuniões e eleições', 'reunioes', ''],
    ...(S.autogestao.ativa ? [['building-2', 'Administração do condomínio', 'autogestao', badge('Autogestão', 'neutral')]] : []),
    ...(S.autogestao.ativa ? [['clipboard-check', 'Implantação e procedimentos', 'procedimentos', '']] : []),
    ['inbox', 'Solicitações de cadastro', 'solicitacoes', badge(`${S.franquia.usadas} de ${S.franquia.total}`, 'neutral')],
    ['receipt', 'Inadimplência', 'inadimplencia', badge(S.inad.length + ' unidades', 'danger')],
    ['wallet', 'Finanças', 'financas', ''],
    ['calendar-x', 'Cancelar pelo condomínio', 'cancelamentos', ''],
    ['flag', 'Denúncias recebidas', 'denuncias', ''],
    ['package', 'Encomendas com prazo vencido', 'encomendas-vencidas', badge(String(S.encomendas.filter(e => e.estado === 'Prazo vencido').length), 'warning')],
    ['user-round-cog', 'Substituição pelo subsíndico', 'substituicao', S.substituicao ? badge('Ativa', 'info') : S.periodoSubstituicao ? badge('Agendada', 'warning') : isSub() ? badge('Inativa', 'neutral') : ''],
  ];
  // Dia a dia do subsíndico: julgar contra o síndico, acompanhar manutenção, sugerir comunicados, votos presenciais e encomendas vencidas
  const DIA = ['julgar', 'manutencao', 'comunicados', 'reunioes', 'encomendas-vencidas', 'substituicao', 'denuncias', 'procedimentos'];
  const items = (plena() ? todos : todos.filter(i => DIA.includes(i[2]))).filter(i => !S.autogestao.ativa || i[2] !== 'solicitacoes');
  return {
    tab: 'gestao', top: { title: 'Gestão', actions: [{ icon: 'bell', label: 'Notificações', on: R('notificacoes'), dot: true }] }, flush: true,
    body: `${isSub() ? `<div class="pad" style="padding-bottom:0">${S.substituicao ? banner('info', 'user-round-cog', 'Substituição ativa com início/fim registrados: termina automaticamente ao fim do último dia previsto ou no retorno registrado. Tudo o que fizer fica registrado.', { inline: true })
        : subAssume() ? banner('info', 'user-round-cog', 'O mandato do síndico foi encerrado. Você tem as funções de síndico, exceto acionar a substituição, até começar um novo mandato.', { inline: true })
        : banner('info', 'info', 'Você vê as funções de gestão da subsíndica. As demais aparecem quando a substituição estiver ativa.', { inline: true })}</div>` : ''}
      <div class="pad" style="padding-bottom:0"><div class="kpis" style="grid-template-columns:1fr 1fr;gap:8px">
        <div class="kpi"><div class="t-caption muted">Seu score</div><div class="v">${isSub() ? 88 : 72}</div></div>
        <div class="kpi"><div class="t-caption muted">Fora do prazo</div><div class="v c-danger">${fora.length}</div></div></div></div>
      <div class="list" style="margin-top:8px">${items.map(([i, l, r, b]) => row({ icon: i, title: l, right: b, on: R('') + r })).join('')}</div>`,
  };
});

/* ---- Julgar reclamações (9.2) ---- */
def(GES, 'julgar', 'Reclamações para julgar', 'Reclamações (9.2)', () => {
  const f = FORM.fj || 'todas', ord = FORM.oj || 'data';
  let list = julgaveis().filter(j => f === 'todas' || j.estado === f);
  if (ord === 'score') list = list.slice().sort((a, b) => a.alvo.score - b.alvo.score);
  return {
    tab: 'gestao', top: { title: 'Para julgar', back: R('gestao') }, flush: true,
    body: `${isSub() && !subAtua() ? `<div class="pad" style="padding-bottom:0">${banner('info', 'scale', 'Você julga as reclamações contra o síndico e os recursos de decisões dele. Na substituição, julga todas, menos as contra você.', { inline: true })}</div>` : ''}<div class="pad stack-2"><div class="chips scroll">${['todas', 'Aberta', 'Em conversa com o alvo', 'Em recurso', 'Validada', 'Negada'].map(x => chip(x === 'todas' ? 'Todas' : x, f === x, () => { FORM.fj = x; rerender(); })).join('')}</div>
        <div class="row t-body-sm muted">${ic('sliders-horizontal')}Ordenar por ${chip('Data', ord === 'data', () => { FORM.oj = 'data'; rerender(); })}${chip('Score do alvo', ord === 'score', () => { FORM.oj = 'score'; rerender(); })}</div></div>
      <div class="list">${list.length ? list.map(j => row({ icon: 'scale', title: j.cat + ' · ' + j.alvo.un, sub: 'Aberta em ' + j.data + ' · gravidade ' + j.grav, right: badgeStack(st(j.estado, ['Validada', 'Negada'].includes(j.estado) ? 'neutral' : undefined), prazoBadge(j)), on: R('julgamento/') + j.id })).join('') : empty('scale', S.governanca.julgador ? 'Nenhuma reclamação com este filtro.' : 'Aguardando julgador elegível. Sem decisão ou penalidade automática pela espera.')}</div>`,
  };
});
def(GES, 'julgamento', 'Julgar reclamação', 'Reclamações (9.2)', ctx => {
  const j = S.julgar.find(x => x.id === ctx.arg);
  if (!j || !julgaveis().includes(j)) return { tab: 'gestao', top: { title: 'Reclamação', back: R('julgar') }, body: empty('lock', 'Caso indisponível para sua função atual.') };
  const podeJulgarAgora = () => S.online && julgaveis().includes(j);
  const decidida = ['Validada', 'Negada', 'Encerrada'].includes(j.estado);
  const podeDecidir = j.resposta || j.semResposta;
  const pessoa = (l, x) => `<div class="card" style="flex:1"><div class="t-caption muted">${l}</div><b>${x.nome}</b><div class="t-body-sm muted">${x.un}</div><div class="t-body-sm">Score <b class="num">${x.score}</b></div></div>`;
  const conversar = () => sheet(`<h2 class="t-title-md">Conversar com o alvo</h2><p class="t-body-sm muted">Vai como comunicado individual para ${j.alvo.nome}. Não cite quem reclamou.</p>
    ${field('Mensagem', textarea('jmsg', { value: `Olá, ${j.alvo.nome.split(' ')[0]}. Recebemos uma reclamação sobre ${j.cat.toLowerCase()}. Pode nos contar o que aconteceu?` }))}
    ${btn('Enviar', { block: true, icon: 'send', on: () => { if (!podeJulgarAgora()) return; j.conversa = true; j.estado = 'Em conversa com o alvo'; closeLayer(); rerender(); toast('Mensagem enviada. Estado: Em conversa com o alvo.'); } })}`);
  const validar = () => sheet(() => `<h2 class="t-title-md">Validar reclamação</h2><p class="t-body-sm muted">${j.alvo.nome} perde os pontos da gravidade escolhida.</p>
    ${[['Leve · −5', 'Leve'], ['Média · −10', 'Média'], ['Grave · −20', 'Grave']].map(([v, l]) => choice('jgrav', v, `${l} <b class="num">${v.split('·')[1]}</b>`, { def: j.grav, sub: v === j.grav ? 'Padrão da categoria' : '' })).join('')}
    ${(FORM.jgrav && FORM.jgrav !== j.grav) ? field('Por que a gravidade mudou?', textarea('jjust'), { error: A.jErr }) : ''}
    ${btn('Validar e aplicar pontos', { v: 'danger', block: true, on: () => { if (!podeJulgarAgora()) return;
      if (FORM.jgrav && FORM.jgrav !== j.grav && !(FORM.jjust || '').trim()) { A.jErr = 'Explique por que a gravidade mudou.'; validar(); return; }
      A.jErr = ''; closeLayer();
      dialog({ tone: 'danger', icon: 'scale', title: 'Validar a reclamação?', text: `${j.alvo.nome} perde ${(FORM.jgrav || j.grav).split('·')[1].trim()} pontos e pode recorrer em até 7 dias.`, actions: [{ label: 'Validar', v: 'danger', on: () => { if (!podeJulgarAgora()) return; j.estado = 'Validada'; rerender(); toast('Reclamação validada. As partes foram avisadas.'); } }, { label: 'Voltar', v: 'secondary' }] });
    } })}`);
  const negar = () => sheet(() => {
    const mot = FORM.jmot;
    const pen = mot === 'desp' || mot === 'falsa';
    return `<h2 class="t-title-md">Negar reclamação</h2>
      ${choice('jmot', 'boa', 'Feita de boa-fé, sem fundamento', { sub: 'Sem penalidade' })}
      ${choice('jmot', 'dup', 'Duplicada', { sub: 'Sem penalidade' })}
      ${choice('jmot', 'desp', 'Desproporcional', { sub: '−5 pontos para quem reclamou' })}
      ${choice('jmot', 'falsa', 'Falsa ou de má-fé', { sub: '−15 pontos para quem reclamou' })}
      ${pen ? field(`Explique por que esta reclamação foi considerada ${mot === 'desp' ? 'desproporcional' : 'falsa'}.`, textarea('jneg'), { error: A.nErr }) : ''}
      ${btn('Negar reclamação', { v: pen ? 'danger' : 'primary', block: true, disabled: !mot, on: () => { if (!podeJulgarAgora()) return;
        if (pen && !(FORM.jneg || '').trim()) { A.nErr = 'A justificativa é obrigatória.'; negar(); return; }
        A.nErr = ''; closeLayer(); j.estado = pen ? 'Negada' : 'Encerrada'; rerender(); toast(pen ? 'Reclamação negada. Quem reclamou perdeu pontos.' : 'Reclamação encerrada sem penalidade.');
      } })}`;
  });
  return {
    tab: 'gestao', top: { title: 'Reclamação', back: R('julgar') },
    body: `<div class="stack">${card({ icon: 'message-square-warning', title: j.cat, sub: 'Aberta em ' + j.data + ' · gravidade ' + j.grav, badge: badgeStack(st(j.estado, decidida ? 'neutral' : undefined), prazoBadge(j)), body: esc(j.desc) })}
      ${prazoLinha(j)}
      <div class="row" style="align-items:stretch">${pessoa('Reclamante', j.reclamante)}${pessoa('Alvo', j.alvo)}</div>
      <h3 class="t-title-sm">Conversa com o alvo</h3>
      ${j.conversa ? `<div class="stack-2"><div class="msg me">Olá, ${j.alvo.nome.split(' ')[0]}. Recebemos uma reclamação sobre ${j.cat.toLowerCase()}. Pode nos contar o que aconteceu?</div>${j.resposta ? `<div class="msg">${esc(j.resposta)}</div>` : j.semResposta ? `<div class="t-body-sm muted row">${ic('clock')}Registro: alvo não respondeu em 5 dias.</div>` : `<div class="t-body-sm muted row">${ic('clock')}Aguardando resposta até ${j.liberaEm}.</div>`}</div>`
        : `<p class="t-body-sm muted" style="margin:0">Nenhuma conversa ainda.</p>${btn('Conversar com o alvo', { v: 'secondary', icon: 'message-circle', on: conversar })}`}
      ${j.conversa && !j.resposta && !j.semResposta ? `<div class="row wrap">${btn('Simular resposta do alvo', { v: 'text', size: 'sm', on: () => { if (!podeJulgarAgora()) return; j.resposta = 'Foi uma festa de aniversário, não vai se repetir.'; rerender(); } })}${btn('Simular 5 dias sem resposta', { v: 'text', size: 'sm', on: () => { if (!podeJulgarAgora()) return; j.semResposta = true; rerender(); } })}</div>` : ''}
      ${j.estado === 'Em recurso' && !isSub() ? banner('info', 'undo-2', 'O alvo recorreu. Como a decisão foi da subsíndica, o recurso é seu.', { inline: true }) : ''}
    </div>`,
    footer: decidida ? `<p class="t-body-sm muted center" style="margin:0">Decisão registrada. Prazo de recurso: 7 dias.</p>`
      : j.estado === 'Em recurso' ? `${btn('Aceitar recurso', { block: true, on: () => { if (!podeJulgarAgora()) return; j.estado = 'Recurso aceito'; rerender(); toast('Recurso aceito. Os pontos foram devolvidos.'); } })}${btn('Manter decisão', { v: 'secondary', block: true, on: () => { if (!podeJulgarAgora()) return; j.estado = 'Encerrada'; rerender(); toast('Decisão mantida. Reclamação encerrada.'); } })}`
      : `<div class="row">${btn('Negar', { v: 'secondary', block: true, disabled: !podeDecidir, on: () => { if (!podeJulgarAgora()) return; FORM.jmot = null; negar(); } })}${btn('Validar', { v: 'danger', block: true, disabled: !podeDecidir, on: () => { if (!podeJulgarAgora()) return; FORM.jgrav = j.grav; validar(); } })}</div>
         ${podeDecidir ? '' : `<p class="disabled-reason">${ic('lock')}Converse com o alvo antes de decidir. Liberado em ${j.liberaEm} se não houver resposta.</p>`}`,
  };
});

/* ---- Urgência: o síndico (ou o subsíndico em substituição) pode ajustar, com registro (RN-CH-11) ---- */
function reclassUrg(c) {
  if (!plena()) return;
  sheet(`<h2 class="t-title-md">Urgência do chamado</h2><div class="t-body-sm muted">${esc(c.cat)} · ${esc(c.local)}</div>
    ${['alta', 'media', 'leve'].map(u => row({ title: urgBadge(u), sub: URG[u].ex, right: c.urg === u ? ic('check') : '', noChev: true, on: () => {
      closeLayer();
      if (u === c.urg) return;
      (c.urgLog = c.urgLog || []).push({ de: c.urg, para: u, por: 'Síndico Pedro Alves', quando: 'agora' });
      c.urg = u; rerender(); toast('Urgência alterada para ' + URG[u].label.toLowerCase() + '. Quem abriu foi avisado.');
    } })).join('')}
    <p class="help">A alteração fica registrada com seu nome e a data. Ela não muda o prazo do chamado.</p>`);
}

/* ---- Manutenção (8.3) ---- */
def(GES, 'manutencao', 'Chamados de manutenção', 'Chamados (8.3)', () => {
  const list = ordenarChamados(S.chamados.filter(c => c.tipo === 'manutencao'));
  return {
    tab: 'gestao', top: { title: 'Manutenção', back: R('gestao') }, flush: true,
    body: `<div class="list">${list.map(c => row({ icon: 'wrench', title: c.cat + ' · ' + c.local, sub: 'Aberto ' + c.aberto + (c.empresa ? ' · ' + c.empresa : ''), right: badgeStack(st(c.estado), urgBadge(c.urg), c.fora && c.estado !== 'Concluído' ? badge('Fora do prazo', 'danger') : ''), on: R('manutencao-detalhe/') + c.id })).join('')}</div>`,
    fab: { icon: 'plus', label: 'Abrir chamado', on: () => { resetForm({ ctipo: 'manutencao' }); go(R('chamado-novo')); } },
  };
});
def(GES, 'manutencao-detalhe', 'Acompanhar manutenção', 'Chamados (8.3)', ctx => {
  const c = S.chamados.find(x => x.id === ctx.arg) || S.chamados[1];
  const steps = ['Aberto', 'Orçamento', 'Agendado', 'Concluído'];
  const idx = Math.max(0, steps.indexOf(c.estado));
  const nextS = steps[idx + 1];
  const escolherEmpresa = () => sheet(`<h2 class="t-title-md">Empresa responsável</h2>${S.empresas.map(e => row({ icon: 'building-2', title: e.nome, sub: e.serv + ' · ' + e.tel, right: c.empresa === e.nome ? ic('check') : '', noChev: true, on: () => { c.empresa = e.nome; c.fora = false; closeLayer(); rerender(); toast('Empresa definida: ' + e.nome); } })).join('')}
    ${btn('Cadastrar nova empresa', { v: 'secondary', icon: 'plus', block: true, on: () => sheet(`<h2 class="t-title-md">Nova empresa</h2>${field('Nome', input('enome'))}${field('Serviço', input('eserv', { ph: 'Ex.: Hidráulica' }))}${field('Telefone', input('etel', { inputmode: 'tel', ph: '(11) 90000-0000' }))}
      ${btn('Salvar empresa', { block: true, on: () => { if (!(FORM.enome || '').trim()) return; S.empresas.push({ nome: FORM.enome, serv: FORM.eserv || '', tel: FORM.etel || '' }); c.empresa = FORM.enome; closeLayer(); rerender(); toast('Empresa salva.'); } })}`) })}`);
  return {
    tab: 'gestao', top: { title: 'Chamado de manutenção', back: R('manutencao') },
    body: `<div class="stack">${card({ icon: 'wrench', title: c.cat, sub: c.local + ' · aberto ' + c.aberto + ' por ' + c.autor, badge: badgeStack(st(c.estado), avalBadge(c), urgBadge(c.urg)), body: esc(c.desc) })}
      ${plena() ? row({ icon: 'sliders-horizontal', title: 'Urgência: ' + URG[c.urg].label, sub: 'Toque para ajustar. A mudança fica registrada.', on: () => reclassUrg(c) }) : ''}${urgLogLine(c)}
      ${c.fora && c.estado !== 'Concluído' ? banner('danger', 'circle-x', 'Sem atualização há mais de 48h. Defina a empresa ou avance o andamento.', { inline: true }) : ''}
      ${row({ icon: 'building-2', title: c.empresa || 'Nenhuma empresa definida', sub: 'Empresa responsável', on: plena() ? escolherEmpresa : null, noChev: !plena() })}
      ${plena() ? '' : banner('info', 'eye', 'Você acompanha o andamento. Quem define a empresa e avança o status é o síndico, ou você na substituição.', { inline: true })}
      ${c.agenda ? row({ icon: 'calendar-days', title: 'Visita agendada', sub: c.agenda }) : ''}
      <h3 class="t-title-sm">Andamento</h3>${timeline(steps.map((s, i) => ({ t: s, state: i < idx || (c.estado === 'Concluído' && i === idx) ? 'done' : i === idx ? 'now' : '' })))}
      ${c.estado === 'Concluído' ? fotosServico(c) + avalSindico(c) : ''}</div>`,
    footer: c.estado === 'Reaberto' && plena() ? `<div class="stack"><p class="help">Aguardando triagem. Escolha o próximo atendimento.</p>${['Orçamento', 'Agendado'].map(destino => btn('Encaminhar para ' + destino, { block: true, on: () => triarManutencao(c, destino) })).join('')}</div>` : nextS && plena() ? btn('Avançar para ' + nextS, { block: true, size: 'lg', on: () => {
      const doIt = () => { c.estado = nextS; c.fora = false; if (nextS === 'Concluído') { c.concluidoEm = AGORA_PROTO; c.concluido = 'agora'; c.fotos = Math.min((FORM.sfotos || []).length, 5); FORM.sfotos = []; } if (nextS === 'Agendado' && !c.agenda) c.agenda = '10/11 às 14h'; rerender(); toast(nextS === 'Concluído' ? 'Chamado concluído. Quem abriu foi avisado e pode reabrir em até 48h.' : 'Andamento atualizado: ' + nextS + '.'); };
      if (!c.empresa && nextS !== 'Orçamento') { escolherEmpresa(); return; }
      if (nextS === 'Concluído') { FORM.sfotos = []; sheet(() => `<h2 class="t-title-md">Concluir chamado</h2><div class="t-body-sm muted">${esc(c.cat)} · ${esc(c.local)} · ${esc(c.empresa)}</div><div class="field"><span class="field-label">Fotos do serviço (opcional)</span>${photoPicker('sfotos')}<span class="help">Até 5 fotos. Quem abriu vê as fotos para avaliar o serviço. Você pode concluir sem foto.</span></div>${btn('Concluir chamado', { block: true, size: 'lg', icon: 'check', on: () => { closeLayer(); doIt(); } })}`); return; }
      if (nextS === 'Agendado') sheet(`<h2 class="t-title-md">Agendar visita</h2>${field('Data', input('adata', { type: 'date', value: '2026-11-10' }))}${field('Horário', input('ahora', { type: 'time', value: '14:00' }))}${btn('Agendar', { block: true, on: () => { closeLayer(); c.agenda = (FORM.adata || '2026-11-10').split('-').reverse().slice(0, 2).join('/') + ' às ' + (FORM.ahora || '14:00').replace(':00', 'h'); doIt(); } })}`);
      else doIt();
    } }) : '',
  };
});
def(GES, 'limpeza-painel', 'Painel da limpeza', 'Chamados (8.3)', () => !plena() ? soSindico('Limpeza') : ({
  tab: 'gestao', top: { title: 'Limpeza', back: R('gestao') }, flush: true,
  body: `<div class="list">${ordenarChamados(S.chamados.filter(c => c.tipo === 'limpeza')).map(c => row({ icon: 'spray-can', title: c.cat + ' · ' + c.local, sub: c.estado === 'Concluído' ? 'Concluído ' + (c.concluido || '') : c.prazo, right: badgeStack(st(c.estado), urgBadge(c.urg), c.fora && c.estado !== 'Concluído' ? badge('Fora do prazo', 'danger') : ''), on: c.estado === 'Concluído' ? R('limpeza-detalhe/') + c.id : () => reclassUrg(c), noChev: c.estado !== 'Concluído' })).join('')}</div>`,
}));
def(GES, 'limpeza-detalhe', 'Chamado de limpeza concluído', 'Chamados (8.3)', ctx => {
  const c = S.chamados.find(x => x.id === ctx.arg) || S.chamados.find(x => x.tipo === 'limpeza' && x.estado === 'Concluído');
  return !plena() ? soSindico('Limpeza') : {
    tab: 'gestao', top: { title: 'Chamado de limpeza', back: R('limpeza-painel') },
    body: `<div class="stack">${card({ icon: 'spray-can', title: c.cat, sub: c.local + ' · aberto ' + c.aberto + ' por ' + c.autor, badge: badgeStack(st(c.estado), avalBadge(c), urgBadge(c.urg)), body: esc(c.desc) })}
      ${row({ icon: 'user', title: c.concluidoPor || 'Equipe de limpeza', sub: 'Concluído ' + (c.concluido || '') })}
      ${fotosServico(c)}${avalSindico(c)}</div>`,
  };
});

/* ---- Avaliações do atendimento (8.5, RN-CH-19): agregado por funcionário de limpeza e por empresa; comentários só no detalhe do chamado ---- */
const avalSindico = c => { const e = avalEstado(c);
  return e === 'avaliado' ? avalCartao(c, 'Avaliação do atendimento')
    : e === 'pendente' ? `<div class="card"><h3 class="t-title-sm">Avaliação do atendimento</h3><p class="help">${ic('clock')} Ainda não avaliado. Quem abriu pode avaliar até ${JANELA_AVAL_DIAS} dias depois da conclusão.</p></div>`
    : e === 'encerrada' ? `<div class="card"><h3 class="t-title-sm">Avaliação do atendimento</h3><p class="help">${ic('clock')} Sem avaliação. O prazo terminou.</p></div>` : ''; };
def(GES, 'avaliacoes', 'Avaliações do atendimento', 'Avaliações do atendimento (8.5)', () => {
  const grupo = (titulo, icone, nomes) => `<h2 class="t-title-sm section-title">${titulo}</h2>${nomes.map(n => { const r = avalResumo(n);
    return card({ icon: icone, title: esc(n), sub: avalLinha(r), badge: r.baixas ? badge('Avaliações baixas', 'warning', 'triangle-alert') : '', body: avalDist(r) }); }).join('')}`;
  const limp = S.funcionarios.filter(f => f.setor === 'Limpeza' && f.ativo).map(f => f.nome);
  return !plena() ? soSindico('Avaliações do atendimento') : {
    tab: 'gestao', top: { title: 'Avaliações do atendimento', back: R('gestao') },
    body: `<div class="stack">${banner('info', 'eye', 'Aqui você vê só a média e a distribuição. Os comentários e quem avaliou aparecem no detalhe de cada chamado. A avaliação não muda o score de ninguém.', { inline: true })}
      ${grupo('Limpeza', 'spray-can', limp)}${grupo('Manutenção', 'building-2', S.empresas.map(e => e.nome))}</div>`,
  };
});

/* ---- Comunicados (10.1) ---- */
def(GES, 'comunicado-novo', 'Novo comunicado', 'Comunicados (10.1)', () => {
  if (!isSub() && saiu('Síndico')) return soSindico('Novo comunicado', 'gestao');
  const tipo = FORM.ktipo || 'geral', sug = !plena(), rasc = S.rascunhos.find(r => r.id === FORM.krasc);
  return {
    tab: 'gestao', top: { title: sug ? 'Sugerir comunicado' : 'Novo comunicado', back: R('comunicados') },
    body: `<div class="stack-5">
      ${sug ? banner('info', 'pencil-line', 'Sua sugestão vai para o síndico, que revisa, pode editar e envia. Você é avisada quando ele enviar ou descartar.', { inline: true }) : ''}
      ${rasc ? banner('info', 'user-round', isSub() ? `Sua sugestão de ${rasc.data}. Na substituição, você pode enviá-la.` : `Sugestão da subsíndica Carla Mendes, de ${rasc.data}. Revise antes de enviar.`, { inline: true }) : ''}
      <div class="field"><span class="field-label">Tipo</span><div class="stack-2">${choice('ktipo', 'geral', 'Geral', { def: 'geral', sub: 'Para um público inteiro' })}${choice('ktipo', 'individual', 'Individual', { def: 'geral', sub: 'Para uma pessoa; ela pode responder' })}</div></div>
      ${tipo === 'geral' ? `<div class="field"><span class="field-label">Público</span><div class="chips">${['Moradores', 'Funcionários', 'Todos'].map(x => chip(x, (FORM.kpub || 'Moradores') === x, () => { FORM.kpub = x; rerender(); })).join('')}</div></div>`
        : field('Destinatário', `<select class="select" data-bind="kdest">${S.moradores.map(m => `<option>${m.nome} · ${m.un}</option>`).join('')}</select>`)}
      ${field('Título', input('ktit', { ph: 'Ex.: Manutenção do elevador' }))}
      ${field('Mensagem', textarea('ktxt'), { error: A.kErr })}
      ${A.kErr ? `<div class="card t-body-sm">${esc(FORM.ktxt || '').replace(/(idiota|burro)/ig, '<span class="mark">$1</span>')}</div>` : ''}
    </div>`,
    footer: btn(sug ? 'Enviar sugestão ao síndico' : 'Enviar comunicado', { block: true, size: 'lg', icon: 'send', on: () => {
      if (/idiota|burro/i.test(FORM.ktxt || '')) { A.kErr = 'Reescreva o trecho destacado antes de enviar.'; rerender(); return; }
      if (!(FORM.ktit || '').trim() || !(FORM.ktxt || '').trim()) { A.kErr = 'Preencha o título e a mensagem.'; rerender(); return; }
      A.kErr = '';
      if (sug) {
        S.rascunhos.unshift({ id: 'r' + uid(), titulo: FORM.ktit, txt: FORM.ktxt, publico: tipo === 'geral' ? (FORM.kpub || 'Moradores') : 'Individual', estado: 'Aguardando o síndico', data: 'hoje' });
        go(R('comunicados')); setTimeout(() => toast('Sugestão enviada ao síndico.'), 50); return;
      }
      if (rasc) { rasc.estado = 'Enviado pelo síndico'; FORM.krasc = null; }
      S.comunicados.unshift({ id: 'k' + uid(), titulo: FORM.ktit, txt: FORM.ktxt, data: 'agora', publico: tipo === 'geral' ? (FORM.kpub || 'Moradores') : 'Individual', lidos: 0, total: 120, individual: tipo === 'individual', novo: false });
      go(R('comunicados')); setTimeout(() => toast('Comunicado enviado. Você verá as confirmações de leitura.'), 50);
    } }),
  };
});

/* ---- Reuniões (11.1, 11.2) ---- */
def(GES, 'reunioes', 'Reuniões e eleições', 'Reuniões (11)', () => ({
  tab: 'gestao', top: { title: 'Reuniões', back: R('gestao') },
  body: `<div class="stack">${plena() ? '' : banner('info', 'vote', 'Você registra os votos presenciais nas reuniões convocadas pelo síndico. Convocar, criar pautas e encerrar é com ele, ou com você na substituição.', { inline: true })}${S.reunioes.map(g => card({ icon: g.eleicao ? 'vote' : 'calendar-days', title: g.titulo, sub: g.data, badge: st(g.estado), on: g.eleicao ? R('eleicao/') + g.id : R('reuniao-gestao/') + g.id })).join('')}
    ${btn('Conduzir eleição', { icon: 'vote', on: R('eleicoes') })}${banner('info', 'vote', 'Síndico conduz; na ausência, subsíndico, conselho fiscal ou proprietário designado, em qualquer plano.', { inline: true })}</div>`,
  fab: !plena() ? null : { icon: 'plus', label: 'Convocar', aria: 'Convocar reunião', on: () => { resetForm({ pautas: [{ q: '', tipo: 'votacao' }] }); go(R('convocar')); } },
}));
def(GES, 'convocar', 'Convocar reunião', 'Reuniões (11)', () => {
  if (!plena()) return soSindico('Convocar reunião', 'reunioes');
  const pautas = FORM.pautas || [{ q: '', tipo: 'votacao' }];
  return {
    tab: 'gestao', top: { title: 'Convocar reunião', back: R('reunioes') },
    body: `<div class="stack-5">${field('Título', input('gtit', { ph: 'Ex.: Assembleia extraordinária' }))}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${field('Data', input('gdata', { type: 'date', value: FORM.gdata ?? '2026-11-28' }))}${field('Horário', input('ghora', { type: 'time', value: FORM.ghora ?? '19:00' }))}</div>
      ${field('Local', input('glocal', { value: FORM.glocal ?? 'Salão de festas' }))}
      <h3 class="t-title-sm">Pautas</h3>
      ${pautas.map((pt, i) => `<div class="card"><div class="row-between"><b>Pauta ${i + 1}</b>${pautas.length > 1 ? iconBtn('trash-2', 'Remover pauta', () => { pautas.splice(i, 1); rerender(); }) : ''}</div>
        <input class="input" placeholder="Pergunta ou assunto" value="${esc(pt.q)}" ${'data-pauta="' + i + '"'}>
        <div class="chips">${chip('Com votação', pt.tipo === 'votacao', () => { pt.tipo = 'votacao'; rerender(); })}${chip('Informativa', pt.tipo === 'informativa', () => { pt.tipo = 'informativa'; rerender(); })}</div>
        ${pt.tipo === 'votacao' ? `<div class="help">Opções: Aprovar, Reprovar e Abster-se · Quórum: maioria simples dos presentes</div>${sw('Envolve despesa extraordinária', pt.extra !== false, () => { pt.extra = pt.extra === false; FORM.pautas = pautas; }, { sub: 'Ligado: só o proprietário vota. Desligado: o inquilino também vota se o proprietário não votar.' })}` : ''}</div>`).join('')}
      ${btn('Adicionar pauta', { v: 'secondary', icon: 'plus', on: () => { pautas.push({ q: '', tipo: 'votacao' }); FORM.pautas = pautas; rerender(); } })}</div>`,
    footer: btn('Convocar e abrir votação', { block: true, size: 'lg', on: () => {
      const g = { id: 'g' + uid(), titulo: FORM.gtit || 'Assembleia extraordinária', data: (FORM.gdata || '2026-11-28').split('-').reverse().slice(0, 2).join('/') + ' às ' + (FORM.ghora || '19:00').replace(':00', 'h'), local: FORM.glocal || 'Salão de festas', estado: 'Votação aberta',
        pautas: pautas.map((pt, i) => ({ id: 'p' + uid(), q: pt.q || 'Pauta ' + (i + 1), tipo: pt.tipo, opcoes: ['Aprovar', 'Reprovar', 'Abster-se'], quorum: 'Maioria simples dos presentes', voto: null, res: [0, 0, 0], extra: pt.extra !== false })) };
      S.reunioes.unshift(g); go(R('reuniao-gestao/') + g.id); setTimeout(() => toast('Reunião convocada. Proprietários e moradores foram avisados.'), 50);
    } }),
    after: () => document.querySelectorAll('[data-pauta]').forEach(el => el.addEventListener('input', () => { pautas[+el.dataset.pauta].q = el.value; FORM.pautas = pautas; })),
  };
});
def(GES, 'reuniao-gestao', 'Conduzir reunião', 'Reuniões (11)', ctx => {
  const g = S.reunioes.find(x => x.id === ctx.arg) || S.reunioes[0];
  const enc = g.estado === 'Encerrada';
  return {
    tab: 'gestao', top: { title: 'Reunião', back: R('reunioes') },
    body: `<div class="stack">${card({ icon: 'calendar-days', title: g.titulo, sub: g.data + ' · ' + g.local, badge: st(g.estado) })}
      ${g.pautas.filter(p => p.tipo !== 'informativa').map(pt => `<div class="card"><h3 class="t-title-sm">${pt.q}</h3><div class="t-body-sm muted">Quórum: ${pt.quorum}</div>
        ${enc || pt.encerrada ? `<div class="bars">${pt.opcoes.map((o, i) => `<div class="bar-row"><span>${o}</span><span class="bar-track"><span class="bar-fill" style="display:block;width:${(pt.res[i] / Math.max(1, pt.res.reduce((a, b) => a + b))) * 100}%"></span></span><b class="num">${pt.res[i]}</b></div>`).join('')}</div>${pt.res.reduce((a, b) => a + b) < 10 ? badge('Sem quórum', 'warning') : ''}`
          : `<div class="t-body-sm">Votos online até agora: <b class="num">${pt.res.reduce((a, b) => a + b)}</b> unidades. O resultado só aparece no encerramento.</div>`}</div>`).join('')}
      ${enc && plena() ? (g.ata ? row({ icon: 'file-text', title: 'Ata e lista de presença.pdf', sub: 'Anexada' }) : btn('Anexar ata e lista de presença', { v: 'secondary', icon: 'file-text', on: () => { g.ata = true; rerender(); toast('Ata anexada.'); } })) : ''}
    </div>`,
    footer: enc ? '' : `${btn('Registrar voto presencial', { v: 'secondary', block: true, icon: 'vote', on: () => sheet(`<h2 class="t-title-md">Voto presencial</h2>${field('Unidade', `<select class="select" data-bind="vpun"><option>Bloco A · Apto 101</option><option>Bloco C · Apto 201</option><option>Bloco A · Apto 204</option></select>`, { help: 'Bloco A · Apto 101 já votou pelo app no protótipo.' })}
        ${field('Pauta', `<select class="select" data-bind="vppt">${g.pautas.filter(p => p.tipo !== 'informativa').map((p, i) => `<option value="${i}">${esc(p.q)}</option>`).join('')}</select>`)}
        ${field('Opção', `<select class="select" data-bind="vpop"><option value="0">Aprovar</option><option value="1">Reprovar</option><option value="2">Abster-se</option></select>`)}
        ${btn('Registrar voto', { block: true, on: () => { if ((FORM.vpun || 'Bloco A · Apto 101') === 'Bloco A · Apto 101') { closeLayer(); dialog({ tone: 'warning', icon: 'triangle-alert', title: 'Voto recusado', text: 'Esta unidade já votou pelo app.', actions: [{ label: 'Entendi' }] }); return; } const pt = g.pautas.filter(p => p.tipo !== 'informativa')[+(FORM.vppt || 0)]; pt.res[+(FORM.vpop || 0)]++; closeLayer(); rerender(); toast('Voto presencial registrado.'); } })}`) })}
      ${!plena() ? `<p class="help center" style="margin:0">Quem encerra a reunião e publica o resultado é o síndico.</p>` : btn('Encerrar reunião', { block: true, size: 'lg', on: () => dialog({ title: 'Encerrar a reunião?', text: 'A votação fecha e o resultado é publicado para todos os moradores.', actions: [{ label: 'Encerrar e publicar', on: () => { g.estado = 'Encerrada'; rerender(); toast('Resultado publicado.'); } }, { label: 'Continuar reunião', v: 'secondary' }] }) })}`,
  };
});

/* ---- Solicitações (4.2) ---- */
// RN-PL-03: só o atendido consome (usadas); o pendente reserva saldo para o aviso de excedente.
const restantesFranquia = () => Math.max(0, S.franquia.total - S.franquia.usadas - S.solicitacoes.filter(s => s.estado === 'Pendente').length);
const avisoFranquia = () => restantesFranquia() ? `${restantesFranquia() === 1 ? 'Resta 1 solicitação' : `Restam ${restantesFranquia()} solicitações`} na franquia deste mês.` : `As ${S.franquia.total} solicitações do mês já foram usadas ou estão pendentes. Esta pode custar R$ 15 na próxima fatura.`;
def(GES, 'solicitacoes', 'Solicitações de cadastro', 'Solicitações (4.2)', () => !plena() ? soSindico('Solicitações') : ({
  tab: 'gestao', top: { title: 'Solicitações', back: R('gestao') }, flush: true,
  body: `<div class="pad">${banner(restantesFranquia() ? 'info' : 'warning', 'inbox', avisoFranquia(), { inline: true })}</div>
    <div class="list">${S.solicitacoes.map(s => row({ icon: 'inbox', title: s.tipo, sub: s.det, sub2: s.data + (s.motivo ? ' · Motivo: ' + s.motivo : ''), right: st(s.estado) })).join('') || empty('inbox', 'Nenhuma solicitação por aqui.')}</div>`,
  fab: { icon: 'plus', label: 'Nova', aria: 'Nova solicitação', on: () => { resetForm({ stipo: 'Incluir morador' }); go(R('solicitacao-nova')); } },
}));
def(GES, 'solicitacao-nova', 'Nova solicitação', 'Solicitações (4.2)', () => {
  if (!plena()) return soSindico('Nova solicitação', 'gestao');
  const esg = !restantesFranquia(), usouTudo = S.franquia.usadas >= S.franquia.total;
  return {
    tab: 'gestao', top: { title: 'Nova solicitação', back: R('solicitacoes') },
    body: `<div class="stack-5"><div class="field"><span class="field-label">O que você precisa?</span><div class="stack-2">${['Incluir morador', 'Alterar dados', 'Remover morador', 'Incluir funcionário', 'Remover funcionário'].map(t => choice('stipo', t, t, { def: 'Incluir morador' })).join('')}</div></div>
      ${field('Nome', input('snome'), { error: A.sErr })}${field('Unidade ou setor', input('sun', { ph: 'Ex.: Bloco A · Apto 101' }))}${field('Detalhes (opcional)', textarea('sdet'))}
      ${banner(esg ? 'warning' : 'info', esg ? 'triangle-alert' : 'info', avisoFranquia(), { inline: true })}
      ${btn(usouTudo ? 'Voltar a franquia (protótipo)' : 'Simular franquia esgotada', { v: 'text', on: () => { S.franquia.usadas = usouTudo ? 7 : 10; rerender(); } })}</div>`,
    footer: btn('Enviar solicitação', { block: true, size: 'lg', on: () => {
      if (!(FORM.snome || '').trim()) { A.sErr = 'Informe o nome.'; rerender(); return; }
      A.sErr = '';
      const send = () => { if (S.autogestao.ativa || !plena()) return; S.solicitacoes.unshift({ id: 's' + uid(), tipo: FORM.stipo || 'Incluir morador', det: FORM.snome + (FORM.sun ? ' · ' + FORM.sun : ''), estado: 'Pendente', data: 'hoje' }); go(R('solicitacoes')); setTimeout(() => toast('Solicitação enviada.'), 50); };
      if (esg) dialog({ title: 'Enviar solicitação extra?', text: 'Esta solicitação pode custar R$ 15,00 na próxima fatura do condomínio.', actions: [{ label: 'Enviar por R$ 15,00', on: send }, { label: 'Esperar o próximo mês', v: 'secondary' }] });
      else send();
    } }),
  };
});

/* ---- Inadimplência (13.2) ---- */
def(GES, 'inadimplencia', 'Inadimplência', 'Cobrança (13.2)', () => !plena() ? soSindico('Inadimplência') : ({
  tab: 'gestao', top: { title: 'Inadimplência', back: R('gestao') }, flush: true,
  body: `<div class="pad">${banner('info', 'lock', isSub() ? (S.substituicao ? 'Na substituição, só você e a administradora veem esta tela.' : 'Com as funções de síndico, só você e a administradora veem esta tela.') : 'Só você e a administradora veem esta tela.', { inline: true })}</div>
    <div class="list">${S.inad.map(u => row({ icon: 'house', title: u.un, sub: `${u.resp} · ${u.cobr} ${u.cobr > 1 ? 'cobranças' : 'cobrança'}`, right: `<span class="stack-2" style="align-items:flex-end"><b class="num">${money(u.valor)}</b>${badge(u.dias + ' dias', 'danger')}</span>` })).join('')}</div>
    <div class="pad stack-2">${btn('Exportar CSV', { v: 'secondary', icon: 'download', block: true, on: () => toast('inadimplencia-novembro.csv baixado.') })}${btn('Solicitar cobrança extra', { v: 'text', block: true, on: () => sheet(`<h2 class="t-title-md">Solicitar cobrança extra</h2><p class="t-body-sm muted">A administradora lança a cobrança.</p>${field('Descrição', input('cxd', { ph: 'Ex.: Fundo de obras' }))}${field('Valor por unidade', input('cxv', { inputmode: 'decimal', ph: 'R$ 0,00' }))}${btn('Enviar solicitação', { block: true, on: () => { closeLayer(); toast('Solicitação de cobrança extra enviada.'); } })}`) })}</div>`,
}));

/* ---- Encomendas vencidas e substituição ---- */
def(GES, 'encomendas-vencidas', 'Encomendas com prazo vencido', 'Gestão', () => ({
  tab: 'gestao', top: { title: 'Prazo vencido', back: R('gestao') }, flush: true,
  body: `<div class="list">${S.encomendas.filter(e => e.estado === 'Prazo vencido' || e.estado === 'Devolvida').map(e => row({ icon: 'package', title: e.rem + ' · ' + e.un, sub: 'Chegou em ' + e.data + ' · mais de 30 dias', right: st(e.estado) })).join('')}</div>
    <div class="pad">${!plena() ? `<p class="help" style="margin:0">Avise o morador ou a portaria. Quem marca a devolução é o síndico.</p>` : S.encomendas.some(e => e.estado === 'Prazo vencido') ? btn('Marcar como devolvida', { v: 'secondary', block: true, on: () => { S.encomendas.forEach(e => { if (e.estado === 'Prazo vencido') e.estado = 'Devolvida'; }); rerender(); toast('Encomenda marcada como devolvida ao remetente.'); } }) : ''}</div>`,
}));
/* Substituição do síndico: mesmo estado e mesmas telas de ação para administradora e síndico (fluxo 4.4) */
const podeSubstituir = () => S.online && (CUR.p === 'admin' || (CUR.p === 'sindico' && plena()));
const impedimentoSubstituicao = () => !mandatoVigente('Subsínd') ? (CUR.p === 'admin' ? 'O condomínio não tem subsíndico com mandato vigente.' : 'Substituição indisponível: o condomínio não tem subsíndico.')
  : !mandatoVigente('Síndico') ? 'O condomínio não tem síndico com mandato vigente.' : '';
function registrarAusencia() {
  const erro = {};
  FORM.sini = ''; FORM.sfim = ''; FORM.smot = '';
  const abrir = () => sheet(() => `<h2 class="t-title-md">Registrar ausência do síndico</h2>
    ${campoData('sini', 'Início (opcional)', erro.ini, `Vazio: começa agora. Hoje na simulação: ${dbr(hojeGestao())}.`)}
    ${campoData('sfim', 'Fim previsto', erro.fim, 'Último dia da substituição.')}
    ${listaMotivo('smot', 'Motivo (opcional)', ['Férias', 'Viagem', 'Afastamento temporário', 'Outro'])}
    ${btn('Registrar ausência', { block: true, on: () => {
      if (!podeSubstituir() || impedimentoSubstituicao()) return;
      const hoje = hojeGestao(), ini = FORM.sini || hoje, fim = FORM.sfim;
      const limite = [isoDe(mandatoVigente('Síndico').fim), isoDe(mandatoVigente('Subsínd').fim)].sort()[0];
      erro.ini = ini < hoje ? 'O início não pode ser um dia anterior a hoje.' : '';
      erro.fim = !fim ? 'Informe o fim previsto.' : fim < ini ? 'O fim previsto não pode ser anterior ao início.' : fim > limite ? `O fim previsto não pode passar do fim dos mandatos (${dbr(limite)}).` : '';
      if (erro.ini || erro.fim) { abrir(); return; }
      S.periodoSubstituicao = { inicio: diaDe(ini), fim: diaDe(fim), motivo: FORM.smot };
      atualizarSubstituicao();
      registrarDecisao('Ausência programada fictícia', FORM.smot || 'Sem motivo informado');
      closeLayer(); rerender(); toast(S.substituicao ? 'Substituição ativa.' : 'Substituição agendada.');
    } })}`);
  abrir();
}
function encerrarSubstituicao(acao) {
  if (!podeSubstituir() || !S.periodoSubstituicao) return;
  S.periodoSubstituicao = null; S.substituicao = false; registrarDecisao('Encerrar substituição fictícia', acao); rerender(); toast(acao + '.');
}
function painelSubstituicao() {
  atualizarSubstituicao();
  const periodo = S.periodoSubstituicao, age = CUR.p === 'admin' || CUR.p === 'sindico';
  const [titulo, selo] = !periodo ? ['Substituição inativa', badge('Sem substituição', 'neutral', 'calendar-x')]
    : S.substituicao ? ['Substituição vigente', badge('Vigente', 'info', 'calendar-check')] : ['Substituição agendada', badge('Agendada', 'warning', 'calendar-clock')];
  const impedimento = !periodo && impedimentoSubstituicao();
  return `${card({ icon: 'user-round-cog', title: titulo, body: 'Ausência programada com início e fim previsto. O acesso de substituição termina ao fim do último dia previsto ou no retorno registrado.', badge: selo })}
    ${periodo ? row({ icon: 'calendar-range', title: dataGestao(periodo.inicio) + ' a ' + dataGestao(periodo.fim), sub: (periodo.motivo ? 'Motivo: ' + periodo.motivo + ' · ' : '') + 'Vale até o fim do último dia · hoje: ' + dbr(hojeGestao()), noChev: true }) : ''}
    ${impedimento ? banner('warning', 'triangle-alert', impedimento, { inline: true }) : ''}
    ${age && !periodo ? btn('Registrar ausência', { disabled: !podeSubstituir() || !!impedimento, on: registrarAusencia }) : ''}
    ${age && periodo ? btn(S.substituicao ? 'Registrar retorno' : 'Cancelar', { v: 'secondary', disabled: !podeSubstituir(), on: () => encerrarSubstituicao(S.substituicao ? 'Retorno registrado' : 'Substituição agendada cancelada') }) : ''}`;
}
def(GES, 'substituicao', 'Substituição pelo subsíndico', 'Gestão', () => {
  const painel = painelSubstituicao();
  const simular = () => {
    if (!S.online || !S.substituicao) return;
    S.governanca.dia = S.periodoSubstituicao.fim + 1; atualizarSubstituicao(); registrarDecisao('Encerrar substituição fictícia', 'Término previsto'); rerender();
  };
  return { tab: 'gestao', top: { title: 'Substituição', back: R('gestao') }, body: `<div class="stack">${painel}
    ${S.substituicao ? btn('Simular chegada do término previsto', { v: 'secondary', on: cenario(simular) }) : ''}
    <p class="help">Simulação com dados fictícios. Emergência e vacância exigem comprovação e validação independente. O subsíndico consulta a vigência e não concede a própria substituição.</p></div>` };
});

function triarManutencao(c, destino) {
  if (!plena() || c?.tipo !== 'manutencao' || !['sindico', 'subsindico'].includes(CUR.p) || (CUR.p === 'subsindico' && !subAtua()) || c.estado !== 'Reaberto' || !['Orçamento', 'Agendado'].includes(destino)) return false;
  c.estado = destino; c.triagem = { destino, autor: PROFILES[CUR.p].name, em: '12/11/2026' }; registrarDecisao('Triagem de manutenção ' + c.id, destino); rerender(); toast('Triagem registrada: ' + destino + '.'); return true;
}
