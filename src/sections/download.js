const isWindows = () => /Windows/i.test(navigator.userAgentData?.platform ?? navigator.userAgent);

// On other systems the installer is of no use, so there the main action is to take the link to a Windows PC.
export function setUpDownload() {
  if (isWindows()) return;
  document.documentElement.classList.add('not-windows');
  const address = document.querySelector('link[rel="canonical"]').href;
  const answer = document.querySelector('.other__answer');

  for (const button of document.querySelectorAll('.copy-link')) {
    button.addEventListener('click', async () => {
      const word = button.querySelector('span') ?? button;
      try {
        await navigator.clipboard.writeText(address);
        answer.textContent = answer.dataset.copied;
        word.textContent = answer.dataset.copied;
        setTimeout(() => { word.textContent = button.dataset.label; }, 2500);
      } catch {
        answer.textContent = `${answer.dataset.notCopied} ${address}`;
        answer.scrollIntoView({ block: 'center' });
      }
    });
  }
}
