# CLAUDE.md – הנחיות קבועות למאגר

## מה זה
משחק Snake סטטי ב-Firebase Hosting, עם Anonymous Auth ולוח מובילים ב-Cloud Firestore. מסמך הדרישות: `PRD.md`.

## מבנה
- `public/` – כל מה שמוגש לדפדפן (Hosting root).
  - `index.html` – מסך פתיחה, מסך משחק, חלון סיום.
  - `css/style.css`
  - `js/game.js` – לוגיקת המשחק והציור ב-canvas בלבד. בלי Firebase ובלי DOM מחוץ ל-canvas.
  - `js/input.js` – מקלדת, D-pad, swipe. רק קורא ל-handlers.
  - `js/firebase-config.js` – ה-config של הפרויקט `snakegame-f35ce`.
  - `js/firebase.js` – כל הגישה ל-Firebase (auth, שמירה, Top 10). שום מודול אחר לא מייבא את ה-SDK.
  - `js/main.js` – חיבור בין המסכים, המשחק, הקלט ו-Firebase.
- `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json` – הגדרות Firebase.

## כללים
- **ללא build וללא תלויות npm בצד הלקוח.** ES modules רגילים; ה-SDK נטען ב-`import()` דינמי מ-`https://www.gstatic.com/firebasejs/<version>/`. גרסה אחת, מוגדרת בקבוע `SDK` ב-`firebase.js`.
- המשחק חייב להישאר שמיש כש-Firebase לא זמין.
- **פרטיות**: לא לאסוף שום מידע מעבר לכינוי וניקוד. לא להוסיף Analytics, אימייל, מיקום וכו'.
- טקסט שמגיע מהמשתמש/מ-Firestore מוצג רק עם `textContent`, לעולם לא `innerHTML`.
- כל שינוי בסכמה של `scores` מחייב עדכון יחד של: `firebase.js`, `firestore.rules`, `PRD.md` (סעיף 6–7). מגבלות הכינוי (16 תווים) מופיעות גם ב-`index.html` (`maxlength`) וב-`main.js` (`NICK_MAX`).
- ממשק בעברית ו-RTL (`dir="rtl"`); הלוח וה-D-pad נשארים `dir="ltr"`.
- סגנון: JS מודרני, ללא ספריות, פונקציות קטנות, הערות רק כשה"למה" לא ברור.

## הרצה ובדיקה
```bash
# הגשה מקומית (Firebase יתחבר לפרויקט האמיתי)
python3 -m http.server 8000 --directory public
# או עם אמולטורים + Hosting
firebase emulators:start
```
בדיקת כללי Firestore: `firebase emulators:exec --only firestore "<script>"` עם `@firebase/rules-unit-testing`.

## פריסה
```bash
firebase deploy               # hosting + firestore rules + indexes
firebase deploy --only hosting
```

## Git
עבודה על ענף ייעודי ולא ישירות על `main`; הודעות commit קצרות וברורות.
