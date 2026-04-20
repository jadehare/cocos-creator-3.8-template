export enum GameEvent {
  GameStart = 1001, // 游戏开始
  PlayCards = 1002, // 出牌
  SkipTurn = 1003, // 跳过回合
  SelectCard = 1004, // 选中卡牌
  SetGameStart = 1005, // 设置游戏开始
  PlayableCard = 1006, // 可以出的牌

  LeaveByFull = 4001, // 房间满员离开

  Ping = 9001, // ping
  Pong = 9002, // pong
}
