// The Plan module: the domain rules of the app, with no I/O.
// Everything outside (database, screens) talks to it only through this file.
export { MAX_AMOUNT, parseAmount } from "./amount";
export { kindTranslations, placeWords, withoutCaseEnding } from "./searchWords";
export { DEFAULT_TIME_ZONE, timeZoneFor, todayIn } from "./timeZones";
export { isLanguage, LANGUAGES, type Language } from "./language";
export {
  binCategory,
  binContents,
  canBinCost,
  canBinTrip,
  canPurge,
  restoreCheck,
  type BinContents,
  type CategoryDeletion,
  type BinItem,
  type RestoreCheck,
} from "./bin";
export {
  canDeleteCategory,
  canRenameCategory,
  canSeeCategory,
  restoredCategoryId,
  visibleCategories,
  type Category,
  type Viewer,
} from "./categories";
export { formatMoney, formatWholeEuros, type Cents } from "./money";
export {
  describeRecurrence,
  formatDate,
  formatMonth,
  monthName,
  monthShortName,
  stayMonths,
  type IsoDate,
  type MonthKey,
} from "./months";
export {
  canDeleteCost,
  canEditCost,
  canSeeCost,
  categoryUsage,
  costDetails,
  exportRows,
  filterCostLines,
  isPaid,
  monthToTick,
  paymentMonth,
  liveTrips,
  monthView,
  nameUnnamedCosts,
  overview,
  participantsOf,
  type CostDetails,
  type CostFilter,
  type ExportRow,
  type Cost,
  type CostLine,
  type MonthView,
  type Payment,
  type Overview,
  type Recurrence,
  type StayPlan,
  type TripView,
  tripView,
} from "./overview";
export {
  canPlaceInCategory,
  checkSplit,
  fillRemainingShares,
  redistributeAmounts,
  shareAmounts,
  type Split,
  type SplitMode,
  type SplitProblem,
} from "./shares";
export {
  canDeleteTrip,
  canEditTrip,
  checkTripDates,
  type DatedTrip,
  formatTripDates,
  isDated,
  type Trip,
  type TripDateProblem,
  needsPlace,
  tripNights,
  tripsForNewCost,
} from "./trips";
export { changeTripParticipants, type ParticipantChange } from "./trip-changes";
export {
  addMonths,
  calendarMonth,
  freeWeekends,
  pickRange,
  type CalendarDay,
  type CalendarWeek,
  type DateRange,
  type TripBar,
  overlappingTrips,
  tripsOnDay,
} from "./calendar";
export {
  linkHost,
  nextPlanStatus,
  normaliseLink,
  BOOKING,
  PLAN_KINDS,
  planGroups,
  planKindCategory,
  type PlanGroup,
  type PlanItem,
  type PlanKind,
  type PlanPlace,
  type PlanStatus,
} from "./tripPlan";
export { dayLabel, itemsOutside, MAX_PLAN_DAYS, planDay, tripDayCount, tripDays, type PlanDay } from "./planDays";
export { distanceKm, nearFirst, placeLabel, placesFromNominatim, spotsFromPhoton, tripsNear, type Place, type Spot } from "./places";
