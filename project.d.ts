// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare function setGlobal(name: string, param: any): any;

type NonFunctionPropNames<T> = {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  [K in keyof T]: T[K] extends Function ? never : K;
}[keyof T];
