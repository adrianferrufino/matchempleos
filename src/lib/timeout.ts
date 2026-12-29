/** Falla si algo tarda demasiado, en lugar de esperar para siempre. */
export function withTimeout<T>(work: PromiseLike<T>, seconds: number) {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('El servidor no respondió a tiempo')), seconds * 1000);
  });
  return Promise.race([work, timeout]);
}
