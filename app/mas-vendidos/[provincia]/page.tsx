import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import base from "../../page.module.css";
import styles from "../../components/Ventas.module.css";
import MarcoPagina from "../../components/MarcoPagina";
import TablaRanking from "../../components/TablaRanking";
import { Barras } from "../../components/GraficasVentas";
import FuenteDgt from "../../components/FuenteDgt";
import { listarModelos, urlFicha } from "../../lib/fichas";
import { SITE_URL, metadatos } from "../../lib/seo";
import {
  COMBUSTIBLE_ESPANA,
  HASTA,
  LISTA_PROVINCIAS,
  PERIODO,
  RANKING,
  TOTAL,
  distintivosProvincia,
  fichasPorClave,
  modelo,
  pct,
  provinciaPorSlug,
  repartoCombustible,
  unidades,
} from "../../lib/ventas";

type Props = { params: Promise<{ provincia: string }> };

// Lee las fichas de Redis para enlazar los modelos que la tienen
export const dynamic = "force-dynamic";

const anio = HASTA.slice(-4);

// 3.8 -> "3,8"
const veces = (v: number) => (Math.round(v * 10) / 10).toLocaleString("es-ES");
const nombreDe = (clave: string) => modelo(clave)?.nombre ?? clave;

async function datos(params: Props["params"]) {
  const p = provinciaPorSlug((await params).provincia);
  if (!p || !p.ranking.length) notFound();
  return p;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await datos(params);
  const primero = modelo(p.ranking[0][0])?.nombre;
  return metadatos({
    titulo: `Coches más vendidos en ${p.nombre} ${anio}: matriculaciones DGT`,
    descripcion: `Ranking de los coches nuevos más vendidos en ${p.nombre} ${PERIODO}, elaborado con los datos abiertos de matriculaciones de la DGT. El nº 1 es el ${primero}. Además, qué porcentaje son híbridos, eléctricos o diésel.`,
    ruta: `/mas-vendidos/${p.slug}`,
  });
}

