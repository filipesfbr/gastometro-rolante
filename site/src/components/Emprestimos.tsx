import type { ResumoContrato } from '../../../coletor/src/emprestimos.ts';
import { formatBRL, formatDate, formatInt, formatPct, formatPerCapita } from '../lib/format.ts';
import { Barras } from './Graficos.tsx';
import { usePopulacao } from './Topo.tsx';
import { Fonte, LinkPortal, useDados } from './ui.tsx';

/** Link público de um PDF da Prestação de Contas (o mesmo que o portal abre). */
const ged = (guid: string) => `https://gedapi.abase.com.br/Ged/docPublico?RowGuid=${guid}`;

const lista = (nomes: string[]) => (nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`);

function Contrato({ c, leis, periodo }: { c: ResumoContrato; leis: string; periodo: string }) {
  const { brl } = useDados();
  const quitado = c.saldo?.v === 0;
  const datas = c.ingressos.filter((i) => i.v > 0).map((i) => i.d);
  return (
    <article className="panel">
      <p style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-.02em' }}>
        {c.titulo}
        {quitado && <span className="pill neu" style={{ marginLeft: 10, verticalAlign: 'middle' }}>quitado</span>}
      </p>
      <p style={{ color: 'var(--ink-2)', margin: '4px 0 0' }}>
        {c.banco}
        {c.contrato && <> · contrato {c.contrato}</>}
      </p>
      <dl className="emp-dl">
        <dt>Dinheiro que entrou</dt>
        <dd className="num">
          {brl(c.recebido)}
          {datas.length > 0 && (
            <span className="emp-sub">
              {datas.length === 1 ? `em ${formatDate(datas[0]!)}` : `de ${formatDate(datas[0]!)} a ${formatDate(datas.at(-1)!)}`}
            </span>
          )}
        </dd>
        {c.ultima_parcela && c.parcelas && (
          <>
            <dt>Parcelas pagas</dt>
            <dd className="num">
              {c.ultima_parcela.n} de {c.parcelas}
              <span className="emp-sub">última em {formatDate(c.ultima_parcela.d)}</span>
            </dd>
          </>
        )}
        <dt>Juros pagos {periodo}</dt>
        <dd className="num">{brl(c.juros.p)}</dd>
        <dt>Amortizado {periodo}</dt>
        <dd className="num">{brl(c.amortizacao.p)}</dd>
        {c.saldo && (
          <>
            <dt>Saldo devedor em {formatDate(c.saldo.referencia)}</dt>
            <dd className="num">{brl(c.saldo.v)}</dd>
          </>
        )}
        {c.rendimentos > 0 && (
          <>
            <dt>Rendimento do dinheiro aplicado</dt>
            <dd className="num">{brl(c.rendimentos)}</dd>
          </>
        )}
      </dl>
      <p style={{ fontSize: 14, color: 'var(--ink-2)', marginTop: 16 }}>
        Lei {c.lei}: {c.lei_ementa} <LinkPortal href={leis}>ver leis no portal</LinkPortal>
      </p>
    </article>
  );
}

/** Empréstimos da prefeitura: o que possui em empréstimos, os juros do ano e o que eles representam (R1: só valores do portal). */
export function Emprestimos() {
  const { dados, ano, atual, brl } = useDados();
  const pop = usePopulacao();
  const popAnt = usePopulacao(ano - 1);
  const em = dados.emprestimos;
  const doAno = em.anos[ano];
  if (!doAno) return null;
  const anterior = em.anos[ano - 1];
  const rgf = [...em.rgf].sort((a, b) => (a.referencia < b.referencia ? -1 : 1)).at(-1);
  // Ativos primeiro, cada grupo na ordem em que o dinheiro entrou.
  const contratos = [...em.contratos].sort((a, b) =>
    (a.saldo?.v === 0) !== (b.saldo?.v === 0) ? (a.saldo?.v === 0 ? 1 : -1) : (a.ingressos[0]?.d ?? '') < (b.ingressos[0]?.d ?? '') ? -1 : 1,
  );
  const ativos = contratos.filter((c) => c.saldo?.v !== 0);
  const bancos = new Set(ativos.map((c) => c.banco));
  const periodo = `de ${Object.keys(em.anos)[0]} a ${ano}`;
  const juros = doAno.juros.p;
  const servico = juros + doAno.amortizacao.p;
  const deCada100 = (v: number) => formatBRL(atual.total.p > 0 ? Math.round((v * 10000) / atual.total.p) : 0);
  // Áreas inteiras (função) que custaram menos que os juros, no mesmo ano e até o mesmo dia.
  const menores = Object.entries(atual.funcao).filter(([, v]) => v.p > 0 && v.p < juros);
  const ate = formatDate(atual.ate);
  const leis = dados.fonte.portal.replace('/home/', '/leis/');
  const documentos = [
    ...em.saldos.map((s) => ({ titulo: s.documento, ged: s.ged })),
    ...em.rgf.map((r) => ({ titulo: r.documento, ged: r.ged })),
  ];

  return (
    <section id="emprestimos" className="sec" aria-labelledby="h-emprestimos">
      <div className="inv folha">
        <h2 id="h-emprestimos" className="h2" style={{ maxWidth: '22ch' }}>
          {rgf ? `A prefeitura possui ${brl(rgf.emprestimos)} em empréstimos` : `Juros de empréstimos em ${ano}`}
        </h2>
        <p className="mut" style={{ fontSize: 17, lineHeight: '26px', maxWidth: '60ch' }}>
          {ativos.length} {ativos.length === 1 ? 'contrato ativo' : 'contratos ativos'}: {lista(ativos.map((c) => c.titulo))}
          {bancos.size === 1 ? `, com a ${[...bancos][0]}` : ''}. Os juros e as parcelas saem do orçamento da prefeitura todo mês.
        </p>
        <div className="folha-g">
          {rgf && (
            <div className="folha-n">
              <span className="l">Saldo devedor em {formatDate(rgf.referencia)}</span>
              <span className="v num">{brl(rgf.emprestimos)}</span>
              <span className="s">Relatório de Gestão Fiscal</span>
            </div>
          )}
          {rgf && pop && (
            <div className="folha-n">
              <span className="l">Saldo por habitante</span>
              <span className="v num">{formatPerCapita(Math.round(rgf.emprestimos / pop.pop))}</span>
              <span className="s">
                {formatInt(pop.pop)} habitantes (IBGE, {pop.ano})
              </span>
            </div>
          )}
          <div className="folha-n emp-juros">
            <span className="l">Juros pagos em {ano}{atual.mes_parcial ? `, até ${ate.slice(0, 5)}` : ''}</span>
            <span className="v num">{brl(juros)}</span>
            {anterior && anterior.juros.p > 0 && (
              <span className="s">
                Em {ano - 1}: {brl(anterior.juros.p)}
              </span>
            )}
          </div>
          {pop && (
            <div className="folha-n">
              <span className="l">Juros por habitante em {ano}</span>
              <span className="v num">{formatPerCapita(Math.round(juros / pop.pop))}</span>
              {anterior && anterior.juros.p > 0 && popAnt && (
                <span className="s">
                  Em {ano - 1}: {formatPerCapita(Math.round(anterior.juros.p / popAnt.pop))}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <p style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-.02em' }}>Juros pagos mês a mês</p>
          <p style={{ color: 'var(--ink-2)', margin: '4px 0 0', maxWidth: '70ch' }}>
            De cada R$ 100 pagos pela prefeitura em {ano}, <b className="num">{deCada100(juros)}</b> foram juros de empréstimo. Somando a
            amortização (a devolução do valor emprestado), foram <b className="num">{deCada100(servico)}</b>. Pelo mês do empenho.
          </p>
        </div>
        <Barras atual={doAno.juros_por_mes} anterior={anterior?.juros_por_mes ?? null} parcial={atual.mes_parcial} rotulo="Juros pagos" />
        <Fonte dimensao="elemento" antes={<span>Elemento «Juros sobre a dívida por contrato».</span>} />
      </div>

      {menores.length > 0 && (
        <div className="panel" style={{ marginTop: 12 }}>
          <p style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-.02em' }}>
            Em {ano}, os juros ({brl(juros)}) passaram o gasto inteiro de {menores.length} {menores.length === 1 ? 'área' : 'áreas'}
          </p>
          <p style={{ color: 'var(--ink-2)', margin: '4px 0 16px' }}>Pago por área (função de governo) de 01/01 a {ate}, o mesmo período dos juros.</p>
          <table className="tbl">
            <thead>
              <tr>
                <th>Área</th>
                <th className="r">Pago em {ano}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 600 }}>Juros de empréstimos</td>
                <td className="r num" style={{ fontWeight: 600 }}>{brl(juros)}</td>
              </tr>
              {menores.map(([nome, v]) => (
                <tr key={nome}>
                  <td>{nome}</td>
                  <td className="r num">{brl(v.p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Fonte dimensao="funcao" style={{ marginTop: 16 }} />
        </div>
      )}

      <div className="emp-g" style={{ marginTop: 12 }}>
        {contratos.map((c) => (
          <Contrato key={c.id} c={c} leis={leis} periodo={periodo} />
        ))}
      </div>

      <div className="panel" style={{ marginTop: 12 }}>
        {rgf && (
          <>
            <p style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-.02em' }}>Limite legal</p>
            <p style={{ color: 'var(--ink-2)', margin: '4px 0 0', maxWidth: '70ch' }}>
              Em {formatDate(rgf.referencia)}, a dívida consolidada da prefeitura (empréstimos, parcelamento do INSS e outras) era de{' '}
              <b className="num">{brl(rgf.dc)}</b>, {formatPct((rgf.dc / rgf.rcl_ajustada) * 100)} da receita corrente líquida ajustada (
              {brl(rgf.rcl_ajustada)}). O limite do Senado Federal é 120% ({brl(rgf.limite_dc)}). Descontado o dinheiro em caixa, a dívida
              consolidada líquida era de <b className="num">{brl(rgf.dcl)}</b> ({formatPct((rgf.dcl / rgf.rcl_ajustada) * 100)}).
            </p>
          </>
        )}
        {doAno.outras.p > 0 && (
          <p style={{ color: 'var(--ink-2)', margin: '12px 0 0', maxWidth: '70ch' }}>
            Além dos empréstimos, a prefeitura pagou <b className="num">{brl(doAno.outras.p)}</b> em {ano} de outras dívidas (parcelamento do
            INSS e precatórios), que não entram nos números acima.
          </p>
        )}
        <p style={{ fontWeight: 600, margin: '20px 0 8px' }}>Documentos oficiais</p>
        <ul className="emp-docs">
          {documentos.map((d) => (
            <li key={d.ged}>
              <LinkPortal href={ged(d.ged)}>{d.titulo}</LinkPortal>
            </li>
          ))}
          <li>
            <LinkPortal href={leis}>Leis que autorizaram os empréstimos</LinkPortal>
          </li>
        </ul>
        <p style={{ fontSize: 14, color: 'var(--ink-3)', marginTop: 16, maxWidth: '70ch' }}>
          Saldo devedor e limite legal são copiados dos relatórios oficiais acima, com a data de cada um; o site não recalcula saldo. Juros,
          amortização e dinheiro que entrou vêm dos empenhos e das receitas do portal, com o contrato tirado do histórico de cada empenho.
        </p>
      </div>
    </section>
  );
}
