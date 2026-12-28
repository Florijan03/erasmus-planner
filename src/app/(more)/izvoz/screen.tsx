import { BACK_MORE, Topbar } from "@/components/Topbar";
import { dictionary } from "@/i18n/dictionary";
import { I18nProvider } from "@/i18n/I18n";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import type { Report } from "@/lib/report";
import { formatDate, formatMoney, formatMonth } from "@/plan";
import { PrintButton } from "./PrintButton";
import styles from "./export.module.css";

// The whole plan as a clean report to save as a PDF or open in Excel, for
// parents, a bank or a scholarship office.
export function ExportScreen({ student, mine, report }: { student: Student; mine: MyPlan; report: Report }) {
  const { stay } = mine;
  const lang = student.language;
  const t = dictionary(lang).exportPlan;
  const months = report.months.map((m) => ({
    ...m,
    rows: report.rows.filter((r) => r.month === m.month),
  }));

  return (
    <I18nProvider lang={lang}>
      <div className={styles.screenOnly}>
        <Topbar student={student} back={BACK_MORE} />
        <h1 className="title page-title">{t.title}</h1>
        <p className={styles.intro}>{t.intro}</p>
        <div className={styles.actions}>
          <PrintButton />
          <a href="/izvoz/excel" className={styles.excel} download>
            {t.excel}
          </a>
        </div>
        <p className={styles.hint}>{t.pdfHint}</p>
        <h2 className={styles.previewTitle}>{t.preview}</h2>
      </div>

      <article className={styles.report} lang={lang}>
        <header>
          <h1>{t.heading(stay.city)}</h1>
          <p>{t.byline(student.name, formatDate(stay.arrivesOn, lang), formatDate(stay.departsOn, lang))}</p>
        </header>

        <dl className={styles.totals}>
          <div>
            <dt>{t.total}</dt>
            <dd className="num">{formatMoney(report.total, lang)}</dd>
          </div>
          <div>
            <dt>{t.average}</dt>
            <dd className="num">{formatMoney(report.averagePerMonth, lang)}</dd>
          </div>
          <div>
            <dt>{t.months}</dt>
            <dd className="num">{report.months.length}</dd>
          </div>
        </dl>

        <section>
          <h2>{t.byMonth}</h2>
          <table>
            <tbody>
              {report.months.map((m) => (
                <tr key={m.month}>
                  <th scope="row">{m.label}</th>
                  <td className="num">{formatMoney(m.total, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>{t.byCategory}</h2>
          <table>
            <tbody>
              {report.byCategory.map((c) => (
                <tr key={c.name}>
                  <th scope="row">{c.name}</th>
                  <td className="num">{formatMoney(c.total, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>{t.allCosts}</h2>
          {months.map((m) => (
            <table key={m.month} className={styles.detail}>
              <caption>
                {formatMonth(m.month, lang)} <span className="num">{formatMoney(m.total, lang)}</span>
              </caption>
              <tbody>
                {m.rows.map((r, i) => (
                  <tr key={i}>
                    <th scope="row">
                      {r.name}
                      <small>
                        {r.tripName ? `${r.tripName} · ` : ""}
                        {r.categoryName} · {t.sharing[r.sharing]}
                      </small>
                    </th>
                    <td className="num">{formatMoney(r.amount, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </section>

        <footer>{t.footer}</footer>
      </article>
    </I18nProvider>
  );
}
