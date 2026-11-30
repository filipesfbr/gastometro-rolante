import { describe, expect, it } from 'vitest';
import config from '../../config/emprestimos.json' with { type: 'json' };
import {
  classificarDivida,
  classificarReceitas,
  contratoDe,
  parcelaDe,
  resumirEmprestimos,
  type ConfigEmprestimos,
  type LinhaDivida,
} from '../src/emprestimos.ts';
import type { Linha } from '../src/tipos.ts';

const cfg = config as ConfigEmprestimos;
const { contratos } = cfg;

// Formatos reais do histórico (vistos de 2021 a 2026), sem credor.
describe('contrato pelo histórico do empenho', () => {
  it.each([
    ['Valor referente juros empréstimo FINISA - Contrato 0599.574-15', 'finisa-1'],
    ['Valor referente juros empréstimo FINISA - Contrato 0611.584-00/2023', 'finisa-2'],
    ['Amortização da Divida Empréstimo FINISA parcela  03/96', 'finisa-1'],
    ['AMORTIZAÇÃO DA DIVIDA EMPRÉSTIMO FINISA I PARCELA 21/96', 'finisa-1'],
    ['JUROS PARCELAMENTO FINISA II', 'finisa-2'],
    ['Valor referente juros emprestimo FINISA III', 'finisa-3'],
    ['AMORTIZAÇÃO DA DIVIDA EMPRESTIMOS FINISA III - PARCELA 01/120', 'finisa-3'],
    ['Valor referente juros da 56ª parcela empréstimo Badesul conforme débito c/c', 'badesul'],
    ['Empréstimo FINISA II', 'finisa-2'],
    ['Rendimentos - FINISA', 'finisa-1'],
    ['Badesul - Infraestrutura', 'badesul'],
    ['Valor referente parcela 106/194 do parcelamento de INSS conforme debito de FPM', null],
  ])('%s → %s', (texto, id) => {
    expect(contratoDe(texto, contratos)).toBe(id);
  });

  it.each([
    ['AMORTIZAÇÃO DA DIVIDA EMPRÉSTIMO FINISA I PARCELA 21/96', 21],
    ['Amortização da Divida Empréstimo FINISA parcela  03/96', 3],
    ['Valor referente amortização da 44ª parcela empréstimo Badesul', 44],
    ['JUROS PARCELAMENTO FINISA II', null],
  ])('parcela de "%s" = %s', (texto, n) => {
    expect(parcelaDe(texto)).toBe(n);
  });
});

const empenho = (empenho: number, valor: number, descricaoLinha: string, data = '2025-01-10T00:00:00') => ({
  empenho,
  data,
  valorEmpenhado: valor,
  valorLiquidado: valor,
  valorPago: valor,
  descricaoLinha,
  nome: 'EMPRESA FICTICIA',
  credor: 1,
});
const tipo2 = (empenho: number, valor: number, descricaoElemento: string): Linha => ({
  empenho,
  data: '2025-01-10T00:00:00',
  valorEmpenhado: valor,
  valorLiquidado: valor,
  valorPago: valor,
  descricaoElemento,
});

