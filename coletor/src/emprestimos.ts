import { iguais, somar, zero } from './agregar.ts';
import { centavos } from './api.ts';
import type { Linha, Valores } from './tipos.ts';

/** Contrato de empréstimo, escrito à mão em `config/emprestimos.json` a partir do portal (leis, Anexo 16, empenhos). */
export type Contrato = {
  id: string;
  titulo: string;
  banco: string;
  contrato: string | null;
  lei: string;
  lei_ementa: string;
  parcelas: number | null;
  /** Regex, sem caixa, que acha o contrato no histórico do empenho e na descrição da receita. A ordem da lista importa. */
  padrao: string;
};

/** Saldo devedor por contrato num documento oficial (Anexo 16), em centavos. Nunca calculado (R1). */
export type Saldo = { referencia: string; documento: string; ged: string; por_contrato: Record<string, number> };

/** Números do RGF Anexo II (dívida consolidada), em centavos. */
export type Rgf = {
  referencia: string;
  documento: string;
  ged: string;
  emprestimos: number;
  dc: number;
  dcl: number;
  rcl_ajustada: number;
  limite_dc: number;
};

export type ConfigEmprestimos = {
  fonte: string;
  programa: string;
  /** Primeiro ano com dinheiro de empréstimo entrando ou saindo. */
  inicio: number;
  contratos: Contrato[];
  saldos: Saldo[];
  rgf: Rgf[];
};

/**
 * Empenho do programa da dívida (`Listar` tipo 6, programa 905). `descricaoLinha` é lida só aqui, em memória,
 * para achar o contrato e a parcela: exceção na R8 autorizada em 28/11/2026. Nada do texto é gravado.
 */
export type LinhaDivida = Pick<Linha, 'data' | 'valorEmpenhado' | 'valorLiquidado' | 'valorPago'> & {
  empenho: number;
  descricaoLinha?: string | null;
};

export type LinhaReceita = { receita: string; descricao: string; data: string; valor: number };

/** Dívida que não é empréstimo: parcelamento do INSS, precatórios, parcelamento com a Sefaz. */
export const OUTRAS = 'outras';

/** Pagamento de dívida somado por (data, contrato, tipo). `n` é a maior parcela citada no histórico do dia. */
export type Lancamento = { d: string; c: string; t: 'juros' | 'amortizacao'; n: number | null } & Valores;

/** Dinheiro de empréstimo que entrou (`ingresso`) ou rendeu aplicado (`rendimento`), em centavos. */
export type Receita = { d: string; c: string; t: 'ingresso' | 'rendimento'; v: number };

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const ehJuros = (elemento: string) => semAcento(elemento).startsWith('juros sobre a divida');
const ehPrincipal = (elemento: string) => semAcento(elemento).startsWith('principal da divida');

export const contratoDe = (texto: string, contratos: Contrato[]) =>
  contratos.find((c) => new RegExp(c.padrao, 'i').test(texto))?.id ?? null;

/** "PARCELA 21/96" ou "da 44ª parcela" → 21 ou 44. */
export function parcelaDe(texto: string): number | null {
  const m = /parcela\s*(\d+)\s*\/|(\d+)\s*ª\s*parcela/i.exec(texto);
  return m ? Number(m[1] ?? m[2]) : null;
}

const ordenar = <T extends { d: string; c: string; t: string }>(a: T[]) =>
  a.sort((x, y) => (x.d + x.c + x.t < y.d + y.c + y.t ? -1 : x.d + x.c + x.t > y.d + y.c + y.t ? 1 : 0));

/**
 * Soma os empenhos de um mês do programa da dívida por (data, contrato, tipo). O tipo (juros ou amortização)
 * vem do elemento do mesmo empenho no tipo 2. Conferência: os juros do programa somam o mesmo que o elemento
 * de juros do tipo 2 (precatórios de outros programas também usam o elemento de principal, por isso só juros).
 */
export function classificarDivida(divida: LinhaDivida[], tipo2: Linha[], contratos: Contrato[]) {
  const erros: string[] = [];
  const elemento = new Map(tipo2.map((l) => [l.empenho, l.descricaoElemento ?? '']));
  const jurosTipo2 = zero();
  for (const l of tipo2) {
    if (ehJuros(l.descricaoElemento ?? '')) {
      somar(jurosTipo2, { e: centavos(l.valorEmpenhado), l: centavos(l.valorLiquidado), p: centavos(l.valorPago) });
    }
  }

  const jurosPrograma = zero();
  const somas = new Map<string, Lancamento>();
  for (const l of divida) {
    const el = elemento.get(l.empenho);
    const t = el === undefined ? null : ehJuros(el) ? 'juros' : ehPrincipal(el) ? 'amortizacao' : null;
    if (!t) {
      erros.push(`empenho ${l.empenho} do programa da dívida com elemento inesperado: ${el ?? 'ausente no tipo 2'}`);
      continue;
    }
    const texto = l.descricaoLinha ?? '';
    const c = contratoDe(texto, contratos) ?? OUTRAS;
    const n = c === OUTRAS ? null : parcelaDe(texto);
    const v = { e: centavos(l.valorEmpenhado), l: centavos(l.valorLiquidado), p: centavos(l.valorPago) };
    if (t === 'juros') somar(jurosPrograma, v);
    const d = l.data.slice(0, 10);
    const chave = `${d}\t${c}\t${t}`;
    const s = somas.get(chave) ?? { d, c, t, n: null, ...zero() };
    somar(s, v);
    if (n !== null && (s.n === null || n > s.n)) s.n = n;
    somas.set(chave, s);
  }
  if (!iguais(jurosPrograma, jurosTipo2)) {
    erros.push(`juros do programa da dívida ${JSON.stringify(jurosPrograma)} ≠ elemento de juros ${JSON.stringify(jurosTipo2)}`);
  }
  return { lancamentos: ordenar([...somas.values()]), erros };
}

