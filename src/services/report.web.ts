export async function shareReport(html: string, _day: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank');
}
