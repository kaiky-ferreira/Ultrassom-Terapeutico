const SPECIAL_CHARACTERS = "!@#$%^&*()_+-=[]{};'\":|<>?,./`~";

export type PasswordCriterion = { label: string; met: boolean };

/** Requisitos de uma senha forte, usados no cadastro e na redefinição. */
export function getPasswordCriteria(password: string): PasswordCriterion[] {
  return [
    { label: "Pelo menos 10 caracteres", met: password.length >= 10 },
    { label: "Uma letra maiúscula", met: /[A-Z]/.test(password) },
    { label: "Uma letra minúscula", met: /[a-z]/.test(password) },
    { label: "Um número", met: /[0-9]/.test(password) },
    {
      label: "Um caractere especial",
      met: [...password].some((char) => SPECIAL_CHARACTERS.includes(char)),
    },
  ];
}

export const isStrongPassword = (password: string) =>
  getPasswordCriteria(password).every((criterion) => criterion.met);
