import type { Metadata } from "next";
import Link from "next/link";
import base from "../page.module.css";
import styles from "../calculadora-itp/itp.module.css";
import tablas from "../matricula/matricula.module.css";
import MarcoPagina from "../components/MarcoPagina";
import Predictor from "./Predictor";
import {
  FECHA_ULTIMA_OFICIAL,
  FUENTE_DGT,
  LETRAS_USADAS,
  PRIMERA_DEL_ANIO,
  RITMO_DIARIO,
  SIGUIENTE_LETRA,
  estimarMatricula,
  fechaDeLlegada,
  nombreMes,
  rangoDe,
  ultimosMeses,
} from "../lib/matricula";
import { SITE_URL, metadatos } from "../lib/seo";

// Se vuelve a calcular cada hora para que "hoy" esté al día (no lee ninguna base de datos)
export const revalidate = 3600;

const fechaLarga = (d: Date) =>
  d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });

// El último dato de la DGT es el final de un día guardado como 23:59 UTC: en hora
// de Madrid ya sería el día siguiente, así que se escribe en UTC
const DIA_OFICIAL = FECHA_ULTIMA_OFICIAL.toLocaleDateString("es-ES", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const miles = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
const ritmo = miles.format(Math.round(RITMO_DIARIO / 100) * 100);

// Letra que se está asignando ahora, desde cuándo, y cuándo llegará la siguiente
const LETRA_ACTUAL = LETRAS_USADAS[LETRAS_USADAS.length - 1];
const DESDE_ACTUAL = rangoDe(LETRA_ACTUAL)?.desde;
const ANTERIOR = rangoDe(LETRAS_USADAS[LETRAS_USADAS.length - 2] ?? "");

function llegadaSiguiente() {
  const d = SIGUIENTE_LETRA ? fechaDeLlegada(SIGUIENTE_LETRA) : null;
  return d ? nombreMes({ anio: d.getUTCFullYear(), mes: d.getUTCMonth() }) : null;
}

export function generateMetadata(): Metadata {
  const hoy = estimarMatricula(new Date());
  const llegada = llegadaSiguiente();
  return metadatos({
    titulo: `Última matrícula de España hoy (${hoy?.slice(5) ?? ""}): datos DGT`,
    descripcion: `Hoy se asigna aproximadamente la ${hoy}: unas ${ritmo} matrículas al día.${
      llegada ? ` Al ritmo actual, la ${SIGUIENTE_LETRA} empezará hacia ${llegada}.` : ""
    } Primera matrícula de cada mes y qué matrícula le toca a tu coche.`,
    ruta: "/ultima-matricula",
  });
}

export default function UltimaMatricula() {
  const ahora = new Date();
  const hoy = estimarMatricula(ahora);
  const anioActual = PRIMERA_DEL_ANIO[PRIMERA_DEL_ANIO.length - 1];
  const llegada = llegadaSiguiente();
  const meses = ultimosMeses(12);

  const preguntas = [
    {
      p: "¿Cuál es la última matrícula de España hoy?",
      r: `Hoy, ${fechaLarga(ahora)}, se está asignando aproximadamente la ${hoy}. Es una estimación hecha con el último dato publicado por la DGT (${DIA_OFICIAL}) y el ritmo de matriculación de los últimos 3 meses, con un margen de unos días.`,
    },
    {
      p: "¿Cuántas matrículas se asignan al día en España?",
      r: `Unas ${ritmo} de media en los últimos 3 meses, contando turismos, motos, furgonetas y camiones.${
        meses[0]
          ? ` En ${nombreMes(meses[0].mes)} se asignaron unas ${miles.format(meses[0].asignadas)}.`
          : ""
      }`,
    },
    ...(llegada && SIGUIENTE_LETRA
      ? [
          {
            p: `¿Cuándo empezarán las matrículas con la letra ${SIGUIENTE_LETRA}?`,
            r: `Al ritmo actual, hacia ${llegada}, cuando se acabe la serie ${LETRA_ACTUAL}ZZ.${
              DESDE_ACTUAL ? ` La ${LETRA_ACTUAL} empezó en ${nombreMes(DESDE_ACTUAL)}` : ""
            }${
              ANTERIOR?.hasta
                ? `; la ${ANTERIOR.prefijo} duró de ${nombreMes(ANTERIOR.desde)} a ${nombreMes(ANTERIOR.hasta)}.`
                : "."
            }`,
          },
        ]
      : []),
    {
      p: "¿Por qué las matrículas no llevan vocales, ni Ñ ni Q?",
      r: "Las matrículas actuales usan solo 20 consonantes: B, C, D, F, G, H, J, K, L, M, N, P, R, S, T, V, W, X, Y y Z. Las vocales se dejaron fuera para que no se formaran palabras, y la Ñ y la Q para no confundirlas con la N y con la O o el 0.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url: `${SITE_URL}/ultima-matricula`,
    mainEntity: preguntas.map(({ p, r }) => ({
      "@type": "Question",
      name: p,
      acceptedAnswer: { "@type": "Answer", text: r },
    })),
  };

  return (
    <MarcoPagina>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className={base.hero}>
        <div className={base.cont}>
          <span className={base.chip}>
            <span className={base.punto} /> {fechaLarga(ahora)}
          </span>
          <h1 className={base.h1}>Última matrícula de España hoy</h1>
          <p className={base.sub}>
            Estimación de la matrícula que se está asignando ahora mismo, calculada a partir
            de los datos abiertos de la DGT.
          </p>

          <div className={styles.caja}>
            <div className={styles.resultado} style={{ marginTop: 0 }}>
              <p className={styles.resEt}>Matrícula aproximada de hoy</p>
              <p className={styles.resN}>{hoy}</p>
              <ul className={styles.detalle}>
                <li>
                  Se matriculan unos {ritmo} vehículos al día (media de los últimos 3 meses).
                </li>
                {llegada && (
                  <li>
                    Al ritmo actual, la serie {LETRA_ACTUAL} se acabará y empezará la {SIGUIENTE_LETRA} hacia{" "}
                    {llegada}.
                  </li>
                )}
                <li>
                  Último dato publicado por la DGT: {DIA_OFICIAL}, en sus{" "}
                  <a href={FUENTE_DGT} target="_blank" rel="noopener noreferrer" style={{ color: "#fff" }}>
                    microdatos de matriculaciones de la DGT
                  </a>
                  . Desde entonces es una estimación propia con un margen de unos días; la DGT no participa en este cálculo.
                </li>
                <li>
                  En {anioActual.anio} la serie empezó por la {anioActual.primera}.{" "}
                  <Link href={`/matricula/${hoy?.slice(5, 6).toLowerCase() ?? ""}`}>
                    Ver las fechas de todas las matrículas que empiezan por {hoy?.slice(5, 6)}
                  </Link>
                  .
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className={base.sec}>
        <div className={base.cont}>
          <span className={base.eyebrow}>Para un coche nuevo o una fecha concreta</span>
          <h2 className={base.secTit}>¿Qué matrícula le toca a mi coche?</h2>
          <p className={base.secSub}>
            Elige el día en que se matricula (o se matriculó) y te decimos la matrícula
            aproximada que le corresponde.
          </p>
          <Predictor />
          <p className={styles.nota} style={{ textAlign: "center" }}>
            ¿Tienes ya la matrícula y quieres saber su año y su etiqueta?{" "}
            <Link href="/matricula" className={base.notaLink}>
              Consúltalo aquí
            </Link>
            . Fechas aproximadas desde {nombreMes(PRIMERA_DEL_ANIO[0])}.
          </p>
        </div>
      </section>

      {meses.length > 0 && (
        <section className={base.sec}>
          <div className={base.cont}>
            <span className={base.eyebrow}>Últimos 12 meses</span>
            <h2 className={base.secTit}>Primera matrícula de cada mes</h2>
            <p className={base.secSub}>
              La primera combinación de letras que se asignó cada mes y cuántas matrículas se dieron, según los
              datos de la DGT. Cada combinación tiene 10.000 números, así que las cifras son aproximadas.
            </p>
            <div className={tablas.tablaCaja}>
              <table className={tablas.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Mes</th>
                    <th scope="col">Matrículas asignadas</th>
                    <th scope="col">Primeras letras</th>
                  </tr>
                </thead>
                <tbody>
                  {meses.map((m) => (
                    <tr key={`${m.mes.anio}-${m.mes.mes}`}>
                      <td>{nombreMes(m.mes)}</td>
                      <td>{miles.format(m.asignadas)}</td>
                      <td>{m.primera}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className={base.sec}>
        <div className={base.cont}>
          <span className={base.eyebrow}>Preguntas frecuentes</span>
          <h2 className={base.secTit}>Sobre las matrículas nuevas</h2>
          <div className={base.faq}>
            {preguntas.map((q) => (
              <details key={q.p} className={base.faqIt}>
                <summary className={base.faqP}>{q.p}</summary>
                <p className={base.faqR}>{q.r}</p>
              </details>
            ))}
          </div>
          <p className={styles.nota} style={{ textAlign: "center" }}>
            <Link href={`/matricula/${LETRA_ACTUAL.toLowerCase()}`} className={base.notaLink}>
              Fechas de todas las matrículas que empiezan por {LETRA_ACTUAL}
            </Link>{" "}
            ·{" "}
            <Link href="/matricula" className={base.notaLink}>
              De qué año es una matrícula
            </Link>
          </p>
        </div>
      </section>
    </MarcoPagina>
  );
}
