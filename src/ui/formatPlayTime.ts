/** Tempo jogado, recebido em segundos, para exibição (REQ-317). */
export function formatPlayTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  if (minutes === 0) return 'menos de 1 min'
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}
