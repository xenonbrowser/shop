export function sizeChoice(root, key) {
  return [...root.querySelectorAll('.options input')].find((input) => input.value === key);
}
export function setSize(main, input) {
  if (!input || input.disabled) return;
  main.querySelector('.size-note').textContent = '';
  input.checked = true;
  main.querySelector('.amount').textContent = input.dataset.price;
}