describe('classificarDivida', () => {
  const divida: LinhaDivida[] = [
    empenho(1, 100.1, 'Valor referente juros empréstimo FINISA I'),
    empenho(2, 50, 'JUROS PARCELAMENTO FINISA I'),
    empenho(3, 200, 'AMORTIZAÇÃO DA DIVIDA EMPRÉSTIMO FINISA I PARCELA 21/96'),
    empenho(4, 30, 'Valor referente parcela 10/194 do parcelamento FICTICIO'),
  ];
  const elementos = [
    tipo2(1, 100.1, 'Juros sobre a dívida por contrato'),
    tipo2(2, 50, 'Juros sobre a Dívida por Contrato'),
    tipo2(3, 200, 'Principal da dívida contratual resgatado'),
    tipo2(4, 30, 'Principal da Dívida Por Contrato'),
    tipo2(5, 999, 'Material de consumo'),
  ];

  it('soma por (data, contrato, tipo), com a parcela e as outras dívidas à parte', () => {
    const r = classificarDivida(divida, elementos, contratos);
    expect(r.erros).toEqual([]);
    expect(r.lancamentos).toEqual([
      { d: '2025-01-10', c: 'finisa-1', t: 'amortizacao', n: 21, e: 20000, l: 20000, p: 20000 },
      { d: '2025-01-10', c: 'finisa-1', t: 'juros', n: null, e: 15010, l: 15010, p: 15010 },
      { d: '2025-01-10', c: 'outras', t: 'amortizacao', n: null, e: 3000, l: 3000, p: 3000 },
    ]);
  });

  it('juros do programa diferentes do elemento de juros é erro', () => {
    const r = classificarDivida(divida, [...elementos, tipo2(6, 0.01, 'Juros sobre a dívida por contrato')], contratos);
    expect(r.erros).toHaveLength(1);
  });

  it('empenho da dívida sem elemento no tipo 2 é erro', () => {
    const r = classificarDivida([...divida, empenho(7, 1, 'FINISA II')], elementos, contratos);
    expect(r.erros[0]).toContain('empenho 7');
  });

  it('nunca grava credor nem texto do histórico (R8)', () => {
    const saida = JSON.stringify(classificarDivida(divida, elementos, contratos).lancamentos);
    for (const proibido of ['nome', 'credor', 'descricaoLinha', 'FICTICI', 'FINISA', 'PARCELA']) {
      expect(saida).not.toContain(proibido);
    }
  });
});

describe('classificarReceitas', () => {
  const receita = (receita: string, descricao: string, data: string, valor: number) => ({ receita, descricao, data: `${data}T00:00:00`, valor });

  it('entradas com estorno somam o valor do contrato; rendimento separado; o resto fica de fora', () => {
    const linhas = [
      receita('2112010103000000', 'Empréstimo FINISA II', '2023-08-28', 3000000),
      receita('2112010103000000', 'Empréstimo FINISA II', '2024-04-22', 950000),
      receita('2112010103000000', 'Empréstimo FINISA II', '2024-09-05', 4054771.49),
      receita('2112010103000000', 'Empréstimo FINISA II', '2024-12-30', -4771.49),
      receita('1321010101994900', 'Rendimentos - FINISA II', '2024-02-22', 1060.12),
      receita('1321010101997200', 'Rendimentos - Convênio FICTICIO', '2024-02-22', 50),
      receita('1112500301000000', 'IPTU', '2024-02-22', 409.37),
    ];
    const { receitas, avisos } = classificarReceitas(linhas, contratos);
    expect(avisos).toEqual([]);
    expect(receitas.filter((r) => r.t === 'ingresso').reduce((s, r) => s + r.v, 0)).toBe(800000000);
    expect(receitas.filter((r) => r.t === 'rendimento')).toEqual([{ d: '2024-02-22', c: 'finisa-2', t: 'rendimento', v: 106012 }]);
  });

  it('operação de crédito sem contrato no config gera aviso', () => {
    const { receitas, avisos } = classificarReceitas([receita('2112010199000000', 'Empréstimo NOVO', '2026-05-01', 10)], contratos);
    expect(avisos).toHaveLength(1);
    expect(receitas[0]!.c).toBe('outras');
  });
});

describe('resumirEmprestimos', () => {
  it('juros mês a mês sem as outras dívidas; meses futuros ficam nulos; última parcela paga', () => {
    const lancamentos = {
      2026: [
        { d: '2026-01-10', c: 'finisa-1', t: 'juros' as const, n: null, e: 100, l: 100, p: 100 },
        { d: '2026-01-15', c: 'finisa-1', t: 'amortizacao' as const, n: 25, e: 50, l: 50, p: 50 },
        { d: '2026-02-15', c: 'finisa-1', t: 'amortizacao' as const, n: 26, e: 50, l: 50, p: 0 },
        { d: '2026-02-10', c: 'outras', t: 'juros' as const, n: null, e: 7, l: 7, p: 7 },
      ],
    };
    const r = resumirEmprestimos(cfg, lancamentos, [], '2026-03-05');
    expect(r.anos['2026']!.juros_por_mes.slice(0, 4)).toEqual([100, 0, 0, null]);
    expect(r.anos['2026']!.outras.p).toBe(7);
    const f1 = r.contratos.find((c) => c.id === 'finisa-1')!;
    expect(f1.ultima_parcela).toEqual({ d: '2026-01-15', n: 25 });
    expect(f1.saldo).toEqual({ referencia: '2025-12-31', v: 1626151501 });
  });
});
