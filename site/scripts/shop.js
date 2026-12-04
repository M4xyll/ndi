(() => {
  const cleanButton = document.getElementById('clean-mode');
  const fontButton = document.getElementById('font-size');
  const products = [...document.querySelectorAll('.product')];
  let activeProduct = null;

  function toggleMode(button, className) {
    const active = document.body.classList.toggle(className);
    button.setAttribute('aria-pressed', String(active));
  }
  cleanButton.addEventListener('click', () => toggleMode(cleanButton, 'clean-mode'));
  fontButton.addEventListener('click', () => toggleMode(fontButton, 'large-text'));

  function productId(product) {
    return product.querySelector('h2').id;
  }

  function openProduct(product, updateHistory = true) {
    if (!product) return;
    activeProduct = product;
    products.forEach(item => item.classList.toggle('is-active', item === product));
    document.body.classList.add('product-view');
    const closeButton = product.querySelector('.product-close');
    closeButton.hidden = false;
    document.title = `${product.querySelector('h2').textContent} — Boutique du musée`;
    if (updateHistory) history.pushState({ product: productId(product) }, '', `#${productId(product)}`);
    window.scrollTo({ top: 0, behavior: 'auto' });
    closeButton.focus();
  }

  function closeProduct(updateHistory = true) {
    if (!activeProduct) return;
    const opener = activeProduct.querySelector('.product-open');
    activeProduct.querySelector('.product-close').hidden = true;
    activeProduct.classList.remove('is-active');
    activeProduct = null;
    document.body.classList.remove('product-view');
    document.title = 'Boutique sportive du musée';
    if (updateHistory) history.pushState({}, '', location.pathname);
    opener.focus();
  }

  products.forEach(product => {
    product.querySelector('.product-open').addEventListener('click', () => openProduct(product));
    product.querySelector('.product-close').addEventListener('click', () => closeProduct());
  });

  window.addEventListener('popstate', () => {
    const id = location.hash.slice(1);
    const product = id ? document.getElementById(id)?.closest('.product') : null;
    if (product) openProduct(product, false);
    else closeProduct(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeProduct) closeProduct();
  });

  const initialId = location.hash.slice(1);
  if (initialId) openProduct(document.getElementById(initialId)?.closest('.product'), false);

  document.getElementById('sock-size').addEventListener('submit', event => {
    event.preventDefault();
    const length = document.getElementById('foot-length').valueAsNumber;
    const output = event.currentTarget.querySelector('output');
    if (length <= 20) output.textContent = 'Taille conseillée : 26–31';
    else if (length >= 22) output.textContent = 'Taille conseillée : 35–41';
    else output.textContent = 'Entre deux gammes : essayage recommandé en magasin.';
  });

  document.getElementById('bike-size').addEventListener('submit', event => {
    event.preventDefault();
    const height = document.getElementById('rider-height').valueAsNumber;
    const size = height < 158 ? 'XS' : height < 168 ? 'S' : height < 178 ? 'M' : height < 188 ? 'L' : 'XL';
    event.currentTarget.querySelector('output').textContent = `Cadre conseillé : ${size} · à confirmer selon votre entrejambe.`;
  });
})();
