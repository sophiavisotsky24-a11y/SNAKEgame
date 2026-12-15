# SNAKEgame 🐍

משחק סנייק לדפדפן, עם לוח מובילים משותף בזמן אמת. רץ על **Firebase Hosting**, עם **Anonymous Authentication** ו-**Cloud Firestore**.

- מסך פתיחה עם כינוי בלבד – בלי הרשמה ובלי מידע אישי.
- שליטה במחשב (חצים / WASD, רווח להשהיה) ובנייד (החלקה או כפתורי חצים).
- Top 10 משותף שמתעדכן חי; נשמר רק השיא האישי של כל שחקן.

פרטים מלאים: [`PRD.md`](PRD.md). הנחיות פיתוח: [`CLAUDE.md`](CLAUDE.md).

## מבנה
```
public/            קבצי האתר (HTML, CSS, JS)
firebase.json      הגדרות Hosting, Firestore ואמולטורים
.firebaserc        פרויקט ברירת מחדל: snakegame-f35ce
firestore.rules    כללי אבטחה ללוח המובילים
```

## הגדרה חד-פעמית בקונסול Firebase
1. **Authentication → Sign-in method** → להפעיל **Anonymous**.
2. **Firestore Database** → ליצור מסד נתונים (Production mode). הכללים נפרסים מהמאגר.

## הרצה מקומית
```bash
python3 -m http.server 8000 --directory public
```
ופתחו http://localhost:8000. (הדף מתחבר לפרויקט Firebase האמיתי.)

## פריסה
```bash
npm install -g firebase-tools
firebase login
firebase deploy
```
האתר יעלה ל-`https://snakegame-f35ce.web.app`.

## אבטחה
- קריאה ללוח המובילים פתוחה לכולם.
- כתיבה רק למשתמש שמחובר אנונימית, רק למסמך שלו (`scores/{uid}`), עם שדות מוגדרים בלבד, וניקוד שלא יכול לרדת.
- מפתח ה-`apiKey` שב-`public/js/firebase-config.js` אינו סוד – כך עובדות אפליקציות Web של Firebase; ההגנה היא בכללי Firestore.
