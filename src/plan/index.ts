// The Plan module: the domain rules of the app, with no I/O.
// Everything outside (database, screens) talks to it only through this file.
export { parseAmount } from "./amount";
export { formatMoney, formatWholeEuros, type Cents } from "./money";
export {
  formatDate,
  formatMonth,
  monthName,
  stayMonths,
  type IsoDate,
  type MonthKey,
} from "./months";
export {
  overview,
  type Cost,
  type CostLine,
  type Overview,
  type Recurrence,
  type StayPlan,
} from "./overview";