/**
 * Receitas de empréstimo de um mês por (data, contrato, tipo): operação de crédito (código 21…) e rendimento
 * da aplicação (código 1321…) cuja descrição cita um contrato. Operação de crédito sem contrato vira aviso.
 */
export function classificarReceitas(linhas: LinhaReceita[], contratos: Contrato[]) {
  const avisos: string[] = [];
  const somas = new Map<string, Receita>();
  for (const l of linhas) {
    const codigo = String(l.receita ?? '');
    const ingresso = codigo.startsWith('21');
    const c = contratoDe(l.descricao ?? '', contratos);
    if (!ingresso && !(codigo.startsWith('1321') && c)) continue;
    if (ingresso && !c) avisos.push(`operação de crédito sem contrato no config: ${codigo} ${l.descricao.trim()}`);
    const d = l.data.slice(0, 10);
    const t = ingresso ? 'ingresso' : 'rendimento';
    const chave = `${d}\t${c ?? OUTRAS}\t${t}`;
    const s = somas.get(chave) ?? { d, c: c ?? OUTRAS, t, v: 0 };
    s.v += centavos(l.valor);
    somas.set(chave, s);
  }
  return { receitas: ordenar([...somas.values()]), avisos };
}

export type ResumoContrato = Contrato & {
  /** Soma das entradas, com estornos. */
  recebido: number;
  ingressos: { d: string; v: number }[];
  rendimentos: number;
  juros: Valores;
  amortizacao: Valores;
  ultima_parcela: { d: string; n: number } | null;
  saldo: { referencia: string; v: number } | null;
};

export type ResumoEmprestimos = {
  fonte: string;
  contratos: ResumoContrato[];
  /** Por ano: juros e amortização dos contratos (sem `outras`), juros pagos mês a mês e as outras dívidas. */
  anos: Record<string, { juros: Valores; amortizacao: Valores; juros_por_mes: (number | null)[]; outras: Valores }>;
  saldos: Saldo[];
  rgf: Rgf[];
};

export function resumirEmprestimos(
  config: ConfigEmprestimos,
  lancamentos: Record<number, Lancamento[]>,
  receitas: Receita[],
  hoje: string,
): ResumoEmprestimos {
  const saldoMaisRecente = (id: string) => {
    const s = config.saldos.filter((x) => id in x.por_contrato).sort((a, b) => (a.referencia < b.referencia ? 1 : -1))[0];
    return s ? { referencia: s.referencia, v: s.por_contrato[id]! } : null;
  };
  const todos = Object.values(lancamentos).flat();

  const contratos = config.contratos.map((c): ResumoContrato => {
    const meus = todos.filter((x) => x.c === c.id);
    const ingressos = receitas.filter((r) => r.c === c.id && r.t === 'ingresso').map(({ d, v }) => ({ d, v }));
    const ultima = meus.filter((x) => x.t === 'amortizacao' && x.n !== null && x.p > 0).at(-1);
    return {
      ...c,
      recebido: ingressos.reduce((s, x) => s + x.v, 0),
      ingressos,
      rendimentos: receitas.filter((r) => r.c === c.id && r.t === 'rendimento').reduce((s, x) => s + x.v, 0),
      juros: meus.filter((x) => x.t === 'juros').reduce(somar, zero()),
      amortizacao: meus.filter((x) => x.t === 'amortizacao').reduce(somar, zero()),
      ultima_parcela: ultima ? { d: ultima.d, n: ultima.n! } : null,
      saldo: saldoMaisRecente(c.id),
    };
  });

  const anoAtual = Number(hoje.slice(0, 4));
  const mesAtual = Number(hoje.slice(5, 7));
  const anos: ResumoEmprestimos['anos'] = {};
  for (const [ano, ls] of Object.entries(lancamentos)) {
    const meses = Number(ano) === anoAtual ? mesAtual : 12;
    const r = (anos[ano] = {
      juros: zero(),
      amortizacao: zero(),
      juros_por_mes: Array.from({ length: 12 }, (_, i): number | null => (i < meses ? 0 : null)),
      outras: zero(),
    });
    for (const x of ls) {
      if (x.c === OUTRAS) somar(r.outras, x);
      else if (x.t === 'juros') {
        somar(r.juros, x);
        const i = Number(x.d.slice(5, 7)) - 1;
        r.juros_por_mes[i] = (r.juros_por_mes[i] ?? 0) + x.p;
      } else somar(r.amortizacao, x);
    }
  }
  return { fonte: config.fonte, contratos, anos, saldos: config.saldos, rgf: config.rgf };
}
