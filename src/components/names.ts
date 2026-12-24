// How a Student is named on screen: the name they chose in Postavke, or else
// the part of their email before the @.
export function studentName(email: string, chosen?: string | null): string {
  return chosen?.trim() || email.split("@")[0];
}