export default async function MasVendidosProvincia({ params }: Props) {
  const p = await datos(params);
  const fichas = fichasPorClave((await listarModelos()).map((m) => m.slug));
  const electrificados = (c: Record<string, number>) => (c.electrico ?? 0) + (c.enchufable ?? 0) + (c.hibrido ?? 0);
  const primero = modelo(p.ranking[0][0]);
  const distintivos = distintivosProvincia(p);
  const maxVeces = distintivos[0]?.veces ?? 1;

  // Texto propio de cada provincia, sacado de sus datos: es lo que la distingue
  // de las otras 51 páginas, que si no solo cambiarían el nombre y la tabla
  const nacional = RANKING[0];
  const puestoNacional = p.ranking.findIndex(([c]) => c === nacional) + 1;
  const frenteAEspana =
    p.ranking[0][0] === nacional
      ? "Coincide con el más vendido del conjunto de España."
      : `En el conjunto de España gana el ${nombreDe(nacional)}, que aquí ${
          puestoNacional ? `es el ${puestoNacional}º` : "no está entre los 20 más vendidos"
        }.`;
  const siguientes = p.ranking
    .slice(1, 3)
    .map(([c, n]) => `el ${nombreDe(c)} (${unidades(n)})`)
    .join(" y ");

  const preguntas = [
    {
      p: `¿Cuál es el coche más vendido en ${p.nombre}?`,
      r: `El ${primero?.nombre}, con ${unidades(p.ranking[0][1])} unidades nuevas matriculadas ${PERIODO}, según los datos abiertos de la DGT.${
        siguientes ? ` Le siguen ${siguientes}.` : ""
      } ${frenteAEspana}`,
    },
    {
      p: `¿Cuántos coches se matriculan al año en ${p.nombre}?`,
      r: `${unidades(p.total)} turismos en los últimos 12 meses (${PERIODO}), contando los nuevos y los usados importados que se matriculan por primera vez en España.`,
    },
    {
      p: `¿Cuántos coches híbridos y eléctricos se venden en ${p.nombre}?`,
      r: `El ${pct(electrificados(p.combustible), p.total)} de los turismos matriculados son híbridos, híbridos enchufables o eléctricos, frente al ${pct(
        electrificados(COMBUSTIBLE_ESPANA),
        TOTAL
      )} de toda España. Los diésel son el ${pct(p.combustible.diesel ?? 0, p.total)} (España: ${pct(
        COMBUSTIBLE_ESPANA.diesel ?? 0,
        TOTAL
      )}).`,
    },
    ...(distintivos[0]
      ? [
          {
            p: `¿Qué coche se vende más en ${p.nombre} que en el resto de España?`,
            r: `El ${nombreDe(distintivos[0].clave)}: aquí es el ${distintivos[0].puesto}º más vendido y en España el ${
              distintivos[0].puestoEspana
            }º. En proporción a los coches que se matriculan, pesa ${veces(
              distintivos[0].veces
            )} veces más que en el conjunto del país.`,
          },
        ]
      : []),
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Más vendidos", item: `${SITE_URL}/mas-vendidos` },
        { "@type": "ListItem", position: 2, name: p.nombre, item: `${SITE_URL}/mas-vendidos/${p.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: preguntas.map(({ p: pregunta, r }) => ({
        "@type": "Question",
        name: pregunta,
        acceptedAnswer: { "@type": "Answer", text: r },
      })),
    },
  ];

  return (
    <MarcoPagina>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <section className={base.hero}>
        <div className={base.cont}>
          <span className={base.chip}>
            <span className={base.punto} /> Con datos abiertos de la DGT
          </span>
          <h1 className={base.h1}>Coches más vendidos en {p.nombre}</h1>
          <p className={base.sub}>
            Turismos nuevos matriculados en {p.nombre} {PERIODO}. El más vendido es el {primero?.nombre}.{" "}
            {frenteAEspana}
          </p>
        </div>
      </section>

      <section className={base.sec} style={{ paddingTop: 0 }}>
        <div className={base.cont}>
          <div className={styles.cifras}>
            <div className={styles.cifra}>
              <p className={styles.cifraN}>{unidades(p.total)}</p>
              <p className={styles.cifraEt}>turismos matriculados en 12 meses</p>
            </div>
            <div className={styles.cifra}>
              <p className={styles.cifraN}>{pct(electrificados(p.combustible), p.total)}</p>
              <p className={styles.cifraEt}>
                híbridos o eléctricos (España: {pct(electrificados(COMBUSTIBLE_ESPANA), TOTAL)})
              </p>
            </div>
            <div className={styles.cifra}>
              <p className={styles.cifraN}>{pct(p.combustible.diesel ?? 0, p.total)}</p>
              <p className={styles.cifraEt}>diésel (España: {pct(COMBUSTIBLE_ESPANA.diesel ?? 0, TOTAL)})</p>
            </div>
          </div>

          <div className={styles.dos}>
            <div>
              <h2 className={styles.h2}>Ranking en {p.nombre}</h2>
              <p className={styles.intro}>Coches nuevos según el domicilio del vehículo.</p>
              <TablaRanking filas={p.ranking} fichas={fichas} columna="Unidades" />
            </div>
            <div>
              <h2 className={styles.h2}>Por combustible</h2>
              <p className={styles.intro}>Todos los turismos matriculados en la provincia.</p>
              <Barras filas={repartoCombustible(p.combustible)} total={p.total} />
            </div>
          </div>

          {distintivos.length > 0 && (
            <div className={styles.bloque}>
              <h2 className={styles.h2}>Lo que se vende más en {p.nombre} que en el resto de España</h2>
              <p className={styles.intro}>
                Modelos que pesan bastante más aquí que en el conjunto del país, en proporción a los turismos
                matriculados en cada sitio.
              </p>
              <ul className={styles.barras}>
                {distintivos.map((d) => {
                  const ficha = fichas.get(d.clave);
                  const nombre = nombreDe(d.clave);
                  return (
                    <li key={d.clave} className={styles.barra}>
                      <span>
                        {ficha ? <Link href={urlFicha(ficha)}>{nombre}</Link> : nombre}{" "}
                        <span className={styles.provinciasPuesto}>
                          · aquí el {d.puesto}º, en España el {d.puestoEspana}º
                        </span>
                      </span>
                      <span className={styles.barraV}>{veces(d.veces)} veces más</span>
                      <span className={styles.pista}>
                        <span style={{ width: `${(d.veces / maxVeces) * 100}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className={styles.bloque}>
            <h2 className={styles.h2}>Preguntas frecuentes</h2>
            <div className={base.faq} style={{ margin: 0 }}>
              {preguntas.map((q) => (
                <details key={q.p} className={base.faqIt}>
                  <summary className={base.faqP}>{q.p}</summary>
                  <p className={base.faqR}>{q.r}</p>
                </details>
              ))}
            </div>
          </div>

          <div className={styles.bloque}>
            <h2 className={styles.h2}>Otras provincias</h2>
            <ul className={styles.provincias}>
              <li>
                <Link href="/mas-vendidos">Toda España</Link>
              </li>
              {LISTA_PROVINCIAS.filter((x) => x.codigo !== p.codigo).map((x) => (
                <li key={x.codigo}>
                  <Link href={`/mas-vendidos/${x.slug}`}>{x.nombre}</Link>
                </li>
              ))}
            </ul>
          </div>

          <p className={styles.fuente}>
            Los coches de empresas de alquiler y renting cuentan en la provincia donde están domiciliados, por eso
            Madrid suele salir muy alta. <FuenteDgt datos="ventas" />{" "}
            <Link href="/metodologia">Cómo elaboramos estos datos</Link>.
          </p>
        </div>
      </section>
    </MarcoPagina>
  );
}
