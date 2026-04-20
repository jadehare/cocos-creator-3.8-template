import { GameConfig } from "../Config/GameConfig";
import { gameMgr } from "../Manage/GameMgr";

export default class DebugConfig {
  public static init() {
    if (!window.setGlobal) {
      console.warn("setGlobal is not defined, please check CocosExtends.ts");
      return;
    }
    if (GameConfig.isDebug) {
      setGlobal("GameConfig", GameConfig);
      setGlobal("gameMgr", gameMgr);
    }
  }
}
