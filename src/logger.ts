const startTime = performance.now();

/**
 * Registra un mensaje en la consola con el tiempo transcurrido desde el inicio del programa.
 * @param message El mensaje a mostrar.
 * @param module (Opcional) El nombre del módulo que genera el log.
 */
export function logWithTime(message: string, module?: string) {
  const elapsed = ((performance.now() - startTime) / 1000).toFixed(3);
  const prefix = module ? `[${elapsed}s][${module}]` : `[${elapsed}s]`;
  console.log(`${prefix} ${message}`);
}
