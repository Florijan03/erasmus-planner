// How a Student is named on screen: the part of their email before the @.
export function displayName(email: string): string {
  return email.split("@")[0];
}
