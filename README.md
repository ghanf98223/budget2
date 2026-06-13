# 預算管理應用

簡易預算管理應用，支援離線使用和雲端同步。

## 功能

- 📊 記錄收支
- 📈 圖表分析
- 💾 離線支援
- 🔄 雲端同步
- 📱 PWA 應用

## 技術棧

- HTML5 + CSS3 + JavaScript ES6 Modules
- Chart.js 圖表庫
- Service Worker 離線支援
- Google Apps Script 雲端同步
- localStorage 本機存儲

## 使用方式

1. 訪問應用網址
2. 點擊 **+** 按鈕新增記錄
3. 選擇類型（支出/收入）
4. 填入金額、日期、分類和備註
5. 點擊保存

## 離線使用

應用支援完全離線使用。所有數據都會先儲存在本機，當重新連線時會自動同步到 Google Sheet。

## 部署

此應用部署在 GitHub Pages，每次推送到 main 分支都會自動部署。
