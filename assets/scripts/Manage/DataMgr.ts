import { sys } from "cc";

export interface LocalData {
  name: string;
  reconnectionToken: string;
}

export class DataMgr {
  private _data: LocalData = {
    name: "",
    reconnectionToken: "",
  };

  private readonly _localDataKey = "__PROJECT_NAME__";

  public get data() {
    return this._data;
  }

  public setData(key: NonFunctionPropNames<LocalData>, value: LocalData[NonFunctionPropNames<LocalData>]) {
    this._data[key] = value;
    this.saveData();
  }

  public loadData() {
    this.getLocalData();
  }

  public saveData() {
    this.setLocalData();
  }

  private setLocalData() {
    sys.localStorage.setItem(this._localDataKey, JSON.stringify(this._data));
  }

  private getLocalData() {
    const value = sys.localStorage.getItem(this._localDataKey) as string;
    if (value) {
      this._data = JSON.parse(value);
    }
  }
}

export const dataMgr = new DataMgr();
