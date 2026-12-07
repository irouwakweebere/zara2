export const GMAIL_FORMAT_MESSAGE = "Enter a valid Gmail address ending in @gmail.com.";

const gmailAddressPattern = /^(?!.*\.\.)[a-z0-9](?:[a-z0-9.]{0,28}[a-z0-9])?(?:\+[a-z0-9._-]+)?@gmail\.com$/i;

export function isValidGmailAddress(value: string) {
  return gmailAddressPattern.test(value.trim());
}

export function updateGmailValidity(input: HTMLInputElement) {
  const value = input.value.trim();
  input.setCustomValidity(value && !isValidGmailAddress(value) ? GMAIL_FORMAT_MESSAGE : "");
}
