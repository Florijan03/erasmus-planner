// The Plan module: the domain rules of the app, with no I/O.
// Everything outside (database, screens) talks to it only through this file.
export { formatMoney, formatWholeEuros, type Cents } from "./money";
