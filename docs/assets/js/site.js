/* uEmbed.js site: copy-to-clipboard buttons */
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy');
    if (!btn) return;
    const source = document.getElementById(btn.dataset.copy);
    if (!source || !navigator.clipboard) return;
    navigator.clipboard.writeText(source.textContent.trim()).then(() => {
        const label = btn.querySelector('span');
        btn.dataset.done = '';
        label.textContent = 'Copied';
        setTimeout(() => {
            delete btn.dataset.done;
            label.textContent = 'Copy';
        }, 1800);
    });
});
