// 關卡資料不直接依賴畫面模組（伺服器與測試也會載入關卡）：畫面端啟動時再把長相填進來
export const RAMP = { tower: null };
export const towerRamp = (K, r) => RAMP.tower?.(K, r);
