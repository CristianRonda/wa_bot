/**
 * Normaliza un número de teléfono para almacenamiento y comparación
 * - Elimina el símbolo '+' si existe
 * - Elimina '@s.whatsapp.net' si existe
 * - Valida que solo contenga dígitos
 *
 * @param phone - Número de teléfono en cualquier formato
 * @returns Número normalizado (solo dígitos) o null si es inválido
 *
 * @example
 * normalizePhone('+593987868889') // '593987868889'
 * normalizePhone('593987868889@s.whatsapp.net') // '593987868889'
 * normalizePhone('593987868889') // '593987868889'
 * normalizePhone('invalid') // null
 */
export function normalizePhone(phone: string): string | null {
  if (!phone || typeof phone !== "string") {
    return null;
  }

  // Eliminar espacios, '+' y '@s.whatsapp.net'
  let normalized = phone
    .trim()
    .replace(/^\+/, "") // Eliminar '+' al inicio
    .replace(/@s\.whatsapp\.net$/, ""); // Eliminar '@s.whatsapp.net' al final

  // Validar que solo contenga dígitos
  if (!/^\d+$/.test(normalized)) {
    return null;
  }

  // Validar longitud mínima (al menos 10 dígitos para números internacionales)
  if (normalized.length < 10) {
    return null;
  }

  return normalized;
}

/**
 * Valida si un número de teléfono es válido
 * @param phone - Número de teléfono a validar
 * @returns true si es válido, false en caso contrario
 */
export function isValidPhone(phone: string): boolean {
  return normalizePhone(phone) !== null;
}

/**
 * Extrae el número de teléfono de un JID de WhatsApp
 * @param jid - JID de WhatsApp (ej: '593987868889@s.whatsapp.net')
 * @returns Número normalizado
 */
export function extractPhoneFromJID(jid: string): string | null {
  return normalizePhone(jid);
}
