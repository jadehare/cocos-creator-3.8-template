/* eslint-disable @typescript-eslint/no-explicit-any */
class EventMgr {
  private _callbackMaps: Map<string, EventCallBack[]>;
  private _sendBuffer: EventData[];
  private _eventsMap: Map<any, number>;

  public constructor() {
    this._callbackMaps = new Map();
    this._sendBuffer = [];
    this._eventsMap = new Map();
  }

  /**
   * 注册事件监听
   *
   * @param   type
   * @param   callback
   * @param   thisObj
   *
   * @param   priority               权重。数值越大，优先级越高。默认为0
   * @param   once                   只执行一次派发接收
   *
   */
  public addEventListener<T = unknown>(
    type: string,
    callback: (data: EventData<T>) => void,
    targetsObj: unknown = null,
    priority = 0,
    once = false,
  ): void {
    const thisObj = targetsObj || this;

    if (callback && thisObj) {
      const data: EventCallBack = new EventCallBack(callback, thisObj);
      data.type = type;
      data.index = priority;
      data.once = once;
      const callbacks: EventCallBack[] = this._callbackMaps.get(type)!;
      if (callbacks) {
        // 检查是否存在相同的
        let hasSame = false;
        for (let i: number = callbacks.length - 1; i >= 0; i--) {
          const theCB: EventCallBack = callbacks[i];
          if (theCB.thisObj === thisObj && theCB.callback === callback) {
            theCB.once = once;
            theCB.index = priority;
            hasSame = true;
            break;
          }
        }
        if (!hasSame) {
          callbacks.push(data);
          callbacks.sort(this.sortPriority.bind(this));
          this._eventsMap.set(thisObj, (this._eventsMap.get(thisObj) || 0) + 1);
        }
      } else {
        this._callbackMaps.set(type, [data]);
        this._eventsMap.set(thisObj, (this._eventsMap.get(thisObj) || 0) + 1);
      }
    }
  }

  public addEventListenerOnce(type: string, callback: (data: EventData) => void, thisObj: any, priority = 0) {
    this.addEventListener(type, callback, thisObj, priority, true);
  }

  /**
   * 根据权重排序
   *
   * @param a
   * @param b
   */
  private sortPriority(a: EventCallBack, b: EventCallBack): number {
    return b.index - a.index;
  }

  /**
   * 检查是否存在事件监听
   *
   * @param type
   * @param callback
   * @param thisObj
   */
  public hasEventListener(type: string, callback: (evt: EventData) => void, thisObj: any = this): boolean {
    const callbacks = this._callbackMaps.get(type);
    if (!callbacks || !callback) {
      return false;
    }
    for (let i = 0, iLen: number = callbacks.length; i < iLen; i++) {
      const data: EventCallBack = callbacks[i];
      if (data.callback === callback && data.thisObj === thisObj) {
        return true;
      }
    }
    return false;
  }

  /**
   * 移除事件监听
   *
   *
   */
  public removeEventListener(type: string, callback: (evt: EventData) => void, thisObj: any): void {
    const callbacks: EventCallBack[] = this._callbackMaps.get(type)!;
    if (callbacks && this._eventsMap.has(thisObj)) {
      for (let i = 0, iLen: number = callbacks.length; i < iLen; i++) {
        const data: EventCallBack = callbacks[i];
        if (data.callback === callback && data.thisObj === thisObj) {
          callbacks.splice(i, 1);
          iLen--;
          i--;
          const next = this._eventsMap.get(thisObj)! - 1;
          if (next > 0) {
            this._eventsMap.set(thisObj, next);
          } else {
            this._eventsMap.delete(thisObj);
            break;
          }
        }
      }
      if (callbacks.length === 0) {
        this._callbackMaps.delete(type);
      }
    }
  }

  /**
   * 发送消息
   *
   * @param event         需要派发的事件
   */
  private dispatchEvent(event: EventData): void {
    event.target = this;
    this._sendBuffer.push(event);
    while (this._sendBuffer.length > 0) {
      event = this._sendBuffer.shift()!;
      const dataList: EventCallBack[] = this._callbackMaps.get(event.type)!;
      if (dataList) {
        const copyList: EventCallBack[] = dataList.concat();
        for (let i = 0, iLen: number = copyList.length; i < iLen; i++) {
          const data: EventCallBack = copyList[i];
          if (!dataList.includes(data)) continue;
          data.callback.call(data.thisObj, event);
          if (data.once) this.removeEventListener(event.type, data.callback, data.thisObj);
          // 如果有设置停止派发
          if (event.isStopedPropagation) {
            break;
          }
        }
      } else {
        // console.log("事件ID:" + event.type + "无监听回调");
      }
    }
  }

  /**
   * 移除一个对象上的所有监听事件
   * @param thisObj 需要移除事件的对象
   */
  public clearListener(thisObj: any) {
    this._callbackMaps.forEach((callbacks, key) => {
      if (this._eventsMap.has(thisObj)) {
        for (let i = 0; i < callbacks.length; i++) {
          if (!callbacks[i].thisObj || callbacks[i].thisObj === thisObj) {
            callbacks.splice(i, 1);
            i--;
            const next = this._eventsMap.get(thisObj)! - 1;
            if (next > 0) {
              this._eventsMap.set(thisObj, next);
            } else {
              this._eventsMap.delete(thisObj);
              break;
            }
          }
        }
        if (callbacks.length === 0) {
          this._callbackMaps.delete(key);
        }
      }
    });
  }

  /**
   * 派发事件。自动生成EventData对象。
   *
   * @param eventName         事件名称
   * @param data              携带数据
   */
  public dispatchEventWith<T = any>(eventName: string, data?: T): void {
    const eventData: EventData = new EventData(eventName, data);
    this.dispatchEvent(eventData);
  }

  /**
   * 销毁
   *
   */
  public destroy(): void {
    this._callbackMaps = new Map();
    this._sendBuffer = [];
    this._eventsMap = new Map();
  }
}

/**
 * 事件
 */
export class EventData<T = any> {
  /**
   * 事件名
   */
  public type: string;

  /**
   * 事件携带数据
   */
  public data: T;

  /**
   * 事件派发者
   */
  public target: any;

  private _isStopedPropagation = false;

  /**
   * 是否已停止派发
   */
  public get isStopedPropagation(): boolean {
    return this._isStopedPropagation;
  }

  /**
   * 停止事件派发
   *
   */
  public stopPropagation(): void {
    this._isStopedPropagation = true;
  }

  constructor(type: string, data?: any) {
    this.type = type;
    this.data = data;
  }
}

/**
 * 事件回调
 *
 */
export class EventCallBack {
  public index: number = 0;

  public type: string = "";

  // 是否只接受一次事件派发
  public once: boolean = false;

  public callback: (evt: EventData) => void;

  public thisObj: any;

  constructor(callback: (evt: EventData) => void, thisObj: any) {
    this.callback = callback;
    this.thisObj = thisObj;
  }

  /**
   * 复制
   */
  public clone(): EventCallBack {
    const data: EventCallBack = new EventCallBack(this.callback, this.thisObj);
    data.index = this.index;
    data.type = this.type;
    return data;
  }
}

export const eventMgr = new EventMgr();
