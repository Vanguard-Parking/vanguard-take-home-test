export const SessionValidationStatus = {
  VALID: 'VALID',
  INVALID: 'INVALID',
  NOT_CHECKED: 'NOT_CHECKED',
} as const;

export type SessionValidationStatus = (typeof SessionValidationStatus)[keyof typeof SessionValidationStatus];

export const getEnumValues = <T extends Record<string, string>>(enumObj: T): T[keyof T][] => {
  return Object.values(enumObj) as T[keyof T][];
};
