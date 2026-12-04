export function overall(services) {
  if (services.every(s => s.up)) return 'operational';
  if (services.some(s => s.up)) return 'degraded';
  return 'outage';
}
