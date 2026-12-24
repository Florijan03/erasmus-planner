import { BACK_HOME, Topbar } from "@/components/Topbar";
import type { Student } from "@/lib/auth";
import type { MyPlan } from "@/lib/my-plan";
import type { Report } from "@/lib/report";
import { sharingLabel } from "@/lib/report";
import { formatDate, formatMoney, formatMonth } from "@/plan";
import { PrintButton } from "./PrintButton";
import styles from "./export.module.css";

// The whole plan as a clean report to save as a PDF or open in Excel, for
// parents, a bank or a scholarship office.
export function ExportScreen({ student, mine, report }: { student: Student; mine: MyPlan; report: Report }) {
  const { stay } = mine;
  const months = report.months.map((m) => ({
    ...m,
    rows: report.rows.filter((r) => r.month === m.month),
  }));

  return (
    <>
      <div className={styles.screenOnly}>
        <Topbar student={student} back={BACK_HOME} />
        <h1 className="title page-title">Izvoz plana</h1>
        <p className={styles.intro}>Pošalji plan roditeljima, banci ili uredu za stipendije.</p>
        <div className={styles.actions}>
          <PrintButton />
          <a href="/izvoz/excel" className={styles.excel} download>
            Preuzmi za Excel
          </a>
        </div>
        <p className={styles.hint}>
          PDF: u prozoru za ispis odaberi „Spremi kao PDF” (na iPhoneu: Podijeli → Spremi u Datoteke).
        </p>
        <h2 className={styles.previewTitle}>Pregled</h2>
      </div>

      <article className={styles.report}>
        <header>
          <h1>Plan troškova · {stay.city}</h1>
          <p>
            {student.name} · Erasmus boravak {formatDate(stay.arrivesOn)} – {formatDate(stay.departsOn)}
          </p>
        </header>

        <dl className={styles.totals}>
          <div>
            <dt>Ukupno za boravak</dt>
            <dd className="num">{formatMoney(report.total)}</dd>
          </div>
          <div>
            <dt>Prosječno na mjesec</dt>
            <dd className="num">{formatMoney(report.averagePerMonth)}</dd>
          </div>
          <div>
            <dt>Broj mjeseci</dt>
            <dd className="num">{report.months.length}</dd>
          </div>
        </dl>

        <section>
          <h2>Po mjesecima</h2>
          <table>
            <tbody>
              {report.months.map((m) => (
                <tr key={m.month}>
                  <th scope="row">{m.label}</th>
                  <td className="num">{formatMoney(m.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>Po kategorijama</h2>
          <table>
            <tbody>
              {report.byCategory.map((c) => (
                <tr key={c.name}>
                  <th scope="row">{c.name}</th>
                  <td className="num">{formatMoney(c.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>Svi troškovi</h2>
          {months.map((m) => (
            <table key={m.month} className={styles.detail}>
              <caption>
                {formatMonth(m.month)} <span className="num">{formatMoney(m.total)}</span>
              </caption>
              <tbody>
                {m.rows.map((r, i) => (
                  <tr key={i}>
                    <th scope="row">
                      {r.name}
                      <small>
                        {r.tripName ? `${r.tripName} · ` : ""}
                        {r.categoryName} · {sharingLabel(r.sharing)}
                      </small>
                    </th>
                    <td className="num">{formatMoney(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </section>

        <footer>Izrađeno u aplikaciji Erasmus planer · iznosi su moj dio, u eurima</footer>
      </article>
    </>
  );
}
