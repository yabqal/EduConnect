export const isValidEmail = (value: string) => {
  if (!value) return false;
  return /\S+@\S+\.\S+/.test(value);
};

export const isValidPassword = (value: string) => {
  if (!value) return false;
  // Minimum 8 chars, at least one number, one uppercase letter, and one lowercase letter
  return value.length >= 8 && /[0-9]/.test(value) && /[A-Z]/.test(value) && /[a-z]/.test(value);
};

export const isValidName = (value: string) => {
  if (!value) return false;
  return value.trim().length >= 2;
};

export const isValidPhone = (value: string) => {
  if (!value) return false;
  // allow digits, spaces, +, -, parentheses
  return /^[0-9+()\-\s]{7,20}$/.test(value.trim());
};

export const passwordFeedback = (value: string) => {
  const errors: string[] = [];
  if (value.length < 8) errors.push("minimum 8 characters");
  if (!/[0-9]/.test(value)) errors.push("include a number");
  if (!/[A-Z]/.test(value)) errors.push("include an uppercase letter");
  return errors;
};
