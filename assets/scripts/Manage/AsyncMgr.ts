/* eslint-disable @typescript-eslint/no-explicit-any */
import { Asset, Tween, tween, Node, isValid, sp } from "cc";
import { resMgr } from "./ResMgr";

export class AsyncMgr {
  public async do<T = void>(job: any) {
    return await new Promise<T>((resolve, reject) => {
      try {
        return job(resolve, reject);
      } catch (e) {
        reject(e);
      }
    });
  }

  /**
   * 异步执行动作
   *
   * @example
   * await tween(tween(this.node).to(1,{}))
   */
  public async tween(tween: Tween<any>) {
    await this.do((resolve: any) => {
      tween
        .call(() => {
          resolve();
        })
        .start();
    });
  }

  /**
   * 同时等待多个异步操作
   *
   * @example
   * await asyncMgr.combine(asyncMgr.runAction(..), asyncMgr.runAction(..));
   */
  public async combine<T = any>(jobs: Array<Promise<T>>): Promise<T[]>;
  public async combine<T = any>(...jobs: Array<Promise<T>>): Promise<T[]>;
  public async combine<T = any>(jobs: Promise<T> | Array<Promise<T>>, ...otherJobs: Array<Promise<T>>): Promise<T[]> {
    if (Array.isArray(jobs)) {
      return await Promise.all(jobs);
    }
    return await Promise.all([jobs, ...otherJobs]);
  }

  /**
   * 同时等待多个异步操作，当其中一个返回或者出错时，立刻返回。在异步操作出错时，不会抛出异常。
   * 如需要处理异常情况，请用Promise.race()。
   *
   * @example
   * await asyncMgr.safeRace([asyncMgr.waitFor(node, 'next'), asyncMgr.delay(node, 10)]);
   */
  public async safeRace(promises: Array<PromiseLike<any>>) {
    try {
      await Promise.race(promises);
    } catch (e) {
      // noop
      console.log("debug safeRace error", e);
    }
  }

  /**
   * 根据路径加载资源
   * @param url 路径
   * @param option 额外设置 如SpriteFrame需要额外传type属性
   */
  public async loadRes<T extends Asset>(url: string, option: { type: typeof Asset }, bundleName?: string) {
    return await this.do<T>((resolve: (arg0: any) => void, reject: any) => {
      const onComplete = (asset: any) => {
        resolve(asset);
      };
      resMgr.loadRes<T>(url, option?.type, onComplete, bundleName, (err) => {
        reject(err);
      });
    });
  }

  public async delay(node: object, seconds: number) {
    this.verifyNode(node);
    await this.tween(tween(node).delay(seconds));
  }

  /**
   * 异步等待事件
   *
   * @example
   * await asyncMgr.waitFor(node, event);
   */
  public async waitFor<T = void>(target: any, eventName: string) {
    this.verifyNode(target);
    return await this.do<T>((resolve: (arg0: any) => void) => {
      target.once(eventName, (e: any) => {
        resolve(e);
      });
    });
  }

  /**
   * 异步播放spine
   * Note: 节点需要有Skeleton组件
   *
   * @example
   * await asyncMgr.playSpine(this.node, "foo");
   */
  public async playSpine(node: Node | sp.Skeleton, spineName: string, traceIndex = 0, loop = false) {
    this.verifyNode(node);

    const r = this.do((resolve: () => void, reject: () => any) => {
      let spineComponent: sp.Skeleton = null!;
      if (node instanceof Node) {
        spineComponent = node.getComponent<sp.Skeleton>(sp.Skeleton)!;
      } else if (node instanceof sp.Skeleton) {
        spineComponent = node;
      }
      if (!spineComponent) {
        console.error("not find spineComponent");
        return reject();
      }
      spineComponent.setAnimation(traceIndex, spineName, loop);
      let isResolved = false;
      spineComponent.setCompleteListener(() => {
        if (isResolved || spineComponent.animation !== spineName) {
          return;
        }
        isResolved = true;
        spineComponent.setCompleteListener(null);
        resolve();
      });
    });
    return r;
  }

  /**
   * 转发spine事件
   * Note: 节点需要有Skeleton组件
   *
   * @example
   * asyncMgr.registerSpineEvent(this.node);
   * await asyncMgr.waitFor(this.node,animationName);
   */
  public registerSpineEvent(node: Node | sp.Skeleton) {
    this.verifyNode(node);
    let spineComponent: sp.Skeleton = null;
    if (node instanceof Node) {
      spineComponent = node.getComponent<sp.Skeleton>(sp.Skeleton)!;
    } else if (node instanceof sp.Skeleton) {
      spineComponent = node;
    }
    if (!spineComponent) {
      console.error("not find spineComponent");
      debugger;
      return;
    }
    spineComponent.setEventListener((t, e: sp.spine.Event) => {
      spineComponent.node.emit(e.data.name);
    });
  }

  /**
   * 异步超时
   *
   * @example
   * await asyncMgr.timeout(3);
   */
  public async timeout(seconds: number) {
    await this.do((resolve: () => void) => {
      setTimeout(() => {
        resolve();
      }, seconds * 1000);
    });
  }

  private verifyNode(node: any) {
    if (!isValid(node)) {
      const msg = `INVALID node ${node}`;
      console.error(msg);
      throw new Error(msg);
    }
  }
}
export const asyncMgr = new AsyncMgr();
