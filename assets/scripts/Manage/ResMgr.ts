import { Asset, assetManager } from "cc";

class ResMgr {
  public loadRes<T extends Asset>(
    url: string,
    type: typeof Asset,
    onComplete: (assets: T) => void,
    bundleName: string = "resources",
    onError?: (err: Error) => void,
  ) {
    if (!type) debugger;
    const bundle = assetManager.getBundle(bundleName);
    if (!bundle) {
      console.error("ResManager", `Bundle ${bundleName} not found!`);
      onError?.(new Error(`Bundle ${bundleName} not found!`));
      return;
    }
    const res = bundle.get(url, type) as T;
    if (res) {
      return onComplete(res);
    }

    bundle.load(url, type, (err, res: T) => {
      if (!err) {
        onComplete?.(res);
      } else {
        console.error("ResManager", err, url);
        onError?.(err);
      }
    });
  }
}

export const resMgr = new ResMgr();
