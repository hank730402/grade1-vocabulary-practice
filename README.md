# grade1-vocabulary-practice

給小一學生的英文單字練習，提供單字卡、中文提示、例句、發音和小測驗。

## 開始使用

可直接用瀏覽器開啟 `index.html`，也可用本機網頁伺服器提供檔案。例如在專案資料夾執行：

```sh
python3 -m http.server 8000
```

再前往 `http://localhost:8000`。不需要安裝套件、登入或連接後端。語音發音會依瀏覽器支援情況提供。

為了支援直接以 `file://` 開啟，`index.html` 內嵌了一份單字資料；伺服器模式則讀取 `data/words.json`。兩份資料需保持同步。
