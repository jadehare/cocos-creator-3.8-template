// eslint-disable-next-line @typescript-eslint/no-explicit-any
window.setGlobal = (name: string, param: any) => {
  window[name] = param;
};
